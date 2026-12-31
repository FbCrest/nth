import { useEffect, useRef, useState, useCallback } from 'react';

// ── 1. Tuyết rơi ────────────────────────────────────────────────────────────
interface Snowflake {
  x: number;
  y: number;
  r: number;
  speed: number;
  wind: number;
  opacity: number;
  wobble: number;
  wobbleSpeed: number;
}

function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flakesRef = useRef<Snowflake[]>([]);
  const rafRef    = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Tạo 120 bông tuyết
    flakesRef.current = Array.from({ length: 120 }, () => ({
      x:           Math.random() * canvas.width,
      y:           Math.random() * canvas.height,
      r:           Math.random() * 3 + 1,
      speed:       Math.random() * 1.2 + 0.4,
      wind:        (Math.random() - 0.5) * 0.4,
      opacity:     Math.random() * 0.5 + 0.3,
      wobble:      Math.random() * Math.PI * 2,
      wobbleSpeed: Math.random() * 0.02 + 0.005,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      flakesRef.current.forEach(f => {
        f.wobble += f.wobbleSpeed;
        f.x      += f.wind + Math.sin(f.wobble) * 0.5;
        f.y      += f.speed;
        if (f.y > canvas.height) { f.y = -10; f.x = Math.random() * canvas.width; }
        if (f.x > canvas.width)  f.x = 0;
        if (f.x < 0)             f.x = canvas.width;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.opacity})`;
        ctx.fill();
      });
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none"
      style={{ position: 'fixed', inset: 0, zIndex: 10 }}
    />
  );
}

// ── 3. Banner Noel ───────────────────────────────────────────────────────────
function NoelBanner() {
  const [visible, setVisible] = useState(true);
  const now = new Date();
  const target = new Date(now.getFullYear(), 11, 25); // 25/12
  if (now > target) return null; // qua ngày 25 thì ẩn

  const diff   = target.getTime() - now.getTime();
  const days   = Math.floor(diff / 86400000);
  const hours  = Math.floor((diff % 86400000) / 3600000);
  const mins   = Math.floor((diff % 3600000)  / 60000);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-auto"
      style={{
        position: 'fixed',
        bottom: 56,   // trên footer
        right: 16,
        zIndex: 50,
        background: 'linear-gradient(135deg, #1a0a0a 0%, #2d0d0d 100%)',
        border: '1px solid rgba(220,38,38,0.45)',
        borderRadius: 16,
        padding: '10px 14px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 20px rgba(220,38,38,0.15)',
        minWidth: 180,
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Nút đóng */}
      <button
        onClick={() => setVisible(false)}
        style={{
          position: 'absolute', top: 6, right: 8,
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'rgba(255,255,255,0.35)', fontSize: 14, lineHeight: 1, padding: 0,
        }}
      >✕</button>

      {/* Nội dung */}
      <div className="flex items-center gap-2 mb-1.5">
        <span style={{ fontSize: 20 }}>🎄</span>
        <span style={{ color: '#fbbf24', fontWeight: 900, fontSize: 13, letterSpacing: 1 }}>
          GIÁNG SINH
        </span>
        <span style={{ fontSize: 20 }}>⛄</span>
      </div>
      <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 10, marginBottom: 6 }}>
        Còn lại
      </div>
      <div className="flex gap-2">
        {[{ v: days, l: 'ngày' }, { v: hours, l: 'giờ' }, { v: mins, l: 'phút' }].map(({ v, l }) => (
          <div key={l} style={{ textAlign: 'center' }}>
            <div style={{
              background: 'rgba(220,38,38,0.25)', border: '1px solid rgba(220,38,38,0.4)',
              borderRadius: 8, padding: '4px 8px',
              color: '#fca5a5', fontWeight: 900, fontSize: 18, lineHeight: 1,
              minWidth: 36,
            }}>
              {String(v).padStart(2, '0')}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, marginTop: 3 }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 10, marginTop: 8, textAlign: 'center' }}>
        Merry Christmas 🎅
      </div>
    </div>
  );
}

// ── 8. Pháo bông tuyết khi click ─────────────────────────────────────────────
interface Particle {
  id:    number;
  x:     number;
  y:     number;
  vx:    number;
  vy:    number;
  life:  number;
  size:  number;
  color: string;
}

const COLORS = ['#ffffff', '#fbbf24', '#f87171', '#86efac', '#93c5fd', '#c4b5fd'];

let uid = 0;

function ClickFireworks() {
  const [particles, setParticles] = useState<Particle[]>([]);
  const rafRef = useRef<number>(0);

  const spawnParticles = useCallback((x: number, y: number) => {
    const count = 18;
    const newPs: Particle[] = Array.from({ length: count }, () => {
      const angle  = Math.random() * Math.PI * 2;
      const speed  = Math.random() * 5 + 2;
      return {
        id:    uid++,
        x, y,
        vx:    Math.cos(angle) * speed,
        vy:    Math.sin(angle) * speed - 1,
        life:  1,
        size:  Math.random() * 6 + 3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      };
    });
    setParticles(prev => [...prev, ...newPs]);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => spawnParticles(e.clientX, e.clientY);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, [spawnParticles]);

  useEffect(() => {
    const tick = () => {
      setParticles(prev => {
        const next = prev
          .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, vy: p.vy + 0.18, life: p.life - 0.03 }))
          .filter(p => p.life > 0);
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div className="pointer-events-none" style={{ position: 'fixed', inset: 0, zIndex: 11 }}>
      {particles.map(p => (
        <div
          key={p.id}
          style={{
            position:  'absolute',
            left:      p.x - p.size / 2,
            top:       p.y - p.size / 2,
            width:     p.size,
            height:    p.size,
            borderRadius: '50%',
            backgroundColor: p.color,
            opacity:   p.life,
            boxShadow: `0 0 ${p.size * 1.5}px ${p.color}`,
            transform: `scale(${p.life})`,
          }}
        />
      ))}
    </div>
  );
}

// ── Export tổng ─────────────────────────────────────────────────────────────
export default function NoelEffects() {
  return (
    <>
      <SnowCanvas />
    </>
  );
}
