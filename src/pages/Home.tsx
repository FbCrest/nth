import { useEffect, useRef } from 'react';
import MusicPlayer from '../components/MusicPlayer';

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const ensurePlay = () => {
      if (v.paused && !document.hidden) {
        v.play().catch(() => { /* ignore autoplay policy */ });
      }
    };

    const recoverVideo = () => {
      try {
        const t = v.currentTime;
        v.load();
        if (t > 0 && isFinite(t)) v.currentTime = t;
        v.play().catch(() => { /* ignore */ });
      } catch { /* ignore */ }
    };

    v.addEventListener('ended', ensurePlay);
    v.addEventListener('error', recoverVideo);
    document.addEventListener('visibilitychange', ensurePlay);
    ensurePlay();

    return () => {
      v.removeEventListener('ended', ensurePlay);
      v.removeEventListener('error', recoverVideo);
      document.removeEventListener('visibilitychange', ensurePlay);
    };
  }, []);

  return (
    <div className="w-full h-full relative overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="pointer-events-none w-full h-full object-cover block"
        style={{ transform: 'translateZ(0)' }}
      >
        <source src="https://h.v.netease.com/2026/1221/cd6d8a4cc964ef2d1077b93c46188593qt.mp4" />
      </video>
      <MusicPlayer />
    </div>
  );
}
