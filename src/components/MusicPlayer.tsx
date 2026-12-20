import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play, Pause, SkipBack, SkipForward, Shuffle,
  Repeat, Repeat1, Volume2, Volume1, VolumeX,
  ListMusic, ChevronDown, Disc3, Gauge, Loader2,
  X, Music2, AlertCircle, Check,
} from 'lucide-react';
import {
  initPlayer, subscribe, togglePlay, nextTrack, prevTrack,
  setVolume, toggleMute, seekTo, playVideoAt, toggleShuffle,
  cycleRepeatMode, setPlaybackRate, markUnavailable,
  PLAYLISTS, switchPlaylist, getPlaylistConfig,
  type PlayerState, type RepeatMode,
} from '../lib/ytPlayer';

const PLAYER_ELEMENT_ID = 'nth-yt-player-iframe';

// ── Design Palette: Liquid Mirror Glass × Jade Emerald (#00FFAA) × Warm Amber Gold (#e6b86a) ──
const C = {
  jade:       '#00FFAA',
  jadeSoft:   '#6ee7b7',
  jadeDim:    'rgba(0, 255, 170, 0.18)',
  gold:       '#f0c274',
  goldLight:  '#fde68a',
  goldDim:    'rgba(240, 194, 116, 0.18)',
  text:       'rgba(255, 255, 255, 0.96)',
  textSub:    'rgba(240, 244, 248, 0.74)',
  textMuted:  'rgba(225, 232, 240, 0.56)',
  border:     'rgba(255, 255, 255, 0.22)',
  borderGlow: 'rgba(255, 255, 255, 0.34)',
  bg:         'linear-gradient(145deg, rgba(255, 255, 255, 0.16) 0%, rgba(20, 24, 32, 0.28) 55%, rgba(255, 255, 255, 0.10) 100%)',
  bgDeep:     'rgba(18, 22, 30, 0.78)',
  track:      'rgba(255, 255, 255, 0.22)',
};

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

// ── Retina Canvas Visualizer (Dynamic Beat-Reactive Equalizer) ───────────────
function CanvasVisualizer({ playing, height = 28, barCount = 34, speed = 1 }: {
  playing: boolean; height?: number; barCount?: number; speed?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barsRef   = useRef<number[]>(Array(barCount).fill(0.12));
  const peaksRef  = useRef<number[]>(Array(barCount).fill(0.14));
  const phaseRef  = useRef(0);
  const kickRef   = useRef(0);
  const lastBeat  = useRef(0);
  const playRef   = useRef(playing);
  const speedRef  = useRef(speed);

  useEffect(() => {
    playRef.current = playing;
  }, [playing]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    barsRef.current  = Array(barCount).fill(0.12);
    peaksRef.current = Array(barCount).fill(0.14);
  }, [barCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.offsetWidth;
      const h = height;
      if (w <= 0) return;
      canvas.width  = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const w = canvas.offsetWidth;
      const h = height;
      ctx.clearRect(0, 0, w, h);

      if (w > 0) {
        const isPlaying = playRef.current;
        const rate = speedRef.current || 1;
        if (isPlaying) {
          phaseRef.current += 0.068 * rate;
          // Trigger snappy rhythmic bass kicks (~118 BPM scaled by playback speed)
          const beatInterval = 508 / rate;
          if (now - lastBeat.current > beatInterval) {
            lastBeat.current = now;
            kickRef.current = 0.72 + Math.random() * 0.28;
          }
          kickRef.current *= 0.88;
        } else {
          kickRef.current *= 0.85;
        }

        const t = phaseRef.current;
        const kick = kickRef.current;
        const gap  = barCount > 24 ? 2 : 1.5;
        const bw   = Math.max(1.5, (w - gap * (barCount - 1)) / barCount);

        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0.0, '#00FFAA');
        grad.addColorStop(0.35, '#5eead4');
        grad.addColorStop(0.7, '#fde68a');
        grad.addColorStop(1.0, '#f59e0b');

        for (let i = 0; i < barCount; i++) {
          const norm = i / Math.max(1, barCount - 1);
          let target = 0.10;
          if (isPlaying) {
            // Bass-weighted curve: center-left punches harder, highs shimmer fast
            const bassBias = Math.exp(-Math.pow((norm - 0.28) / 0.36, 2));
            const midBias  = Math.exp(-Math.pow((norm - 0.65) / 0.30, 2));
            const waveA = Math.abs(Math.sin(t * (1.2 + 1.5 * norm) + i * 0.52));
            const waveB = Math.abs(Math.sin(t * 2.35 - i * 0.37));
            const jitter = (Math.random() - 0.42) * 0.14 * (0.4 + midBias * 0.6);
            const raw = (waveA * 0.48 + waveB * 0.32) * (0.45 + 0.55 * Math.sin(norm * Math.PI))
              + kick * (0.28 + bassBias * 0.48)
              + jitter;
            target = Math.max(0.10, Math.min(0.98, raw));
          } else {
            target = 0.08 + 0.06 * Math.sin(norm * Math.PI);
          }

          // Snappy attack on rising hits, smooth fall on decay
          const current = barsRef.current[i];
          const ease = target > current ? (isPlaying ? 0.42 : 0.12) : (isPlaying ? 0.14 : 0.08);
          barsRef.current[i] = current + (target - current) * ease;
          const val = barsRef.current[i];

          // Floating peak cap with smooth gravity
          if (val >= peaksRef.current[i]) {
            peaksRef.current[i] = val;
          } else {
            peaksRef.current[i] = Math.max(val, peaksRef.current[i] - (isPlaying ? 0.011 : 0.016));
          }

          const x = i * (bw + gap);
          const barH = Math.max(2.5, val * (h - 4));
          const y = h - barH;
          const r = Math.min(bw / 2, barH / 2, 2.5);

          ctx.fillStyle = grad;
          ctx.globalAlpha = isPlaying ? 0.62 + val * 0.38 : 0.35;
          ctx.beginPath();
          ctx.roundRect(x, y, bw, barH, r);
          ctx.fill();

          // Peak sparkle cap
          if (isPlaying && peaksRef.current[i] > 0.22) {
            const py = Math.max(1.5, h - peaksRef.current[i] * (h - 4) - 2.5);
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = norm > 0.5 ? '#fef3c7' : '#d1fae5';
            ctx.beginPath();
            ctx.roundRect(x, py, bw, 1.8, 1);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [barCount, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height, display: 'block' }}
    />
  );
}

// ── Icon Button Helper ────────────────────────────────────────────────────────
function IconBtn({
  onClick, active, title, children, size = 30, badge, accent = C.jade,
}: {
  onClick: () => void;
  active?: boolean;
  title?: string;
  children: React.ReactNode;
  size?: number;
  badge?: string;
  accent?: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.90 }}
      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: active ? `1px solid ${accent}45` : '1px solid transparent',
        borderRadius: 10,
        cursor: 'pointer',
        background: active ? `${accent}18` : 'transparent',
        color: active ? accent : C.textSub,
        transition: 'color 180ms ease, background 180ms ease, border-color 180ms ease',
      }}
      onMouseEnter={e => {
        if (!active) {
          e.currentTarget.style.color = C.text;
          e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
        }
      }}
      onMouseLeave={e => {
        if (!active) {
          e.currentTarget.style.color = C.textSub;
          e.currentTarget.style.background = 'transparent';
        }
      }}
    >
      {children}
      {active && (
        <span
          style={{
            position: 'absolute',
            bottom: 2,
            width: 3,
            height: 3,
            borderRadius: '50%',
            background: accent,
            boxShadow: `0 0 6px ${accent}`,
          }}
        />
      )}
      {badge && (
        <span
          style={{
            position: 'absolute',
            top: -3,
            right: -3,
            fontSize: 8,
            fontWeight: 700,
            padding: '1px 3px',
            borderRadius: 4,
            background: C.gold,
            color: '#111',
            lineHeight: 1,
          }}
        >
          {badge}
        </span>
      )}
    </motion.button>
  );
}

// ── Track Title Cache (oEmbed + localStorage, no API key needed) ──────────────
const TITLE_CACHE_KEY = 'nth-yt-title-cache-v1';
const titleCache = new Map<string, string>();
try {
  const saved = localStorage.getItem(TITLE_CACHE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved) as Record<string, string>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (k && v) titleCache.set(k, v);
    });
  }
} catch { /* ignore */ }

let _saveCacheTimer: ReturnType<typeof setTimeout> | null = null;
function persistTitleCache() {
  if (_saveCacheTimer) clearTimeout(_saveCacheTimer);
  _saveCacheTimer = setTimeout(() => {
    try {
      const obj: Record<string, string> = {};
      titleCache.forEach((v, k) => { obj[k] = v; });
      localStorage.setItem(TITLE_CACHE_KEY, JSON.stringify(obj));
    } catch { /* ignore */ }
  }, 500);
}

const _inFlightTitles = new Set<string>();
const _failedTitles   = new Set<string>();

// ── Main Component ────────────────────────────────────────────────────────────
export default function MusicPlayer() {
  const [st, setSt] = useState<PlayerState>({
    playing: false,
    buffering: false,
    videoId: '',
    title: 'Đang tải...',
    artist: 'OST Nghịch Thủy Hàn',
    thumbnail: '',
    currentTime: 0,
    duration: 0,
    volume: Number(localStorage.getItem('nth-volume') ?? 35),
    muted: localStorage.getItem('nth-muted') === 'true',
    ready: false,
    activePlaylist: 'zh',
    playlistIndex: 0,
    playlistLength: 0,
    playlistIds: [],
    unavailableIds: [],
    lastNotice: null,
    shuffle: localStorage.getItem('nth-shuffle') === 'true',
    repeatMode: (localStorage.getItem('nth-repeat') as RepeatMode) || 'all',
    playbackRate: 1,
  });

  const [collapsed, setCollapsed]           = useState(false);
  const [showQueue, setShowQueue]           = useState(false);
  const [showSpeed, setShowSpeed]           = useState(false);
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
  const playlistMenuRef = useRef<HTMLDivElement | null>(null);
  const [hoverSeek, setHoverSeek]   = useState<number | null>(null);
  const [volHover,  setVolHover]    = useState(false);
  const [trackNames, setTrackNames] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    titleCache.forEach((v, k) => { initial[k] = v; });
    return initial;
  });
  const [loadingQueue, setLoadingQueue] = useState(false);
  const activeItemRef  = useRef<HTMLButtonElement | null>(null);
  const queueScrollRef = useRef<HTMLDivElement | null>(null);

  // Marquee measurement
  const outerRef  = useRef<HTMLDivElement>(null);
  const singleRef = useRef<HTMLSpanElement>(null);
  const [marquee,    setMarquee]    = useState(false);
  const [marqueeDur, setMarqueeDur] = useState(12);
  const [marqueeW,   setMarqueeW]   = useState(0);

  // Init singleton YT player once
  useEffect(() => {
    initPlayer(PLAYER_ELEMENT_ID);
    return subscribe(s => setSt(s));
  }, []);

  // Measure title marquee
  useEffect(() => {
    setMarquee(false);
    const id = setTimeout(() => {
      const outer  = outerRef.current;
      const single = singleRef.current;
      if (!outer || !single) return;
      if (single.offsetWidth > outer.offsetWidth + 2) {
        const w = single.offsetWidth + 48;
        setMarqueeW(w);
        setMarqueeDur(Math.max(8, w / 24));
        setMarquee(true);
      }
    }, 180);
    return () => clearTimeout(id);
  }, [st.title, collapsed]);

  // Fetch ALL playlist titles in small batches (prioritizing tracks near current index)
  useEffect(() => {
    if (st.playlistIds.length === 0) return;
    let cancelled = false;

    const currentIdx = st.playlistIndex;
    const missing = st.playlistIds
      .map((id, idx) => ({ id, idx }))
      .filter(({ id }) => id && !titleCache.has(id) && !_failedTitles.has(id) && !_inFlightTitles.has(id));

    if (missing.length === 0) return;

    // Sort so tracks closest to the currently playing track load first
    missing.sort((a, b) => Math.abs(a.idx - currentIdx) - Math.abs(b.idx - currentIdx));
    const orderedIds = Array.from(new Set(missing.map(m => m.id)));

    const fetchOneTitle = async (id: string): Promise<string | null> => {
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`
        );
        if (res.ok) {
          const json = (await res.json()) as { title?: string };
          if (json?.title) return json.title;
        }
      } catch { /* fallback below */ }

      try {
        const res = await fetch(
          `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${id}`
        );
        if (res.ok) {
          const json = (await res.json()) as { title?: string };
          if (json?.title) return json.title;
        }
      } catch { /* ignore */ }

      return null;
    };

    const runBatches = async () => {
      setLoadingQueue(true);
      const BATCH_SIZE = 8;

      for (let i = 0; i < orderedIds.length; i += BATCH_SIZE) {
        if (cancelled) break;
        const batch = orderedIds.slice(i, i + BATCH_SIZE);
        batch.forEach(id => _inFlightTitles.add(id));

        const updates: Record<string, string> = {};
        await Promise.allSettled(
          batch.map(async id => {
            const title = await fetchOneTitle(id);
            _inFlightTitles.delete(id);
            if (title) {
              titleCache.set(id, title);
              updates[id] = title;
            } else {
              _failedTitles.add(id);
              markUnavailable(id);
            }
          })
        );

        if (Object.keys(updates).length > 0) {
          persistTitleCache();
          if (!cancelled) {
            setTrackNames(prev => ({ ...prev, ...updates }));
          }
        }
      }

      if (!cancelled) setLoadingQueue(false);
    };

    // Delay background fetch slightly so initial homepage video loads fast;
    // when queue drawer is open, start immediately.
    const timer = setTimeout(runBatches, showQueue ? 0 : 1200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showQueue, st.playlistIds, st.playlistIndex]);

  // Auto-scroll ONLY the queue list container (never scrollIntoView, which can clip the card top!)
  useEffect(() => {
    if (!showQueue) return;
    const t = setTimeout(() => {
      const container = queueScrollRef.current;
      const item = activeItemRef.current;
      if (!container || !item) return;
      const targetTop = item.offsetTop - container.clientHeight / 2 + item.clientHeight / 2;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }, 260);
    return () => clearTimeout(t);
  }, [showQueue, st.playlistIndex]);

  // Store currently playing title in cache too
  useEffect(() => {
    if (st.videoId && st.title && st.title !== 'Đang tải...') {
      titleCache.set(st.videoId, st.title);
      persistTitleCache();
      setTrackNames(prev => (prev[st.videoId] === st.title ? prev : { ...prev, [st.videoId]: st.title }));
    }
  }, [st.videoId, st.title]);

  // Keyboard shortcuts (safe: ignores inputs/textareas/buttons)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key === 'ArrowRight' && e.shiftKey) {
        nextTrack();
      } else if (e.key === 'ArrowLeft' && e.shiftKey) {
        prevTrack();
      } else if (e.key === 'ArrowRight') {
        seekTo(st.currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        seekTo(st.currentTime - 5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [st.currentTime]);

  // Close playlist dropdown on outside click or Escape
  useEffect(() => {
    if (!showPlaylistMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (playlistMenuRef.current && !playlistMenuRef.current.contains(e.target as Node)) {
        setShowPlaylistMenu(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPlaylistMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [showPlaylistMenu]);

  const fmt = useCallback((s: number) => {
    if (!s || isNaN(s) || !isFinite(s)) return '0:00';
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }, []);

  const fillPct    = st.duration > 0 ? Math.min(100, (st.currentTime / st.duration) * 100) : 0;
  const volFillPct = st.muted ? 0 : st.volume;

  const unavailableSet = new Set(st.unavailableIds);
  const visibleTracks = st.playlistIds
    .map((vid, idx) => ({ vid, idx }))
    .filter(({ vid }) => !unavailableSet.has(vid));
  const visiblePos = visibleTracks.findIndex(t => t.idx === st.playlistIndex);
  const displayTotal = visibleTracks.length || st.playlistLength;
  const displayCurrent = visiblePos >= 0 ? visiblePos + 1 : st.playlistIndex + 1;

  const repeatLabel =
    st.repeatMode === 'one' ? 'Lặp lại 1 bài' :
    st.repeatMode === 'all' ? 'Lặp lại danh sách' :
    'Tắt lặp lại';

  const handleVolumeWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 5 : -5;
    setVolume((st.muted ? 0 : st.volume) + delta);
  };

  const VolumeIcon = st.muted || st.volume === 0 ? VolumeX : st.volume < 50 ? Volume1 : Volume2;

  return (
    <>
      {/* Hidden YouTube iframe — ALWAYS mounted; kept inside viewport with tiny opacity so browsers don't throttle it */}
      <div
        id={PLAYER_ELEMENT_ID}
        style={{
          position: 'fixed',
          right: 0,
          bottom: 0,
          width: 200,
          height: 200,
          pointerEvents: 'none',
          opacity: 0.001,
          zIndex: 0,
        }}
      />

      <AnimatePresence mode="wait">
        {collapsed ? (
          /* ── Collapsed Floating Pill ── */
          <motion.div
            key="player-collapsed"
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={() => setCollapsed(false)}
            style={{
              position: 'fixed',
              left: 20,
              bottom: 64,
              zIndex: 200,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              width: 288,
              maxWidth: 'calc(100vw - 40px)',
              padding: '7px 10px 7px 7px',
              borderRadius: 999,
              background: C.bg,
              backdropFilter: 'blur(26px) saturate(190%)',
              WebkitBackdropFilter: 'blur(26px) saturate(190%)',
              border: `1px solid ${st.playing ? C.borderGlow : C.border}`,
              boxShadow: st.playing
                ? '0 10px 32px rgba(0,0,0,0.28), 0 0 22px rgba(0,255,170,0.14), inset 0 1px 0 rgba(255,255,255,0.40), inset 0 -1px 0 rgba(255,255,255,0.10)'
                : '0 8px 28px rgba(0,0,0,0.24), inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1px 0 rgba(255,255,255,0.08)',
              cursor: 'pointer',
              overflow: 'hidden',
            }}
          >

            {/* Spinning Mini Disc */}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                width: 36,
                height: 36,
                borderRadius: '50%',
                flexShrink: 0,
                padding: 2,
                background: st.playing
                  ? `conic-gradient(from 0deg, ${C.jade}, ${C.gold}, ${C.jade})`
                  : 'rgba(255,245,225,0.18)',
                boxShadow: st.playing ? '0 0 12px rgba(0,255,170,0.32)' : 'none',
                transition: 'box-shadow 0.4s ease',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  background: '#16171c',
                  animation: 'vinyl-spin 14s linear infinite',
                  animationPlayState: st.playing ? 'running' : 'paused',
                }}
              >
                {st.thumbnail ? (
                  <img src={st.thumbnail} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.gold }}>
                    <Disc3 size={16} />
                  </div>
                )}
              </div>
            </div>

            {/* Title + mini visualizer */}
            <div style={{ position: 'relative', zIndex: 1, flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div
                style={{
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  maskImage: 'linear-gradient(90deg, transparent 0%, black 6%, black 90%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 6%, black 90%, transparent 100%)',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: C.text,
                    animation: marquee ? `marquee-px ${marqueeDur}s linear infinite` : 'none',
                    ['--mw' as string]: `${marqueeW}px`,
                  }}
                >
                  {st.title}
                  {marquee && <span style={{ paddingLeft: 48 }}>{st.title}</span>}
                </span>
              </div>
              <CanvasVisualizer playing={st.playing} height={10} barCount={22} speed={st.playbackRate} />
            </div>

            {/* Quick Play/Pause + Next */}
            <div
              style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={togglePlay}
                title={st.playing ? 'Tạm dừng' : 'Phát nhạc'}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: 'none',
                  cursor: st.ready ? 'pointer' : 'default',
                  background: `linear-gradient(135deg, ${C.jade}, ${C.gold})`,
                  color: '#0e1113',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: st.playing ? '0 0 10px rgba(0,255,170,0.35)' : 'none',
                }}
              >
                {st.playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" style={{ marginLeft: 1 }} />}
              </motion.button>
              <IconBtn onClick={nextTrack} title="Bài tiếp theo" size={26}>
                <SkipForward size={13} />
              </IconBtn>
            </div>
          </motion.div>
        ) : (
          /* ── Full Upgraded Player Card ── */
          <motion.div
            key="player-full"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            style={{
              position: 'fixed',
              left: 20,
              bottom: 64,
              zIndex: 200,
              width: 344,
              maxWidth: 'calc(100vw - 40px)',
              borderRadius: 22,
              background: C.bg,
              backdropFilter: 'blur(28px) saturate(195%)',
              WebkitBackdropFilter: 'blur(28px) saturate(195%)',
              border: `1px solid ${st.playing ? C.borderGlow : C.border}`,
              boxShadow: st.playing
                ? '0 20px 52px rgba(0,0,0,0.34), 0 0 32px rgba(0,255,170,0.12), inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -1px 0 rgba(255,255,255,0.10)'
                : '0 16px 46px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1px 0 rgba(255,255,255,0.08)',
              overflow: 'visible',
              transition: 'border-color 0.45s ease, box-shadow 0.45s ease',
            }}
          >
            {/* Mirror specular top-edge sheen */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 16,
                right: 16,
                height: 1.5,
                borderRadius: '999px',
                background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.55) 22%, ${C.jade}cc 48%, ${C.gold}dd 70%, rgba(255,255,255,0.45) 88%, transparent 100%)`,
                opacity: st.playing ? 0.95 : 0.65,
                pointerEvents: 'none',
                transition: 'opacity 0.4s ease',
              }}
            />

            {/* Main content wrapper */}
            <div style={{ position: 'relative', zIndex: 2, padding: '14px 16px 14px' }}>

              {/* Top mini header: status badge + actions */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: st.playing ? C.jade : C.gold,
                      boxShadow: st.playing ? `0 0 8px ${C.jade}` : 'none',
                      animation: st.playing ? 'player-aura-pulse 1.8s ease-in-out infinite' : 'none',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.09em',
                      textTransform: 'uppercase',
                      color: st.playing ? C.jadeSoft : C.gold,
                      opacity: 0.9,
                    }}
                  >
                    {st.buffering ? 'Đang đệm...' : st.playing ? 'Đang phát' : st.ready ? 'Sẵn sàng' : 'Đang kết nối'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  {/* Playback speed toggle */}
                  <div style={{ position: 'relative' }}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => { setShowSpeed(v => !v); setShowQueue(false); setShowPlaylistMenu(false); }}
                      title="Tốc độ phát"
                      style={{
                        height: 22,
                        padding: '0 7px',
                        borderRadius: 999,
                        border: `1px solid ${showSpeed || st.playbackRate !== 1 ? `${C.gold}55` : 'rgba(255,255,255,0.10)'}`,
                        background: showSpeed || st.playbackRate !== 1 ? C.goldDim : 'rgba(255,255,255,0.04)',
                        color: showSpeed || st.playbackRate !== 1 ? C.goldLight : C.textSub,
                        fontSize: 10,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <Gauge size={10} />
                      {st.playbackRate}x
                    </motion.button>

                    <AnimatePresence>
                      {showSpeed && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.95 }}
                          transition={{ duration: 0.16 }}
                          style={{
                            position: 'absolute',
                            right: 0,
                            top: 28,
                            zIndex: 50,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                            padding: 4,
                            minWidth: 68,
                            borderRadius: 12,
                            background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.22) 0%, rgba(90, 108, 134, 0.30) 55%, rgba(255, 255, 255, 0.16) 100%)',
                            border: `1px solid ${C.borderGlow}`,
                            boxShadow: '0 12px 30px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.45)',
                            backdropFilter: 'blur(34px) saturate(210%)',
                            WebkitBackdropFilter: 'blur(34px) saturate(210%)',
                          }}
                        >
                          {SPEED_OPTIONS.map(rate => {
                            const active = st.playbackRate === rate;
                            return (
                              <button
                                key={rate}
                                type="button"
                                onClick={() => { setPlaybackRate(rate); setShowSpeed(false); }}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 8,
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontSize: 11,
                                  fontWeight: active ? 700 : 500,
                                  textAlign: 'center',
                                  background: active ? C.jadeDim : 'transparent',
                                  color: active ? C.jade : C.text,
                                }}
                              >
                                {rate}x
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Queue / Playlist drawer toggle */}
                  <IconBtn
                    onClick={() => { setShowQueue(v => !v); setShowSpeed(false); setShowPlaylistMenu(false); }}
                    active={showQueue}
                    accent={C.gold}
                    title="Danh sách phát"
                    size={24}
                  >
                    <ListMusic size={13} />
                  </IconBtn>

                  {/* Collapse button */}
                  <IconBtn
                    onClick={() => { setCollapsed(true); setShowQueue(false); setShowSpeed(false); setShowPlaylistMenu(false); }}
                    title="Thu gọn"
                    size={24}
                  >
                    <ChevronDown size={15} />
                  </IconBtn>
                </div>
              </div>

              {/* Playlist Dropdown Selector (scalable for any number of playlists) */}
              <div ref={playlistMenuRef} style={{ position: 'relative', marginBottom: 12 }}>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => { setShowPlaylistMenu(v => !v); setShowSpeed(false); }}
                  aria-haspopup="listbox"
                  aria-expanded={showPlaylistMenu}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 11,
                    border: `1px solid ${showPlaylistMenu ? C.borderGlow : 'rgba(255,245,225,0.09)'}`,
                    background: showPlaylistMenu
                      ? 'linear-gradient(135deg, rgba(0,255,170,0.10), rgba(230,184,106,0.09))'
                      : 'rgba(255,245,225,0.045)',
                    color: C.text,
                    cursor: 'pointer',
                    transition: 'border-color 180ms ease, background 180ms ease',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <Music2 size={12} style={{ color: C.gold, flexShrink: 0 }} />
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: C.jadeSoft,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {getPlaylistConfig(st.activePlaylist).label}
                    </span>
                    {displayTotal > 0 && (
                      <span
                        style={{
                          fontSize: 9.5,
                          color: C.textMuted,
                          padding: '1px 6px',
                          borderRadius: 999,
                          background: 'rgba(255,245,225,0.06)',
                          fontVariantNumeric: 'tabular-nums',
                          flexShrink: 0,
                        }}
                      >
                        {displayTotal} bài
                      </span>
                    )}
                  </span>

                  <motion.span
                    animate={{ rotate: showPlaylistMenu ? 180 : 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    style={{ display: 'flex', color: showPlaylistMenu ? C.gold : C.textSub, flexShrink: 0 }}
                  >
                    <ChevronDown size={14} />
                  </motion.span>
                </motion.button>

                <AnimatePresence>
                  {showPlaylistMenu && (
                    <motion.div
                      role="listbox"
                      initial={{ opacity: 0, y: -4, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="nth-player-scroll"
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 6px)',
                        left: 0,
                        right: 0,
                        zIndex: 40,
                        maxHeight: 200,
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        padding: 5,
                        borderRadius: 13,
                        background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.22) 0%, rgba(90, 108, 134, 0.30) 55%, rgba(255, 255, 255, 0.16) 100%)',
                        backdropFilter: 'blur(36px) saturate(210%)',
                        WebkitBackdropFilter: 'blur(36px) saturate(210%)',
                        border: `1px solid ${C.borderGlow}`,
                        boxShadow: '0 14px 36px rgba(0,0,0,0.30), inset 0 1px 0 rgba(255,255,255,0.46), inset 0 -1px 0 rgba(255,255,255,0.12)',
                      }}
                    >
                      {PLAYLISTS.map(pl => {
                        const isActive = st.activePlaylist === pl.key;
                        return (
                          <button
                            key={pl.key}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onClick={() => {
                              switchPlaylist(pl.key);
                              setShowPlaylistMenu(false);
                            }}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              padding: '7px 10px',
                              borderRadius: 9,
                              border: isActive ? `1px solid ${C.jade}55` : '1px solid transparent',
                              background: isActive
                                ? 'linear-gradient(135deg, rgba(0,255,170,0.22), rgba(240,194,116,0.14))'
                                : 'transparent',
                              color: isActive ? C.jade : C.text,
                              textShadow: '0 1px 4px rgba(0,0,0,0.35)',
                              fontSize: 12,
                              fontWeight: isActive ? 700 : 500,
                              cursor: 'pointer',
                              textAlign: 'left',
                              transition: 'background 140ms ease, color 140ms ease',
                            }}
                            onMouseEnter={e => {
                              if (!isActive) e.currentTarget.style.background = 'rgba(255,245,225,0.07)';
                            }}
                            onMouseLeave={e => {
                              if (!isActive) e.currentTarget.style.background = 'transparent';
                            }}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {pl.label}
                            </span>
                            {isActive && <Check size={13} style={{ color: C.jade, flexShrink: 0 }} />}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Row 1: Vinyl Disc + Title/Artist/Visualizer */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 13, marginBottom: 13 }}>
                {/* Vinyl Disc Container */}
                <div style={{ position: 'relative', width: 66, height: 66, flexShrink: 0 }}>
                  {/* Soft pulsing aura ring */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: -4,
                      borderRadius: '50%',
                      background: `radial-gradient(circle, rgba(0,255,170,0.22) 0%, rgba(230,184,106,0.14) 55%, transparent 72%)`,
                      opacity: st.playing ? 0.9 : 0,
                      animation: st.playing ? 'player-aura-pulse 2.4s ease-in-out infinite' : 'none',
                      transition: 'opacity 0.5s ease',
                      pointerEvents: 'none',
                    }}
                  />

                  {/* Spinning vinyl */}
                  <div
                    style={{
                      position: 'relative',
                      width: 66,
                      height: 66,
                      borderRadius: '50%',
                      padding: 2.5,
                      background: st.playing
                        ? `conic-gradient(from 0deg, ${C.jade}cc, ${C.gold}dd, rgba(255,255,255,0.25), ${C.jade}cc)`
                        : 'linear-gradient(135deg, rgba(230,184,106,0.35), rgba(255,255,255,0.10))',
                      boxShadow: st.playing
                        ? '0 6px 20px rgba(0,0,0,0.55), 0 0 18px rgba(0,255,170,0.22)'
                        : '0 4px 14px rgba(0,0,0,0.5)',
                      transition: 'box-shadow 0.45s ease',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: 'radial-gradient(circle, #2a241b 0%, #111216 70%)',
                        animation: 'vinyl-spin 16s linear infinite',
                        animationPlayState: st.playing ? 'running' : 'paused',
                      }}
                    >
                      {st.thumbnail ? (
                        <img
                          src={st.thumbnail}
                          alt={st.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.gold }}>
                          <Music2 size={22} />
                        </div>
                      )}
                      {/* Subtle vinyl groove sheen */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: '50%',
                          background: 'repeating-radial-gradient(circle, transparent 0px, transparent 5px, rgba(0,0,0,0.16) 6px)',
                          pointerEvents: 'none',
                        }}
                      />
                    </div>

                    {/* Center spindle */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: '#0e1014',
                        border: `2px solid ${st.playing ? C.gold : 'rgba(230,184,106,0.45)'}`,
                        boxShadow: 'inset 0 0 4px rgba(0,0,0,0.9)',
                        zIndex: 3,
                        transition: 'border-color 0.35s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Song Info + Visualizer */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    ref={outerRef}
                    style={{
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      marginBottom: 2,
                      maskImage: marquee
                        ? 'linear-gradient(90deg, transparent 0%, black 7%, black 91%, transparent 100%)'
                        : 'none',
                      WebkitMaskImage: marquee
                        ? 'linear-gradient(90deg, transparent 0%, black 7%, black 91%, transparent 100%)'
                        : 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        animation: marquee ? `marquee-px ${marqueeDur}s linear infinite` : 'none',
                        ['--mw' as string]: `${marqueeW}px`,
                      }}
                    >
                      <span
                        ref={singleRef}
                        style={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          color: C.text,
                          letterSpacing: '0.01em',
                          flexShrink: 0,
                          textShadow: '0 1px 6px rgba(0,0,0,0.5)',
                        }}
                      >
                        {st.title}
                      </span>
                      {marquee && (
                        <span
                          style={{
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: C.text,
                            letterSpacing: '0.01em',
                            flexShrink: 0,
                            paddingLeft: 48,
                          }}
                        >
                          {st.title}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: 11,
                      color: C.gold,
                      opacity: 0.82,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginBottom: 7,
                    }}
                  >
                    {st.artist}
                  </div>

                  <CanvasVisualizer playing={st.playing} height={24} barCount={30} speed={st.playbackRate} />
                </div>
              </div>

              {/* Progress Bar & Timecodes */}
              <div style={{ marginBottom: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 2,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <span style={{ fontSize: 10, color: C.textSub }}>
                    {hoverSeek !== null ? fmt(hoverSeek) : fmt(st.currentTime)}
                  </span>
                  <span
                    style={{
                      fontSize: 9.5,
                      color: C.textMuted,
                      padding: '1px 7px',
                      borderRadius: 999,
                      background: 'rgba(255,245,225,0.06)',
                      border: '1px solid rgba(255,245,225,0.07)',
                    }}
                  >
                    {displayTotal > 0 ? `${displayCurrent} / ${displayTotal}` : '— / —'}
                  </span>
                  <span style={{ fontSize: 10, color: C.textSub }}>{fmt(st.duration)}</span>
                </div>

                <div
                  style={{
                    position: 'relative',
                    height: 18,
                    display: 'flex',
                    alignItems: 'center',
                    cursor: 'pointer',
                  }}
                  onMouseMove={e => {
                    if (!st.duration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    setHoverSeek(pct * st.duration);
                  }}
                  onMouseLeave={() => setHoverSeek(null)}
                >
                  {/* Track base */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      height: hoverSeek !== null ? 5 : 3.5,
                      borderRadius: 999,
                      background: C.track,
                      overflow: 'hidden',
                      transition: 'height 150ms ease',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${fillPct}%`,
                        background: `linear-gradient(90deg, ${C.jade}, ${C.gold})`,
                        borderRadius: 999,
                        transition: 'width 0.35s linear',
                      }}
                    />
                  </div>

                  {/* Thumb */}
                  <div
                    style={{
                      position: 'absolute',
                      left: `${fillPct}%`,
                      transform: `translateX(-50%) scale(${hoverSeek !== null ? 1.25 : 1})`,
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      background: '#fffaf0',
                      border: `2px solid ${C.gold}`,
                      boxShadow: `0 0 10px ${C.jade}aa, 0 0 4px rgba(0,0,0,0.6)`,
                      pointerEvents: 'none',
                      transition: 'left 0.35s linear, transform 150ms ease',
                    }}
                  />

                  <input
                    type="range"
                    aria-label="Tua nhạc"
                    min={0}
                    max={st.duration || 100}
                    step={0.5}
                    value={st.currentTime}
                    onChange={e => seekTo(Number(e.target.value))}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      opacity: 0,
                      cursor: 'pointer',
                      margin: 0,
                    }}
                  />
                </div>
              </div>

              {/* Playback Controls Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <IconBtn
                  onClick={toggleShuffle}
                  active={st.shuffle}
                  accent={C.jade}
                  title={st.shuffle ? 'Đang bật phát ngẫu nhiên' : 'Phát ngẫu nhiên'}
                >
                  <Shuffle size={15} />
                </IconBtn>

                <IconBtn onClick={prevTrack} title="Bài trước (Shift+←)" size={36}>
                  <SkipBack size={18} fill="currentColor" />
                </IconBtn>

                {/* Primary Play / Pause Button */}
                <motion.button
                  type="button"
                  data-player-control="true"
                  onClick={togglePlay}
                  disabled={!st.ready}
                  whileHover={st.ready ? { scale: 1.07 } : undefined}
                  whileTap={st.ready ? { scale: 0.93 } : undefined}
                  transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                  title={st.playing ? 'Tạm dừng (Space)' : 'Phát nhạc (Space)'}
                  style={{
                    position: 'relative',
                    width: 50,
                    height: 50,
                    borderRadius: '50%',
                    border: '1px solid rgba(255,255,255,0.22)',
                    cursor: st.ready ? 'pointer' : 'default',
                    background: st.ready
                      ? `linear-gradient(135deg, ${C.jade} 0%, #34d399 42%, ${C.gold} 100%)`
                      : 'rgba(255,245,225,0.12)',
                    color: '#0b0f10',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: st.playing
                      ? '0 0 26px rgba(0,255,170,0.42), 0 0 12px rgba(230,184,106,0.35), 0 6px 16px rgba(0,0,0,0.45)'
                      : st.ready
                        ? '0 6px 20px rgba(0,0,0,0.5), 0 0 14px rgba(0,255,170,0.22)'
                        : 'none',
                  }}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {!st.ready || st.buffering ? (
                      <motion.span
                        key="loading"
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.14 }}
                        style={{ display: 'flex' }}
                      >
                        <Loader2 size={21} style={{ animation: 'spin 0.9s linear infinite' }} />
                      </motion.span>
                    ) : st.playing ? (
                      <motion.span
                        key="pause"
                        initial={{ opacity: 0, scale: 0.7, rotate: -20 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.7, rotate: 20 }}
                        transition={{ duration: 0.14 }}
                        style={{ display: 'flex' }}
                      >
                        <Pause size={21} fill="currentColor" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="play"
                        initial={{ opacity: 0, scale: 0.7, rotate: 20 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.7, rotate: -20 }}
                        transition={{ duration: 0.14 }}
                        style={{ display: 'flex', marginLeft: 2 }}
                      >
                        <Play size={21} fill="currentColor" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                <IconBtn onClick={nextTrack} title="Bài tiếp (Shift+→)" size={36}>
                  <SkipForward size={18} fill="currentColor" />
                </IconBtn>

                <IconBtn
                  onClick={cycleRepeatMode}
                  active={st.repeatMode !== 'off'}
                  accent={st.repeatMode === 'one' ? C.gold : C.jade}
                  title={repeatLabel}
                >
                  {st.repeatMode === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
                </IconBtn>
              </div>

              {/* Volume Control Row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 10px',
                  borderRadius: 12,
                  background: 'rgba(255,245,225,0.045)',
                  border: '1px solid rgba(255,245,225,0.06)',
                }}
                onWheel={handleVolumeWheel}
                onMouseEnter={() => setVolHover(true)}
                onMouseLeave={() => setVolHover(false)}
              >
                <IconBtn
                  onClick={toggleMute}
                  title={st.muted ? 'Bật tiếng (M)' : 'Tắt tiếng (M)'}
                  size={22}
                  active={st.muted}
                  accent={C.gold}
                >
                  <VolumeIcon size={14} />
                </IconBtn>

                <div style={{ flex: 1, position: 'relative', height: 16, display: 'flex', alignItems: 'center' }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      height: volHover ? 4.5 : 3,
                      borderRadius: 999,
                      background: C.track,
                      overflow: 'hidden',
                      transition: 'height 150ms ease',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${volFillPct}%`,
                        background: st.muted
                          ? 'rgba(230,184,106,0.35)'
                          : `linear-gradient(90deg, ${C.jade}, ${C.gold})`,
                        borderRadius: 999,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      left: `${volFillPct}%`,
                      transform: `translateX(-50%) scale(${volHover ? 1 : 0})`,
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: '#fffaf0',
                      boxShadow: `0 0 8px ${C.jade}`,
                      pointerEvents: 'none',
                      transition: 'transform 140ms ease',
                    }}
                  />
                  <input
                    type="range"
                    aria-label="Âm lượng"
                    min={0}
                    max={100}
                    step={1}
                    value={st.muted ? 0 : st.volume}
                    onChange={e => setVolume(Number(e.target.value))}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      opacity: 0,
                      cursor: 'pointer',
                      margin: 0,
                    }}
                  />
                </div>

                <span
                  style={{
                    fontSize: 10,
                    color: st.muted ? C.gold : C.textSub,
                    fontVariantNumeric: 'tabular-nums',
                    minWidth: 22,
                    textAlign: 'right',
                  }}
                >
                  {st.muted ? 0 : st.volume}
                </span>
              </div>

              {/* Notice banner when skipping unavailable/blocked track */}
              <AnimatePresence>
                {st.lastNotice && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 9px',
                        borderRadius: 9,
                        background: 'rgba(230, 184, 106, 0.12)',
                        border: '1px solid rgba(230, 184, 106, 0.28)',
                        color: C.goldLight,
                        fontSize: 10.5,
                        lineHeight: 1.3,
                      }}
                    >
                      <AlertCircle size={12} style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {st.lastNotice}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Expandable Playlist Queue Drawer */}
              <AnimatePresence initial={false}>
                {showQueue && (
                  <motion.div
                    initial={{ height: 0, opacity: 0, marginTop: 0 }}
                    animate={{ height: 'auto', opacity: 1, marginTop: 10 }}
                    exit={{ height: 0, opacity: 0, marginTop: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div
                      style={{
                        borderTop: '1px solid rgba(255,245,225,0.09)',
                        paddingTop: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: C.gold, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                            {getPlaylistConfig(st.activePlaylist).label} ({visibleTracks.length})
                          </span>
                          {loadingQueue && (
                            <span style={{ fontSize: 9.5, color: C.jadeSoft, opacity: 0.85, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Loader2 size={9} style={{ animation: 'spin 0.9s linear infinite' }} />
                              đang tải tên...
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowQueue(false)}
                          aria-label="Đóng danh sách"
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: C.textMuted,
                            padding: 2,
                            display: 'flex',
                          }}
                        >
                          <X size={13} />
                        </button>
                      </div>

                      <div
                        ref={queueScrollRef}
                        className="nth-player-scroll"
                        style={{
                          position: 'relative',
                          maxHeight: 168,
                          overflowY: 'auto',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                          paddingRight: 2,
                        }}
                      >
                        {visibleTracks.length === 0 ? (
                          <div style={{ fontSize: 11, color: C.textMuted, padding: '12px 0', textAlign: 'center' }}>
                            Đang tải danh sách bài hát...
                          </div>
                        ) : (
                          visibleTracks.map(({ vid, idx }, displayIdx) => {
                            const active = idx === st.playlistIndex;
                            const loadedTitle = trackNames[vid];
                            const label = loadedTitle || (loadingQueue && !_failedTitles.has(vid) ? `Đang tải tên #${displayIdx + 1}...` : `Bản nhạc #${displayIdx + 1}`);
                            return (
                              <button
                                key={`${vid}-${idx}`}
                                ref={active ? activeItemRef : undefined}
                                type="button"
                                onClick={() => playVideoAt(idx)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  width: '100%',
                                  padding: '6px 8px',
                                  borderRadius: 9,
                                  border: active ? `1px solid ${C.jade}45` : '1px solid transparent',
                                  background: active ? C.jadeDim : 'transparent',
                                  color: active ? C.jade : loadedTitle ? C.text : C.textMuted,
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  transition: 'background 140ms ease',
                                }}
                                onMouseEnter={e => {
                                  if (!active) e.currentTarget.style.background = 'rgba(255,245,225,0.06)';
                                }}
                                onMouseLeave={e => {
                                  if (!active) e.currentTarget.style.background = 'transparent';
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: 10,
                                    width: 18,
                                    textAlign: 'center',
                                    color: active ? C.jade : C.textMuted,
                                    fontVariantNumeric: 'tabular-nums',
                                    flexShrink: 0,
                                  }}
                                >
                                  {active ? '▶' : displayIdx + 1}
                                </span>
                                <span
                                  style={{
                                    fontSize: 11.5,
                                    fontWeight: active ? 700 : 500,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    flex: 1,
                                  }}
                                >
                                  {label}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
