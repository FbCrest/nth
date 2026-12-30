// Lucian UX/UI Prompt #450 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#450
import { RefObject, useEffect, useRef, useState } from 'react';

interface BackToTopProps {
  scrollContainerRef: RefObject<HTMLElement | null>;
  resetKey?: string;
}

export default function BackToTop({ scrollContainerRef, resetKey }: BackToTopProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);
  const flyingRef = useRef(false);
  const [visible, setVisible] = useState(false);

  const setProgress = (value: number, durationMs: number) => {
    const btn = btnRef.current;
    if (!btn) return;
    const clamped = Math.max(0, Math.min(1, value));
    btn.style.setProperty('--pd', `${durationMs}ms`);
    btn.style.setProperty('--p', clamped.toFixed(3));
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const update = () => {
      if (flyingRef.current) return;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (maxScroll <= 16) {
        setVisible(false);
        setProgress(0, 200);
        return;
      }
      const ratio = el.scrollTop / maxScroll;
      setVisible(el.scrollTop > 16);
      setProgress(ratio, 180);
    };

    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    const observer = new ResizeObserver(update);
    observer.observe(el);

    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, [scrollContainerRef, resetKey]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = () => {
    const el = scrollContainerRef.current;
    const btn = btnRef.current;
    if (!el || !btn) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    flyingRef.current = true;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    btn.classList.remove('is-fly');
    void btn.offsetWidth;
    btn.classList.add('is-fly');

    setProgress(0, reducedMotion ? 1 : 700);
    el.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });

    timerRef.current = window.setTimeout(() => {
      setVisible(false);
      btn.classList.remove('is-fly');
      flyingRef.current = false;
      timerRef.current = null;
    }, reducedMotion ? 200 : 850);
  };

  return (
    <>
      <style>{`
        .u450 {
          --ux-surface: var(--bg-card, #FFFFFF);
          --ux-ink: var(--text-1, #16151B);
          --ux-line: var(--border, rgba(22, 21, 27, 0.09));
          --ux-accent: #dc2626;
          --ux-shadow-strong: rgba(220, 38, 38, 0.28);
          --ux-ease: cubic-bezier(.2, .8, .2, 1);
          --ux-spring: cubic-bezier(.34, 1.45, .64, 1);
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 50;
          pointer-events: none;
          box-sizing: border-box;
        }
        .dark .u450 {
          --ux-accent: #f87171;
          --ux-shadow-strong: rgba(0, 0, 0, 0.72);
        }
        .u450, .u450 *, .u450 *::before, .u450 *::after {
          box-sizing: border-box;
        }
        .u450-top {
          position: relative;
          width: 44px;
          height: 44px;
          display: grid;
          place-items: center;
          padding: 0;
          border: 0;
          border-radius: 50%;
          background: var(--ux-surface);
          color: var(--ux-ink);
          box-shadow: 0 0 0 1px var(--ux-line), 0 10px 22px -12px var(--ux-shadow-strong);
          overflow: hidden;
          cursor: pointer;
          pointer-events: auto;
          -webkit-tap-highlight-color: transparent;
          transition: transform .5s var(--ux-spring), opacity .25s, visibility 0s;
        }
        .u450-top:hover {
          transform: translateY(-2px);
        }
        .u450-top:active {
          transform: scale(.92);
        }
        .u450-top:focus-visible {
          outline: 2px solid var(--ux-accent);
          outline-offset: 2px;
        }
        .u450-top > * {
          grid-area: 1 / 1;
        }
        .u450-top svg.rg {
          position: absolute;
          inset: 0;
          width: 44px;
          height: 44px;
          transform: rotate(-90deg);
          pointer-events: none;
        }
        .u450-top .rg circle {
          fill: none;
          stroke-width: 2.5;
        }
        .u450-top .rg .tr {
          stroke: var(--ux-line);
        }
        .u450-top .rg .pr {
          stroke: var(--ux-accent);
          stroke-linecap: round;
          stroke-dasharray: 122.5;
          stroke-dashoffset: calc(122.5 * (1 - var(--p, 0)));
          transition: stroke-dashoffset var(--pd, .8s) cubic-bezier(.4, 0, .2, 1);
        }
        .u450-top svg.ar {
          width: 18px;
          height: 18px;
          fill: none;
          stroke: currentColor;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .u450-top.is-fly svg.ar {
          animation: u450-fly .7s cubic-bezier(.5, 0, .3, 1);
        }
        @keyframes u450-fly {
          45% { transform: translateY(-30px); opacity: 0; }
          46% { transform: translateY(26px); opacity: 0; }
        }
        .u450-top.is-hide {
          transform: translateY(10px) scale(.6);
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transition: transform .35s var(--ux-ease), opacity .25s, visibility 0s .35s;
        }
        @media (max-width: 640px) {
          .u450 {
            right: 16px;
            bottom: 16px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .u450, .u450 *, .u450 *::before, .u450 *::after {
            animation-duration: .001ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .001ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>
      <div className="u450">
        <button
          ref={btnRef}
          type="button"
          className={`u450-top${visible ? '' : ' is-hide'}`}
          aria-label="Lên đầu trang"
          aria-hidden={!visible}
          tabIndex={visible ? 0 : -1}
          title="Lên đầu trang"
          onClick={handleClick}
        >
          <svg className="rg" viewBox="0 0 44 44" aria-hidden="true">
            <circle className="tr" cx="22" cy="22" r="19.5" />
            <circle className="pr" cx="22" cy="22" r="19.5" />
          </svg>
          <svg className="ar" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M9 14.5V4M4.5 8 9 3.5 13.5 8" />
          </svg>
        </button>
      </div>
    </>
  );
}
