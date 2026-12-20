import { motion } from 'motion/react';

export default function Footer() {
  return (
    <footer
      className="relative w-full overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, rgba(20, 22, 28, 0.96) 0%, rgba(14, 15, 20, 0.98) 100%)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      {/* Animated jade → gold → rose shimmer beam along top edge */}
      <motion.div
        className="absolute top-0 left-0 h-[1.5px]"
        style={{
          width: '48%',
          background: 'linear-gradient(90deg, transparent, #00FFAAcc, #fde68add, #fb7185cc, transparent)',
        }}
        animate={{ x: ['-100%', '220%'] }}
        transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.4 }}
      />

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-3 px-4">
        <span className="text-sm flex items-center gap-1.5">
          <span className="nth-footer-quote">
            Vẽ ra ngàn thế giới, nhưng không vẽ nổi một người đã rời đi
          </span>
          <span className="nth-footer-heart" aria-hidden="true">💔</span>
        </span>

        <span style={{ color: 'rgba(255,255,255,0.22)', fontSize: '12px' }}>|</span>

        <span className="text-xs flex items-center gap-1.5" style={{ color: 'rgba(226,232,240,0.78)' }}>
          <span>Tạo bởi</span>

          <span className="relative inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              style={{
                fontSize: 9,
                color: '#00FFAA',
                animation: 'nth-sig-sparkle 2.4s ease-in-out infinite',
              }}
            >
              ✦
            </span>
            <a href="/admin" className="nth-meo-sig">
              Mèo.Đi.Bụi
            </a>
            <span
              aria-hidden="true"
              style={{
                fontSize: 9,
                color: '#fde68a',
                animation: 'nth-sig-sparkle 2.4s ease-in-out 1.1s infinite',
              }}
            >
              ✦
            </span>
          </span>

          <span style={{ color: 'rgba(226,232,240,0.52)' }}>&copy; 2025</span>
        </span>
      </div>
    </footer>
  );
}
