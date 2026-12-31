import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, ArrowLeftRight, RefreshCw, ChevronDown } from 'lucide-react';

interface ClassVariant {
  vn: string;
  zh: string;
}

interface ClassType {
  vn: string;
  zh: string;
  icon: string;
  color: string;
  textColor?: string;
  variants?: ClassVariant[];
}

const classes: ClassType[] = [
  {
    vn: 'Thiết Y',
    zh: '铁衣',
    icon: '/images/icon-phai/thiet-y.png',
    color: '#fdd47d',
    textColor: '#b45309',
    variants: [
      { vn: 'Thiết Y', zh: '铁衣' },
      { vn: 'Thiết Y Phá', zh: '破铁' },
      { vn: 'Thiết Y Ngự', zh: '御铁' },
    ],
  },
  { vn: 'Cửu Linh', zh: '九灵', icon: '/images/icon-phai/cuu-linh.png', color: '#8663aa' },
  {
    vn: 'Tố Vấn',
    zh: '素问',
    icon: '/images/icon-phai/to-van.png',
    color: '#e5acaa',
    textColor: '#be185d',
    variants: [
      { vn: 'Tố Vấn', zh: '素问' },
      { vn: 'Thiên Vấn', zh: '天问' },
    ],
  },
  { vn: 'Toái Mộng', zh: '碎梦', icon: '/images/icon-phai/toai-mong.png', color: '#94cbd2', textColor: '#0e7490' },
  { vn: 'Huyết Hà', zh: '血河', icon: '/images/icon-phai/huyet-ha.png', color: '#ea6b66', textColor: '#c0392b' },
  { vn: 'Thần Tương', zh: '神相', icon: '/images/icon-phai/than-tuong.png', color: '#446fb5' },
  { vn: 'Long Ngâm', zh: '龙吟', icon: '/images/icon-phai/long-ngam.png', color: '#52bc9d', textColor: '#0f766e' },
  { vn: 'Huyền Cơ', zh: '玄机', icon: '/images/icon-phai/huyen-co.png', color: '#ece69d', textColor: '#854d0e' },
  { vn: 'Triều Quang', zh: '潮光', icon: '/images/icon-phai/trieu-quang.png', color: '#88b1de', textColor: '#1d4ed8' },
  {
    vn: 'Thương Lan',
    zh: '沧澜',
    icon: '/images/icon-phai/thuong-lang.png',
    color: '#756fb0',
    variants: [
      { vn: 'Thương Lan', zh: '沧澜' },
      { vn: 'Cuồng Lan', zh: '狂澜' },
      { vn: 'Trấn Hải', zh: '镇海' },
    ],
  },
  {
    vn: 'Hồng Âm',
    zh: '鸿音',
    icon: '/images/icon-phai/hong-am.png',
    color: '#f4c70a',
    textColor: '#a16207',
    variants: [
      { vn: 'Hồng Âm', zh: '鸿音' },
      { vn: 'Kinh Hồng', zh: '惊鸿' },
      { vn: 'Diệu Âm', zh: '妙音' },
    ],
  },
];

function getSectText(c: ClassType) {
  return c.textColor ?? c.color;
}

function ClassDropdown({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: ClassType | null;
  onChange: (c: ClassType) => void;
  placeholder: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeColor = value ? value.color : '#dc2626';
  const activeText = value ? getSectText(value) : 'var(--text-1)';

  return (
    <div ref={ref} className="relative flex-1 min-w-0">
      <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5 px-0.5" style={{ color: 'var(--text-3)' }}>
        {label}
      </div>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full min-h-[60px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl border-2 transition-all duration-200 cursor-pointer text-left"
        style={{
          borderColor: open ? `${activeColor}` : value ? `${activeColor}88` : 'var(--border)',
          borderStyle: value || open ? 'solid' : 'dashed',
          backgroundColor: value ? `${activeColor}18` : 'var(--bg-sunken)',
          boxShadow: open ? `0 0 0 3px ${activeColor}28` : value ? `0 4px 12px -6px ${activeColor}66` : 'none',
        }}
      >
        {value ? (
          <>
            <img src={value.icon} alt={value.vn} className="w-8 h-8 object-contain shrink-0" referrerPolicy="no-referrer" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-black truncate leading-tight" style={{ color: activeText }}>
                {value.vn}
              </div>
              <div className="text-xs font-chinese leading-tight mt-0.5" style={{ color: 'var(--text-3)' }}>
                {value.zh}
              </div>
            </div>
          </>
        ) : (
          <span className="text-sm font-medium flex-1 text-center py-1" style={{ color: 'var(--text-3)' }}>
            {placeholder}
          </span>
        )}
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="shrink-0 flex"
          style={{ color: 'var(--text-3)' }}
        >
          <ChevronDown size={15} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-full mt-2 left-0 right-0 z-50 rounded-2xl shadow-2xl overflow-hidden border"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
          >
            <div className="p-1.5 max-h-72 overflow-y-auto custom-scrollbar space-y-0.5">
              {classes.map(c => {
                const isActive = value?.zh === c.zh;
                const txt = getSectText(c);
                return (
                  <button
                    key={c.zh}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onChange(c);
                      setOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer transition-colors duration-100"
                    style={{
                      backgroundColor: isActive ? `${c.color}24` : 'transparent',
                      color: isActive ? txt : 'var(--text-1)',
                    }}
                    onMouseEnter={e => {
                      if (!isActive) e.currentTarget.style.backgroundColor = `${c.color}14`;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.backgroundColor = isActive ? `${c.color}24` : 'transparent';
                    }}
                  >
                    <img src={c.icon} alt={c.vn} className="w-7 h-7 object-contain shrink-0" referrerPolicy="no-referrer" />
                    <span className="text-sm font-bold" style={{ color: isActive ? txt : 'var(--text-1)' }}>
                      {c.vn}
                    </span>
                    <span className="font-chinese text-xs ml-auto" style={{ color: 'var(--text-3)' }}>
                      {c.zh}
                    </span>
                    {isActive && <Check size={14} strokeWidth={2.5} className="shrink-0" style={{ color: txt }} />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ClassChangeCommand() {
  const [oldClass, setOldClass] = useState<ClassType | null>(null);
  const [newClass, setNewClass] = useState<ClassType | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [swapSpin, setSwapSpin] = useState(0);
  const [hoveredZh, setHoveredZh] = useState<string | null>(null);
  const [variantIdx, setVariantIdx] = useState<Map<string, number>>(new Map());
  const lastPairRef = useRef<{ from: ClassType; to: ClassType } | null>(null);

  if (oldClass && newClass) {
    lastPairRef.current = { from: oldClass, to: newClass };
  }

  const cycleVariant = (zh: string, total: number) => {
    setVariantIdx(prev => {
      const next = new Map(prev);
      const cur = next.get(zh) ?? 0;
      next.set(zh, (cur + 1) % total);
      return next;
    });
  };

  const handleCardSelect = (c: ClassType) => {
    if (oldClass?.zh === c.zh) {
      setOldClass(null);
      return;
    }
    if (newClass?.zh === c.zh) {
      setNewClass(null);
      return;
    }
    if (!oldClass) {
      setOldClass(c);
    } else if (!newClass) {
      setNewClass(c);
    } else {
      setNewClass(c);
    }
  };

  const handleSwap = () => {
    setSwapSpin(s => s + 180);
    const t = oldClass;
    setOldClass(newClass);
    setNewClass(t);
  };

  const command =
    oldClass && newClass
      ? `我已知流派转换的相关规则，自愿承担从${oldClass.zh}转为${newClass.zh}带来的后果和风险`
      : null;

  const handleCopy = () => {
    if (!command) return;
    navigator.clipboard.writeText(command);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6 pb-14"
    >
      {/* Tạo câu lệnh */}
      <div
        className="rounded-2xl border shadow-sm"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
            Tạo câu lệnh đổi phái
          </p>
          {(oldClass || newClass) && (
            <button
              type="button"
              onClick={() => {
                setOldClass(null);
                setNewClass(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors"
              style={{ color: 'var(--text-3)' }}
            >
              <RefreshCw size={12} /> Chọn lại
            </button>
          )}
        </div>

        <div className="p-5">
          {/* Dropdowns + nút đảo chiều */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <ClassDropdown
              label="Phái hiện tại"
              value={oldClass}
              onChange={setOldClass}
              placeholder="Chọn phái hiện tại"
            />
            <motion.button
              type="button"
              onClick={handleSwap}
              disabled={!oldClass && !newClass}
              title="Đảo chiều môn phái"
              animate={{ rotate: swapSpin }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              whileTap={{ scale: 0.9 }}
              className="self-center sm:self-end sm:mb-[10px] w-10 h-10 rounded-full border flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              style={{
                backgroundColor: 'var(--bg-sunken)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-2)',
              }}
            >
              <ArrowLeftRight size={15} />
            </motion.button>
            <ClassDropdown
              label="Phái muốn chuyển"
              value={newClass}
              onChange={setNewClass}
              placeholder="Chọn phái muốn chuyển"
            />
          </div>

          {/* Output (CSS grid-template-rows để giãn/co 60fps không giật cuối frame) */}
          {(() => {
            const isReady = Boolean(command && oldClass && newClass);
            const displayPair = isReady
              ? { from: oldClass!, to: newClass! }
              : lastPairRef.current;
            return (
              <div
                style={{
                  display: 'grid',
                  gridTemplateRows: isReady ? '1fr' : '0fr',
                  opacity: isReady ? 1 : 0,
                  transition: 'grid-template-rows 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease',
                  pointerEvents: isReady ? 'auto' : 'none',
                }}
              >
                <div className="overflow-hidden">
                  {displayPair && (
                    <div className="space-y-2.5 pt-4">
                      <div
                        onClick={handleCopy}
                        title="Click để sao chép"
                        className="p-4 sm:p-5 rounded-xl border text-center cursor-pointer transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: copiedCmd ? 'rgba(22,163,74,0.45)' : 'var(--border-strong)',
                        }}
                      >
                        <p className="text-sm sm:text-base font-chinese leading-relaxed tracking-wide select-all" style={{ color: 'var(--text-1)' }}>
                          我已知流派转换的相关规则，自愿承担从
                          <span
                            className="font-bold px-1 rounded"
                            style={{ color: getSectText(displayPair.from), backgroundColor: `${displayPair.from.color}22` }}
                          >
                            {displayPair.from.zh}
                          </span>
                          转为
                          <span
                            className="font-bold px-1 rounded"
                            style={{ color: getSectText(displayPair.to), backgroundColor: `${displayPair.to.color}22` }}
                          >
                            {displayPair.to.zh}
                          </span>
                          带来的后果和风险
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.008 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleCopy}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-colors shadow-sm ${
                            copiedCmd ? 'bg-green-600 text-white' : 'bg-red-600 hover:bg-red-700 text-white'
                          }`}
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={copiedCmd ? 'ok' : 'cp'}
                              initial={{ y: 5, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              exit={{ y: -5, opacity: 0 }}
                              transition={{ duration: 0.12 }}
                              className="flex items-center gap-1.5"
                            >
                              {copiedCmd ? (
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
                      </div>
                      <p className="text-center text-[11.5px]" style={{ color: 'var(--text-3)' }}>
                        Dán câu lệnh vào ô xác nhận trong trò chơi để chuyển từ{' '}
                        <strong style={{ color: getSectText(displayPair.from) }}>{displayPair.from.vn}</strong> sang{' '}
                        <strong style={{ color: getSectText(displayPair.to) }}>{displayPair.to.vn}</strong>.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div
            style={{
              display: 'grid',
              gridTemplateRows: command ? '0fr' : '1fr',
              opacity: command ? 0 : 1,
              transition: 'grid-template-rows 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease',
            }}
          >
            <div className="overflow-hidden">
              <p className="text-center text-sm pt-3.5" style={{ color: 'var(--text-3)' }}>
                Chọn từ dropdown hoặc click trực tiếp vào 2 môn phái bên dưới để tạo câu lệnh.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách phái */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
            Danh sách môn phái ({classes.length})
          </p>
          <span className="text-[11.5px]" style={{ color: 'var(--text-3)' }}>
            Click thẻ để chọn nhanh · Bấm nhãn nhánh để xem tên nhánh
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {classes.map((c, i) => {
            const idx = variantIdx.get(c.zh) ?? 0;
            const display = c.variants ? c.variants[idx] : c;
            const isAltActive = idx > 0;
            const isOld = oldClass?.zh === c.zh;
            const isNew = newClass?.zh === c.zh;
            const isHovered = hoveredZh === c.zh;
            const txt = getSectText(c);

            return (
              <motion.div
                key={c.zh}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025, duration: 0.2 }}
                onMouseEnter={() => setHoveredZh(c.zh)}
                onMouseLeave={() => setHoveredZh(null)}
                onClick={() => {
                  if (window.getSelection()?.toString().trim()) return;
                  handleCardSelect(c);
                }}
                className="relative flex flex-col items-center gap-2 p-4 rounded-2xl border cursor-pointer transition-all duration-200"
                style={{
                  backgroundColor: isOld || isNew ? `${c.color}1e` : isHovered ? `${c.color}12` : 'var(--bg-card)',
                  borderColor: isOld || isNew || isHovered ? `${c.color}99` : 'var(--border)',
                  boxShadow:
                    isOld || isNew
                      ? `0 8px 20px -10px ${c.color}99`
                      : isHovered
                        ? `0 8px 18px -12px ${c.color}88`
                        : '0 1px 2px rgba(0,0,0,0.03)',
                  transform: isHovered ? 'translateY(-2px)' : 'none',
                }}
              >
                {/* Badge trạng thái đang chọn */}
                {(isOld || isNew) && (
                  <span
                    className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
                    style={{
                      backgroundColor: `${c.color}28`,
                      color: txt,
                      border: `1px solid ${c.color}66`,
                    }}
                  >
                    {isOld ? 'Hiện tại' : 'Chuyển sang'}
                  </span>
                )}

                {/* Nút chuyển nhánh rõ ràng */}
                {c.variants && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      cycleVariant(c.zh, c.variants!.length);
                    }}
                    title={`Nhánh ${idx + 1}/${c.variants.length} — bấm để xem tên nhánh khác`}
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition-colors"
                    style={{
                      color: isAltActive ? txt : 'var(--text-3)',
                      backgroundColor: isAltActive ? `${c.color}24` : 'var(--bg-sunken)',
                      borderColor: isAltActive ? `${c.color}66` : 'var(--border)',
                    }}
                  >
                    <ArrowLeftRight size={9} />
                    {c.variants.length} nhánh
                  </button>
                )}

                <img
                  src={c.icon}
                  alt={display.vn}
                  className="w-11 h-11 object-contain mt-2 transition-transform duration-200"
                  style={{ transform: isHovered ? 'scale(1.08)' : 'scale(1)' }}
                  referrerPolicy="no-referrer"
                />
                <div
                  className="text-center select-text cursor-text"
                  onClick={e => e.stopPropagation()}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={display.vn}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                    >
                      <div
                        className="text-[20px] leading-tight select-text"
                        style={{
                          color: isOld || isNew ? txt : 'color-mix(in srgb, var(--text-1) 75%, var(--text-2))',
                          fontFamily: 'var(--font-skill)',
                          fontWeight: 100,
                        }}
                      >
                        {display.vn}
                      </div>
                      <div
                        className="font-chinese text-[17px] leading-tight font-medium select-text mt-1.5"
                        style={{ color: 'var(--text-2)' }}
                      >
                        {display.zh}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
