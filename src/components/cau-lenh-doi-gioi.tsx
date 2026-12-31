import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, AlertCircle } from 'lucide-react';

const COMMAND = '我已知转换规则,返还染色材料需在30天内使用';

const notes = [
  'Vật phẩm nhuộm màu được hoàn trả cần sử dụng trong vòng {30 ngày} kể từ khi nhận.',
  'Sau khi chuyển giới, một số vật phẩm gắn liền với giới tính cũ có thể không còn sử dụng được.',
  'Vui lòng cân nhắc kỹ trước khi thực hiện chuyển giới.',
];

export default function CauLenhDoiGioi() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(COMMAND);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="p-4 sm:p-6 max-w-3xl mx-auto space-y-5 pb-14"
    >
      {/* Câu lệnh chuyển giới */}
      <div
        className="rounded-2xl border shadow-sm overflow-hidden"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
            Câu lệnh chuyển giới
          </p>
          <span
            className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border"
            style={{
              backgroundColor: 'rgba(220,38,38,0.08)',
              borderColor: 'rgba(220,38,38,0.28)',
              color: '#dc2626',
            }}
          >
            Click để sao chép
          </span>
        </div>

        <div className="p-5 space-y-3.5">
          {/* Command box */}
          <div
            onClick={handleCopy}
            title="Click để sao chép"
            className="p-4 sm:p-5 rounded-xl border text-center cursor-pointer transition-all duration-200"
            style={{
              backgroundColor: 'var(--bg-sunken)',
              borderColor: copied ? 'rgba(22,163,74,0.45)' : 'var(--border-strong)',
              boxShadow: copied ? '0 0 0 3px rgba(22,163,74,0.12)' : 'none',
            }}
            onMouseEnter={e => {
              if (!copied) {
                e.currentTarget.style.borderColor = 'rgba(220,38,38,0.48)';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(220,38,38,0.1)';
              }
            }}
            onMouseLeave={e => {
              if (!copied) {
                e.currentTarget.style.borderColor = 'var(--border-strong)';
                e.currentTarget.style.boxShadow = 'none';
              }
            }}
          >
            <p
              className="text-base sm:text-lg font-chinese leading-relaxed tracking-wide select-all"
              style={{ color: 'var(--text-1)' }}
            >
              我已知转换规则,返还染色材料需在
              <span
                className="font-bold px-1.5 py-0.5 mx-0.5 rounded-md"
                style={{ color: '#dc2626', backgroundColor: 'rgba(220,38,38,0.12)' }}
              >
                30天
              </span>
              内使用
            </p>
          </div>

          {/* Copy button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.008 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleCopy}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-colors shadow-sm ${
              copied
                ? 'bg-green-600 text-white shadow-green-600/20'
                : 'bg-red-600 hover:bg-red-700 text-white shadow-red-600/20'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={copied ? 'ok' : 'cp'}
                initial={{ y: 5, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -5, opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="flex items-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check size={15} strokeWidth={2.8} />
                    Đã sao chép câu lệnh!
                  </>
                ) : (
                  <>
                    <Copy size={15} />
                    Sao chép câu lệnh
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </motion.button>

          <p className="text-center text-[11.5px]" style={{ color: 'var(--text-3)' }}>
            Dán câu lệnh vào ô xác nhận trong trò chơi để chuyển giới thành công.
          </p>
        </div>
      </div>

      {/* Lưu ý quan trọng */}
      <div
        className="rounded-2xl border shadow-sm overflow-hidden"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-5 py-3.5 border-b flex items-center gap-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <AlertCircle size={14} style={{ color: '#dc2626' }} className="shrink-0" />
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
            Lưu ý quan trọng
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5">
          {notes.map((note, i) => {
            const parts = note.split(/\{([^}]+)\}/g);
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06, duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-3 p-3 rounded-xl border transition-colors"
                style={{
                  backgroundColor: 'var(--bg-sunken)',
                  borderColor: 'var(--border)',
                }}
              >
                <span
                  className="mt-0.5 shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-black"
                  style={{
                    backgroundColor: 'rgba(220,38,38,0.12)',
                    color: '#dc2626',
                    border: '1px solid rgba(220,38,38,0.32)',
                  }}
                >
                  {i + 1}
                </span>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-1)' }}>
                  {parts.map((p, j) =>
                    j % 2 === 1 ? (
                      <span
                        key={j}
                        className="font-bold px-1 py-0.5 rounded"
                        style={{ color: '#dc2626', backgroundColor: 'rgba(220,38,38,0.1)' }}
                      >
                        {p}
                      </span>
                    ) : (
                      p
                    )
                  )}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
