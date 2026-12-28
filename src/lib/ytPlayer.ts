/**
 * ytPlayer.ts — Vanilla JS YouTube player manager
 * Tách biệt hoàn toàn khỏi React để tránh re-render issues
 * Pattern giống meodibui-main/js/youtube.js
 */

export type PlaylistKey = 'zh' | 'vi';

export interface PlaylistConfig {
  key: PlaylistKey;
  label: string;
  id: string;
}

export const PLAYLISTS: PlaylistConfig[] = [
  { key: 'zh', label: 'Nhạc Trung', id: 'PL5O5CYQ6VzT5AAwGxxK0AJNOG8NMXq6cN' },
  { key: 'vi', label: 'Nhạc Việt',  id: 'PL5O5CYQ6VzT6jKg-4YsJQ-mK6lD4hnpcV' },
];

// Pick 1 random playlist each time the app loads
const INITIAL_PLAYLIST: PlaylistConfig =
  PLAYLISTS[Math.floor(Math.random() * PLAYLISTS.length)];

export function getPlaylistConfig(key: PlaylistKey): PlaylistConfig {
  return PLAYLISTS.find(p => p.key === key) ?? PLAYLISTS[0];
}

export type RepeatMode = 'off' | 'all' | 'one';

export type PlayerState = {
  playing: boolean;
  buffering: boolean;
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  ready: boolean;
  activePlaylist: PlaylistKey;
  playlistIndex: number;
  playlistLength: number;
  playlistIds: string[];
  unavailableIds: string[];
  lastNotice: string | null;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playbackRate: number;
};

type Listener = (state: PlayerState) => void;

// ── Singleton state ──
let _player: YT.Player | null = null;
let _ready = false;
let _progressTimer: ReturnType<typeof setInterval> | null = null;
let _bufferingTimer: ReturnType<typeof setTimeout> | null = null;
let _metaTimers: ReturnType<typeof setTimeout>[] = [];
let _unlockBound = false;
let _userPaused = false;
let _initialMuteUnlock = false; // muted để vượt autoplay policy, chưa unmute lần đầu
let _listeners: Listener[] = [];
let _navigating = false; // đang chuyển bài — bỏ qua PAUSED/UNSTARTED
let _switchingPlaylist = false;
let _stalePlaylistFirstId = '';
let _stalePlaylistVideoId = '';
let _consecutiveErrors = 0;
let _noticeTimer: ReturnType<typeof setTimeout> | null = null;
const _unavailableSet = new Set<string>();

let _state: PlayerState = {
  playing: false,
  buffering: false,
  videoId: '',
  title: 'Đang tải...',
  artist: INITIAL_PLAYLIST.label,
  thumbnail: '',
  currentTime: 0,
  duration: 0,
  volume: Number(localStorage.getItem('nth-volume') ?? 35),
  muted: localStorage.getItem('nth-muted') === 'true',
  ready: false,
  activePlaylist: INITIAL_PLAYLIST.key,
  playlistIndex: 0,
  playlistLength: 0,
  playlistIds: [],
  unavailableIds: [],
  lastNotice: null,
  shuffle: localStorage.getItem('nth-shuffle') === 'true',
  repeatMode: (localStorage.getItem('nth-repeat') as RepeatMode) || 'all',
  playbackRate: 1,
};

function setNotice(msg: string | null) {
  if (_noticeTimer) { clearTimeout(_noticeTimer); _noticeTimer = null; }
  _state.lastNotice = msg;
  emit();
  if (msg) {
    _noticeTimer = setTimeout(() => {
      _state.lastNotice = null;
      emit();
    }, 4000);
  }
}

function emit() {
  _listeners.forEach(fn => fn({ ..._state }));
}

function clearMetaTimers() {
  _metaTimers.forEach(t => clearTimeout(t));
  _metaTimers = [];
}

function scheduleMetaUpdates() {
  clearMetaTimers();
  _metaTimers = [
    setTimeout(updateMeta, 400),
    setTimeout(updateMeta, 1100),
    setTimeout(updateMeta, 2200),
    setTimeout(() => {
      _switchingPlaylist = false;
      updateMeta();
    }, 3200),
  ];
}

function isStalePlaylistSnapshot(ids: string[], videoId?: string): boolean {
  if (!_switchingPlaylist) return false;
  if (ids.length > 0 && _stalePlaylistFirstId && ids[0] === _stalePlaylistFirstId) {
    return true;
  }
  if (ids.length === 0 && videoId && _stalePlaylistVideoId && videoId === _stalePlaylistVideoId) {
    return true;
  }
  return false;
}

function updatePlaylistInfo(): boolean {
  try {
    const ids = ((_player as any)?.getPlaylist?.() as string[]) || [];
    if (ids.length > 0) {
      if (isStalePlaylistSnapshot(ids)) return false;

      // New playlist actually loaded!
      if (_switchingPlaylist && _stalePlaylistFirstId && ids[0] !== _stalePlaylistFirstId) {
        _switchingPlaylist = false;
        _stalePlaylistFirstId = '';
        _stalePlaylistVideoId = '';
      }

      _state.playlistLength = ids.length;
      const cur = _state.playlistIds;
      const changed =
        cur.length !== ids.length ||
        cur[0] !== ids[0] ||
        cur[cur.length - 1] !== ids[ids.length - 1];
      if (changed) {
        _state.playlistIds = [...ids];
      }
    }
    const idx = (_player as any)?.getPlaylistIndex?.();
    if (typeof idx === 'number' && idx >= 0) {
      _state.playlistIndex = idx;
    }
    return true;
  } catch {
    return false;
  }
}

function updateMeta() {
  try {
    const data = (_player as any).getVideoData() as { title: string; author: string; video_id: string };
    const ids = ((_player as any)?.getPlaylist?.() as string[]) || [];

    // Ignore stale metadata while YouTube is still tearing down the previous playlist
    if (isStalePlaylistSnapshot(ids, data?.video_id)) return;

    if (!updatePlaylistInfo()) return;

    if (data?.video_id) {
      if (_switchingPlaylist && _stalePlaylistVideoId && data.video_id === _stalePlaylistVideoId) return;
      _switchingPlaylist = false;
      _stalePlaylistFirstId = '';
      _stalePlaylistVideoId = '';
      _state.videoId = data.video_id;
      _state.thumbnail = `https://i.ytimg.com/vi/${data.video_id}/hqdefault.jpg`;
    }
    if (data?.title)  _state.title  = data.title;
    if (data?.author) _state.artist = data.author;
    const dur = _player!.getDuration();
    if (dur) _state.duration = dur;
    emit();
  } catch { /* ignore */ }
}

function pickRandomIndex(excludeIdx: number, len: number): number {
  if (len <= 1) return 0;
  let next = Math.floor(Math.random() * len);
  if (next === excludeIdx) {
    next = (next + 1 + Math.floor(Math.random() * (len - 1))) % len;
  }
  return next;
}

function startProgress() {
  stopProgress();
  _progressTimer = setInterval(() => {
    try {
      _state.currentTime = _player!.getCurrentTime();
      _state.duration    = _player!.getDuration();
      emit();
    } catch { /* ignore */ }
  }, 500);
}

function stopProgress() {
  if (_progressTimer) { clearInterval(_progressTimer); _progressTimer = null; }
}

function clearBufferingTimer() {
  if (_bufferingTimer) { clearTimeout(_bufferingTimer); _bufferingTimer = null; }
}

function startBufferingWatchdog() {
  clearBufferingTimer();
  _bufferingTimer = setTimeout(() => {
    if (_state.buffering && !_state.playing) {
      _state.buffering = false;
      emit();
    }
  }, 4500);
}

// If browser blocks unmuted autoplay on initial load, start playback on the
// very first click/tap/keypress anywhere on the page.
function bindAutoplayUnlock() {
  if (_unlockBound) return;
  _unlockBound = true;

  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    _unlockBound = false;

    if (!_player || !_ready || _state.playing || _userPaused) return;
    try {
      // Kiểm tra player state thực tế — UNSTARTED(-1), CUED(5) đều cần playVideo
      const S = (window as any).YT?.PlayerState;
      const ps = _player.getPlayerState();
      const isStuck = !S || ps === S.UNSTARTED || ps === S.CUED || ps === -1 || ps === 5;
      if (!isStuck) return;
      _navigating = true;
      _player.playVideo();
      startBufferingWatchdog();
    } catch { /* ignore */ }
  };

  window.addEventListener('pointerdown', unlock, { capture: true, once: true });
  window.addEventListener('keydown', unlock, { capture: true, once: true });
}

// ── Load YouTube API script ──
function loadScript(): Promise<void> {
  return new Promise(resolve => {
    if ((window as any).YT?.Player) { resolve(); return; }
    const existing = document.getElementById('yt-iframe-api');
    if (!existing) {
      const tag = document.createElement('script');
      tag.id  = 'yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
    (window as any).onYouTubeIframeAPIReady = () => resolve();
  });
}

// ── Init — gọi một lần khi component mount ──
export function initPlayer(elementId: string) {
  if (_player) return; // đã init rồi

  loadScript().then(() => {
    const el = document.getElementById(elementId);
    if (!el) return;

    _player = new (window as any).YT.Player(elementId, {
      width: 200,
      height: 200,
      playerVars: {
        autoplay: 1,
        playsinline: 1,
        rel: 0,
        enablejsapi: 1,
        origin: window.location.origin,
        widget_referrer: window.location.origin,
      },
      events: {
        onReady: (e: any) => {
          _ready = true;
          _player = e.target;

          // Restore volume/muted preference
          const vol = Number(localStorage.getItem('nth-volume') ?? 35);
          const userMuted = localStorage.getItem('nth-muted') === 'true';
          e.target.setVolume(vol);

          // Mute trước để vượt qua Autoplay Policy của Chrome trên domain thật.
          // Sẽ unmute ngay khi PLAYING fire lần đầu (nếu user không mute thủ công).
          e.target.mute();
          _initialMuteUnlock = !userMuted; // cờ để unmute tự động sau khi play được

          _state.volume = vol;
          _state.muted  = true; // tạm thời muted
          _state.ready  = true;

          // Try autoplay right away via loadPlaylist (no stopVideo race).
          // If the browser blocks unmuted autoplay, watchdog clears the spinner
          // and bindAutoplayUnlock starts playback on first interaction.
          const activeCfg = getPlaylistConfig(_state.activePlaylist);
          _navigating = true;
          e.target.loadPlaylist({ listType: 'playlist', list: activeCfg.id });
          startBufferingWatchdog();
          bindAutoplayUnlock();
          emit();

          scheduleMetaUpdates();
        },

        onStateChange: (e: any) => {
          const S = (window as any).YT.PlayerState;

          if (e.data === S.PLAYING) {
            clearBufferingTimer();
            _navigating = false;
            _consecutiveErrors = 0;
            _state.playing = true;
            _state.buffering = false;

            // Unmute ngay lần đầu tiên play được (đã mute để vượt autoplay policy)
            if (_initialMuteUnlock) {
              _initialMuteUnlock = false;
              try {
                (_player as any).unMute();
                _player!.setVolume(_state.volume);
              } catch { /* ignore */ }
              _state.muted = false;
            }

            updateMeta();
            startProgress();
            emit();

          } else if (e.data === S.BUFFERING) {
            _state.buffering = true;
            startBufferingWatchdog();
            emit();

          } else if (e.data === S.PAUSED) {
            clearBufferingTimer();
            _state.buffering = false;
            if (_navigating) {
              // bài mới vừa load xong ở trạng thái PAUSED — tự play
              e.target.playVideo();
            } else {
              _state.playing = false;
              stopProgress();
              emit();
            }

          } else if (e.data === S.ENDED) {
            clearBufferingTimer();
            _state.buffering = false;
            stopProgress();

            if (_state.repeatMode === 'one') {
              _navigating = true;
              _state.currentTime = 0;
              try {
                e.target.seekTo(0, true);
                e.target.playVideo();
              } catch { /* ignore */ }
              emit();
              return;
            }

            updatePlaylistInfo();
            const len = _state.playlistLength;
            const idx = _state.playlistIndex;

            if (_state.shuffle && len > 1) {
              _navigating = true;
              _state.playing = false;
              try { e.target.playVideoAt(pickRandomIndex(idx, len)); } catch { /* ignore */ }
            } else if (_state.repeatMode === 'off' && len > 0 && idx >= len - 1) {
              _navigating = false;
              _state.playing = false;
              _state.currentTime = _state.duration;
            } else {
              _navigating = true;
              _state.playing = false;
              try { e.target.nextVideo(); } catch { /* ignore */ }
            }
            emit();

          } else if (e.data === S.UNSTARTED) {
            if (_navigating) {
              // Thử play — nếu browser chặn autoplay thì bindAutoplayUnlock sẽ unlock khi user click
              setTimeout(() => {
                try { e.target.playVideo(); } catch { /* ignore */ }
              }, 100);
              bindAutoplayUnlock(); // đảm bảo listener được gắn lại nếu bị clear trước đó
            }
            updateMeta();
            emit();

          } else if (e.data === 5 /* CUED */) {
            clearBufferingTimer();
            _state.buffering = false;
            if (_navigating) {
              e.target.playVideo();
              bindAutoplayUnlock(); // fallback nếu playVideo bị chặn
            }
            updateMeta();
            emit();
          }
        },

        onError: (e: any) => {
          clearBufferingTimer();
          stopProgress();
          updatePlaylistInfo();
          const code = Number(e?.data ?? 0);
          const idx = _state.playlistIndex;
          const badId = _state.playlistIds[idx] || _state.videoId;

          if (badId) {
            _unavailableSet.add(badId);
            _state.unavailableIds = Array.from(_unavailableSet);
          }

          _state.buffering = false;
          _state.playing = false;

          const reason =
            code === 101 || code === 150 ? 'chặn phát nhúng từ YouTube' :
            code === 100 ? 'đã bị ẩn hoặc xóa trên YouTube' :
            'không thể phát';

          _consecutiveErrors += 1;
          const maxRetries = Math.min(12, Math.max(1, _state.playlistLength));

          if (_consecutiveErrors >= maxRetries) {
            _navigating = false;
            setNotice(`Bài #${idx + 1} ${reason}`);
            return;
          }

          setNotice(`Bài #${idx + 1} ${reason} — tự chuyển bài tiếp`);
          _navigating = true;

          // Find next non-unavailable track
          setTimeout(() => {
            try {
              const len = _state.playlistLength;
              if (len <= 0) return;
              if (_state.shuffle && len > 1) {
                const candidate = pickRandomIndex(idx, len);
                e.target.playVideoAt(candidate);
              } else {
                let nextIdx = (idx + 1) % len;
                for (let step = 0; step < len; step++) {
                  const id = _state.playlistIds[nextIdx];
                  if (!id || !_unavailableSet.has(id)) break;
                  nextIdx = (nextIdx + 1) % len;
                }
                e.target.playVideoAt(nextIdx);
              }
            } catch { /* ignore */ }
          }, 250);
        },
      },
    });
  });
}

// ── Controls — gọi trực tiếp trên _player ──
export function togglePlay() {
  if (!_player || !_ready) return;
  const S = (window as any).YT.PlayerState;
  const state = _player.getPlayerState();
  if (state === S.PLAYING) {
    _userPaused = true;
    _navigating = false; // user chủ động pause
    _player.pauseVideo();
  } else {
    _userPaused = false;
    _navigating = true;
    _player.playVideo();
    startBufferingWatchdog();
  }
}

function findPlayableIndex(fromIdx: number, direction: 1 | -1): number {
  const len = _state.playlistLength;
  if (len <= 0) return 0;
  for (let step = 1; step <= len; step++) {
    const idx = (fromIdx + direction * step + len * 2) % len;
    const id = _state.playlistIds[idx];
    if (!id || !_unavailableSet.has(id)) return idx;
  }
  return (fromIdx + direction + len) % len;
}

export function markUnavailable(videoId: string) {
  if (!videoId || _unavailableSet.has(videoId)) return;
  _unavailableSet.add(videoId);
  _state.unavailableIds = Array.from(_unavailableSet);
  emit();
}

export function switchPlaylist(key: PlaylistKey) {
  if (_state.activePlaylist === key) return;
  const target = getPlaylistConfig(key);
  const wasPlaying = _state.playing;

  // Remember the old playlist so stale async events/timers are ignored
  _stalePlaylistFirstId = _state.playlistIds[0] || '';
  _stalePlaylistVideoId = _state.videoId || '';
  _switchingPlaylist = true;

  clearMetaTimers();
  clearBufferingTimer();
  stopProgress();
  _consecutiveErrors = 0;
  _unavailableSet.clear();

  _state.activePlaylist = key;
  _state.playlistIndex = 0;
  _state.playlistLength = 0;
  _state.playlistIds = [];
  _state.unavailableIds = [];
  _state.videoId = '';
  _state.title = 'Đang tải...';
  _state.artist = target.label;
  _state.thumbnail = '';
  _state.currentTime = 0;
  _state.duration = 0;
  _state.buffering = wasPlaying;
  _state.playing = false;
  setNotice(`Đã chuyển sang ${target.label}`);

  if (_player && _ready) {
    try {
      _navigating = wasPlaying;
      if (wasPlaying) {
        (_player as any).loadPlaylist({ listType: 'playlist', list: target.id });
        startBufferingWatchdog();
      } else {
        (_player as any).cuePlaylist({ listType: 'playlist', list: target.id });
      }
      scheduleMetaUpdates();
    } catch { /* ignore */ }
  }
}

export function nextTrack() {
  if (!_player || !_ready) return;
  updatePlaylistInfo();
  _navigating = _state.playing; // chỉ cần auto-play nếu đang phát
  if (_state.shuffle && _state.playlistLength > 1) {
    try {
      const candidates = _state.playlistIds
        .map((id, idx) => ({ id, idx }))
        .filter(({ id, idx }) => idx !== _state.playlistIndex && (!id || !_unavailableSet.has(id)));
      const target = candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)].idx
        : pickRandomIndex(_state.playlistIndex, _state.playlistLength);
      (_player as any).playVideoAt(target);
    } catch { /* ignore */ }
  } else if (_unavailableSet.size > 0 && _state.playlistLength > 1) {
    try { (_player as any).playVideoAt(findPlayableIndex(_state.playlistIndex, 1)); } catch { _player.nextVideo(); }
  } else {
    _player.nextVideo();
  }
}

export function prevTrack() {
  if (!_player || !_ready) return;
  try {
    const cur = _player.getCurrentTime();
    if (cur > 3) {
      _navigating = false;
      _player.seekTo(0, true);
      _state.currentTime = 0;
      emit();
    } else {
      updatePlaylistInfo();
      _navigating = _state.playing;
      if (_unavailableSet.size > 0 && _state.playlistLength > 1) {
        (_player as any).playVideoAt(findPlayableIndex(_state.playlistIndex, -1));
      } else {
        _player.previousVideo();
      }
    }
  } catch { /* ignore */ }
}

export function toggleShuffle() {
  _state.shuffle = !_state.shuffle;
  localStorage.setItem('nth-shuffle', String(_state.shuffle));
  emit();
}

export function cycleRepeatMode() {
  const order: RepeatMode[] = ['off', 'all', 'one'];
  const next = order[(order.indexOf(_state.repeatMode) + 1) % order.length];
  _state.repeatMode = next;
  localStorage.setItem('nth-repeat', next);
  emit();
}

export function setPlaybackRate(rate: number) {
  if (!_player || !_ready) return;
  try {
    (_player as any).setPlaybackRate(rate);
    _state.playbackRate = rate;
    emit();
  } catch { /* ignore */ }
}

export function setVolume(v: number) {
  const clamped = Math.max(0, Math.min(100, Math.round(v)));
  if (!_player) return;
  _player.setVolume(clamped);
  if (clamped > 0) {
    try { (_player as any).unMute(); } catch { /* ignore */ }
    _state.muted = false;
    localStorage.setItem('nth-muted', 'false');
  }
  _state.volume = clamped;
  localStorage.setItem('nth-volume', String(clamped));
  emit();
}

export function toggleMute() {
  if (!_player) return;
  if (_state.muted) {
    (_player as any).unMute();
    _player.setVolume(_state.volume);
    _state.muted = false;
    localStorage.setItem('nth-muted', 'false');
  } else {
    _player.mute();
    _state.muted = true;
    localStorage.setItem('nth-muted', 'true');
  }
  emit();
}

export function seekTo(t: number) {
  if (!_player) return;
  const clamped = Math.max(0, Math.min(_state.duration || t, t));
  _player.seekTo(clamped, true);
  _state.currentTime = clamped;
  emit();
}

export function playVideoAt(index: number) {
  if (!_player || !_ready) return;
  _navigating = true;
  (_player as any).playVideoAt(index);
  _state.playlistIndex = index;
  emit();
}

export function getPlaylistLength(): number {
  try { return (_player as any).getPlaylist()?.length ?? _state.playlistLength; } catch { return _state.playlistLength; }
}

export function subscribe(fn: Listener): () => void {
  _listeners.push(fn);
  fn({ ..._state }); // emit current state ngay
  return () => { _listeners = _listeners.filter(l => l !== fn); };
}

export function getState(): PlayerState { return { ..._state }; }
