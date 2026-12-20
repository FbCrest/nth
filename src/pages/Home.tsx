import { useEffect, useRef } from 'react';
import MusicPlayer from '../components/MusicPlayer';

interface SnowParticle {
  x: number;
  y: number;
  r: number;
  depth: number; // 0 = far, 1 = mid, 2 = near crystal
  speed: number;
  vx: number;
  opacity: number;
  wobble: number;
  wobbleSpeed: number;
  rot: number;
  rotSpeed: number;
  twinklePhase: number;
  kind: 'dot' | 'crystal' | 'sparkle';
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  color: string;
  rot: number;
  rotSpeed: number;
}

const BURST_COLORS = ['#ffffff', '#e0f2fe', '#fde68a', '#6ee7b7', '#fca5a5'];

function drawCrystalFlake(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * r, sin * r);

    const branchBase = r * 0.58;
    const branchLen = r * 0.34;
    const bx = cos * branchBase;
    const by = sin * branchBase;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle + 0.65) * branchLen, by + Math.sin(angle + 0.65) * branchLen);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle - 0.65) * branchLen, by + Math.sin(angle - 0.65) * branchLen);
  }
  ctx.stroke();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i;
    const b = a + Math.PI / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(b) * r * 0.28, Math.sin(b) * r * 0.28);
  }
  ctx.closePath();
  ctx.fill();
}

// Ultra-lightweight 3-layer snow canvas (NO shadowBlur, NO per-frame radial gradients)
function MagicalSnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });
  const burstsRef = useRef<BurstParticle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    let flakes: SnowParticle[] = [];

    const createFlake = (randomY: boolean): SnowParticle => {
      const roll = Math.random();
      const depth = roll < 0.48 ? 0 : roll < 0.82 ? 1 : 2;
      const isSparkle = Math.random() < 0.14;
      const kind: SnowParticle['kind'] = isSparkle
        ? 'sparkle'
        : depth === 2 && Math.random() < 0.55
          ? 'crystal'
          : 'dot';

      const r =
        kind === 'crystal' ? Math.random() * 4.2 + 3.2 :
        kind === 'sparkle' ? Math.random() * 3.0 + 1.8 :
        depth === 0 ? Math.random() * 1.4 + 0.7 :
        depth === 1 ? Math.random() * 2.2 + 1.2 :
        Math.random() * 3.0 + 1.8;

      const speed =
        depth === 0 ? Math.random() * 0.45 + 0.22 :
        depth === 1 ? Math.random() * 0.85 + 0.45 :
        Math.random() * 1.15 + 0.65;

      return {
        x: Math.random() * Math.max(w, 1),
        y: randomY ? Math.random() * Math.max(h, 1) : -16,
        r,
        depth,
        speed,
        vx: (Math.random() - 0.5) * (0.25 + depth * 0.15),
        opacity:
          kind === 'sparkle' ? Math.random() * 0.55 + 0.35 :
          depth === 0 ? Math.random() * 0.34 + 0.18 :
          depth === 1 ? Math.random() * 0.45 + 0.28 :
          Math.random() * 0.55 + 0.35,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.018 + 0.008,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.016,
        twinklePhase: Math.random() * Math.PI * 2,
        kind,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.offsetWidth;
      h = canvas.offsetHeight;
      if (w <= 0 || h <= 0) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(110, Math.max(65, Math.round((w * h) / 14000)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
      mouseRef.current.active = true;
    };

    const onMouseLeave = () => {
      mouseRef.current.active = false;
    };

    const lastClickRef = { current: 0 };
    const MAX_BURSTS = 48;

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, input, nav, footer, [data-no-burst="true"]')) return;

      const nowMs = performance.now();
      if (nowMs - lastClickRef.current < 120) return;
      lastClickRef.current = nowMs;

      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      if (cx < 0 || cy < 0 || cx > w || cy > h) return;

      // Cap total active burst particles so rapid clicking never stalls Chrome's video layer
      if (burstsRef.current.length >= MAX_BURSTS) {
        burstsRef.current.splice(0, burstsRef.current.length - MAX_BURSTS + 12);
      }

      const count = 12;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = Math.random() * 2.8 + 1.1;
        burstsRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 0.7,
          size: Math.random() * 4.0 + 2.2,
          life: 1,
          color: BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)],
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.08,
        });
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('click', onClick);

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);

      const globalBreeze = Math.sin(now * 0.00035) * 0.35;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const mActive = mouseRef.current.active;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.wobble += f.wobbleSpeed;
        f.rot += f.rotSpeed;
        f.twinklePhase += 0.032;

        let dx = f.vx + globalBreeze * (0.4 + f.depth * 0.35) + Math.sin(f.wobble) * (0.35 + f.depth * 0.22);
        let dy = f.speed;

        if (mActive) {
          const rx = f.x - mx;
          const ry = f.y - my;
          const distSq = rx * rx + ry * ry;
          if (distSq > 4 && distSq < 12100) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 110) * (0.85 + f.depth * 0.4);
            dx += (rx / dist) * force;
            dy += (ry / dist) * force * 0.35;
          }
        }

        f.x += dx;
        f.y += dy;

        if (f.y > h + 18) {
          flakes[i] = createFlake(false);
          continue;
        }
        if (f.x > w + 20) f.x = -16;
        if (f.x < -20) f.x = w + 16;

        const fadeStart = h * 0.84;
        const bottomFade = f.y > fadeStart ? Math.max(0, 1 - (f.y - fadeStart) / (h * 0.16)) : 1;
        const twinkle = f.kind === 'sparkle' ? 0.45 + 0.55 * Math.abs(Math.sin(f.twinklePhase)) : 1;
        const alpha = f.opacity * bottomFade * twinkle;
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.translate(f.x, f.y);

        if (f.kind === 'crystal') {
          ctx.rotate(f.rot);
          ctx.globalAlpha = alpha * 0.35;
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 2.1;
          ctx.lineCap = 'round';
          drawCrystalFlake(ctx, f.r);

          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 0.9;
          drawCrystalFlake(ctx, f.r);
        } else if (f.kind === 'sparkle') {
          ctx.rotate(f.rot * 0.6);
          const gold = i % 2 === 0;
          ctx.globalAlpha = alpha * 0.30;
          ctx.fillStyle = gold ? '#fcd34d' : '#bae6fd';
          drawFourPointStar(ctx, f.r * 1.45);

          ctx.globalAlpha = alpha;
          ctx.fillStyle = gold ? '#fef3c7' : '#e0f2fe';
          drawFourPointStar(ctx, f.r);
        } else {
          if (f.depth >= 1) {
            ctx.globalAlpha = alpha * 0.28;
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(0, 0, f.r * 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Click sparkle bursts
      const nextBursts: BurstParticle[] = [];
      for (const b of burstsRef.current) {
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.97;
        b.vy = b.vy * 0.97 + 0.045;
        b.rot += b.rotSpeed;
        b.life -= 0.02;
        if (b.life <= 0) continue;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.color;
        drawFourPointStar(ctx, b.size * (0.45 + 0.55 * b.life));
        ctx.restore();

        nextBursts.push(b);
      }
      burstsRef.current = nextBursts;

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full"
      style={{ zIndex: 10 }}
    />
  );
}

// ── Delicate Twinkling Fairy String Lights (pure CSS animation) ──────────────
const BULB_COLORS = ['#fde68a', '#fca5a5', '#6ee7b7', '#bae6fd', '#fcd34d', '#f9a8d4'];

function FairyLights() {
  const count = 24;
  return (
    <div
      className="pointer-events-none absolute top-0 left-0 right-0 overflow-hidden"
      style={{ height: 34, zIndex: 12 }}
    >
      <svg
        viewBox="0 0 1200 32"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <path
          d="M0,2 Q60,22 120,4 T240,4 T360,4 T480,4 T600,4 T720,4 T840,4 T960,4 T1080,4 T1200,2"
          fill="none"
          stroke="rgba(255,255,255,0.20)"
          strokeWidth="1"
        />
      </svg>

      <div style={{ display: 'flex', justifyContent: 'space-around', width: '100%', height: '100%' }}>
        {Array.from({ length: count }).map((_, i) => {
          const color = BULB_COLORS[i % BULB_COLORS.length];
          const drop = 5 + Math.sin((i % 3) * 1.1) * 7 + (i % 2 === 0 ? 2 : 5);
          const dur = 2.2 + (i % 5) * 0.45;
          const delay = (i % 7) * 0.25;
          return (
            <span
              key={i}
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                marginTop: drop,
                backgroundColor: color,
                boxShadow: `0 0 8px 2px ${color}`,
                animation: `nth-bulb-twinkle ${dur}s ease-in-out ${delay}s infinite`,
                willChange: 'opacity, transform',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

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
        <source src="https://h.v.netease.com/2026/1123/723460358359de7eecf15d99f6d111f4.mp4" />
      </video>
      <FairyLights />
      <MagicalSnowCanvas />
      <MusicPlayer />
    </div>
  );
}
