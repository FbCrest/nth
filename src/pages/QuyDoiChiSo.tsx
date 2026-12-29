import { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, Trash2, ArrowLeftRight, BookOpen, Swords, Shield,
  ChevronDown, Check, Flame, RotateCcw, ListFilter, HelpCircle,
  Download, Upload,
} from 'lucide-react';

// ── Shared Types & Helpers ───────────────────────────────────────────────────
type StatKey = 'suc_manh' | 'khi_hai' | 'can_cot' | 'than_phap' | 'suc_ben';

interface StatRow {
  id: number;
  key: StatKey;
  value: number;
}

interface DerivedTotals {
  tanCong: number;
  phaPhong: number;
  hoiTam: number;
  khangHoiTam: number;
  phongNgu: number;
  khiHuyet: number;
  hoiMau: number;
}

const STAT_OPTIONS: Array<{
  key: StatKey;
  label: string;
  zh: string;
  color: string;
  bg: string;
}> = [
  { key: 'suc_manh',  label: 'Sức Mạnh',  zh: '力量', color: '#b91c1c', bg: 'rgba(239,68,68,0.10)'  },
  { key: 'khi_hai',   label: 'Khí Hải',   zh: '气海', color: '#1e40af', bg: 'rgba(59,130,246,0.10)' },
  { key: 'can_cot',   label: 'Căn Cốt',   zh: '根骨', color: '#15803d', bg: 'rgba(34,197,94,0.10)'  },
  { key: 'than_phap', label: 'Thân Pháp', zh: '身法', color: '#6b21a8', bg: 'rgba(168,85,247,0.10)' },
  { key: 'suc_ben',   label: 'Sức Bền',   zh: '耐力', color: '#854d0e', bg: 'rgba(234,179,8,0.12)'  },
];

// Formulas from nshm/js/main-WTF6WA6Z.js
const PVE_DEF_COEFF = 1.5 * Math.pow(72, 1.8);
const PVE_CRIT_COEFF = 0.6 * Math.pow(72, 1.8);
const PVP_DEF_COEFF = 1.5 * Math.pow(66, 1.8);
const PVP_CRIT_COEFF = 0.6 * Math.pow(66, 1.8);

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function fmtNum(n: number, digits = 2): string {
  if (!isFinite(n)) return '0';
  return n.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

function fmtPct(ratio: number): string {
  if (!isFinite(ratio)) return '0%';
  return `${(ratio * 100).toFixed(2)}%`;
}

function calcDerived(rows: StatRow[]): DerivedTotals {
  const d: DerivedTotals = {
    tanCong: 0, phaPhong: 0, hoiTam: 0,
    khangHoiTam: 0, phongNgu: 0, khiHuyet: 0, hoiMau: 0,
  };
  for (const row of rows) {
    const v = Number(row.value) || 0;
    switch (row.key) {
      case 'suc_manh':
      case 'khi_hai':
        d.tanCong += v * 2.5;
        d.phaPhong += v * 1.0;
        break;
      case 'can_cot':
        d.khiHuyet += v * 115;
        d.tanCong += v * 1.0;
        d.hoiMau += v * 0.25;
        break;
      case 'than_phap':
        d.hoiTam += v * 6.0;
        d.khangHoiTam += v * 2.0;
        break;
      case 'suc_ben':
        d.phongNgu += v * 2.75;
        d.tanCong += v * 1.0;
        break;
    }
  }
  return d;
}

function derivedToBadges(d: DerivedTotals): Array<{ label: string; value: number; color: string }> {
  return [
    { label: 'Tấn Công', value: d.tanCong, color: '#dc2626' },
    { label: 'Phá Phòng', value: d.phaPhong, color: '#1e40af' },
    { label: 'Hội Tâm', value: d.hoiTam, color: '#6b21a8' },
    { label: 'Kháng Hội Tâm', value: d.khangHoiTam, color: '#6b21a8' },
    { label: 'Phòng Ngự', value: d.phongNgu, color: '#854d0e' },
    { label: 'Khí Huyết tối đa', value: d.khiHuyet, color: '#15803d' },
    { label: 'Hồi Khí Huyết', value: d.hoiMau, color: '#15803d' },
  ].filter(item => item.value > 0);
}

// ── Custom Styled Dropdown ───────────────────────────────────────────────────
function StatSelect({ value, onChange }: { value: StatKey; onChange: (key: StatKey) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = STAT_OPTIONS.find(o => o.key === value) ?? STAT_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative flex-1 min-w-0">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors"
        style={{
          backgroundColor: 'var(--bg-sunken)',
          borderColor: open ? current.color : 'var(--border)',
          color: 'var(--text-1)',
        }}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: current.color }} />
          <span className="truncate">
            {current.label}{' '}
            <span style={{ color: 'var(--text-3)', fontWeight: 500 }}>({current.zh})</span>
          </span>
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.18 }}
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
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border p-1.5 shadow-lg"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border)',
              boxShadow: '0 12px 28px rgba(0,0,0,0.12)',
            }}
          >
            {STAT_OPTIONS.map(opt => {
              const active = opt.key === value;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => { onChange(opt.key); setOpen(false); }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? opt.bg : 'transparent',
                    color: active ? opt.color : 'var(--text-1)',
                    fontWeight: active ? 700 : 500,
                  }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                    <span>
                      {opt.label}{' '}
                      <span style={{ opacity: 0.65, fontWeight: 500 }}>({opt.zh})</span>
                    </span>
                  </span>
                  {active && <Check size={14} style={{ color: opt.color }} />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Smart Number Input (replaces leading "0" cleanly when typing) ────────────
function sanitizeNumberDraft(raw: string): string {
  if (raw === '' || raw === '-' || raw === '.') return raw;
  // Strip leading zeros before non-dot digits: "05" -> "5", "00" -> "0", "-05" -> "-5"
  return raw.replace(/^(-?)0+(\d)/, '$1$2');
}

function SmartNumberInput({
  value,
  onChange,
  step = 1,
  className,
  style,
}: {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(String(value));
    } else if (Number(text) !== value && text !== '' && text !== '-' && text !== '.') {
      setText(String(value));
    }
  }, [value, focused]);

  return (
    <input
      type="number"
      step={step}
      value={text}
      onFocus={e => {
        setFocused(true);
        if (value === 0) e.currentTarget.select();
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = Number(text);
        if (text === '' || isNaN(parsed)) {
          setText('0');
          onChange(0);
        } else {
          setText(String(parsed));
        }
      }}
      onChange={e => {
        const cleaned = sanitizeNumberDraft(e.target.value);
        setText(cleaned);
        if (cleaned === '' || cleaned === '-' || cleaned === '.') {
          onChange(0);
          return;
        }
        const parsed = Number(cleaned);
        if (!isNaN(parsed)) {
          onChange(parsed);
        }
      }}
      className={className}
      style={style}
    />
  );
}

function formatSignedPct(val: number): string {
  const num = fmtNum(val, 1);
  return val > 0 ? `+${num}%` : `${num}%`;
}

function BadgeTooltip({
  text,
  lines,
  isNeg,
}: {
  text: string;
  lines?: string[];
  isNeg: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);

  const handleEnter = () => {
    const el = ref.current;
    if (!el || !lines || lines.length === 0) return;
    const rect = el.getBoundingClientRect();
    const halfW = 140;
    const clampedLeft = Math.max(halfW + 12, Math.min(window.innerWidth - halfW - 12, rect.left + rect.width / 2));
    setPos({ left: clampedLeft, top: rect.top - 8 });
    setOpen(true);
  };

  return (
    <span
      ref={ref}
      onMouseEnter={handleEnter}
      onMouseLeave={() => setOpen(false)}
      className="shrink-0 inline-flex items-center text-[10.5px] 2xl:text-[11px] font-extrabold px-1.5 py-0.5 rounded-md leading-none cursor-help"
      style={{
        backgroundColor: isNeg ? 'rgba(220,38,38,0.12)' : 'rgba(22,163,74,0.12)',
        color: isNeg ? '#dc2626' : '#15803d',
      }}
    >
      {text}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && lines && lines.length > 0 && (
              <div
                style={{
                  position: 'fixed',
                  left: pos.left,
                  top: pos.top,
                  transform: 'translate(-50%, -100%)',
                  zIndex: 9999,
                  pointerEvents: 'none',
                }}
              >
                <motion.div
                  initial={{ opacity: 0, y: 4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  className="w-[270px] rounded-xl border px-3 py-2.5 text-[11.5px] font-medium leading-relaxed shadow-xl space-y-1 text-left"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-1)',
                    boxShadow: '0 12px 30px rgba(0,0,0,0.14)',
                  }}
                >
                  {lines.map((line, i) => (
                    <div
                      key={i}
                      className={i === 0 ? 'font-bold pb-1 border-b' : ''}
                      style={
                        i === 0
                          ? { borderColor: 'var(--border)', color: isNeg ? '#dc2626' : '#15803d' }
                          : { color: 'var(--text-2)' }
                      }
                    >
                      {line}
                    </div>
                  ))}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </span>
  );
}

// ── Reusable Number Input ────────────────────────────────────────────────────
function NumField({
  label, value, onChange, step = 1, suffix, accent, bonusText, bonusLines,
}: {
  label: string; value: number; onChange: (n: number) => void;
  step?: number; suffix?: string; accent?: string; bonusText?: string; bonusLines?: string[];
}) {
  const isNeg = !!bonusText && bonusText.startsWith('-');
  return (
    <label className="flex flex-col gap-1 text-xs 2xl:text-[13px] font-semibold" style={{ color: 'var(--text-2)' }}>
      <span className="flex items-center justify-between gap-1">
        <span className="truncate">{label}</span>
        {bonusText && <BadgeTooltip text={bonusText} lines={bonusLines} isNeg={isNeg} />}
      </span>
      <div className="relative flex items-center">
        <SmartNumberInput
          step={step}
          value={value}
          onChange={onChange}
          className="w-full px-3 py-2 2xl:py-2.5 rounded-xl text-[15px] 2xl:text-base font-bold border outline-none transition-colors"
          style={{
            backgroundColor: 'var(--bg-sunken)',
            borderColor: bonusText
              ? isNeg
                ? 'rgba(220,38,38,0.45)'
                : 'rgba(22,163,74,0.45)'
              : 'var(--border)',
            color: accent || 'var(--text-1)',
            paddingRight: suffix ? 30 : 12,
            fontVariantNumeric: 'tabular-nums',
          }}
        />
        {suffix && (
          <span className="absolute right-2.5 text-xs font-bold" style={{ color: 'var(--text-3)' }}>
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.24, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

const STORAGE_KEYS = {
  basic: 'nth_quydoi_basic_v1',
  pve: 'nth_quydoi_pve_v1',
  pvp: 'nth_quydoi_pvp_v1',
} as const;

function readCache<T>(key: string): Partial<T> | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Partial<T>) : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

// ── Tab 1: Quy Đổi Cơ Bản ────────────────────────────────────────────────────
let _rowUid = 10;

function BasicConverterTab() {
  const [sideA, setSideA] = useState<StatRow[]>(() => {
    const cached = readCache<{ sideA?: StatRow[] }>(STORAGE_KEYS.basic);
    return Array.isArray(cached?.sideA) && cached.sideA.length > 0
      ? cached.sideA
      : [{ id: 1, key: 'khi_hai', value: 45 }];
  });
  const [sideB, setSideB] = useState<StatRow[]>(() => {
    const cached = readCache<{ sideB?: StatRow[] }>(STORAGE_KEYS.basic);
    return Array.isArray(cached?.sideB) && cached.sideB.length > 0
      ? cached.sideB
      : [{ id: 2, key: 'than_phap', value: 45 }];
  });

  useEffect(() => {
    writeCache(STORAGE_KEYS.basic, { sideA, sideB });
  }, [sideA, sideB]);

  useEffect(() => {
    const maxId = Math.max(10, ...sideA.map(r => r.id), ...sideB.map(r => r.id));
    if (maxId > _rowUid) _rowUid = maxId;
  }, [sideA, sideB]);

  const derivedA = useMemo(() => calcDerived(sideA), [sideA]);
  const derivedB = useMemo(() => calcDerived(sideB), [sideB]);

  const updateRow = (side: 'A' | 'B', id: number, patch: Partial<StatRow>) => {
    const setter = side === 'A' ? setSideA : setSideB;
    setter(prev => prev.map(row => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addRow = (side: 'A' | 'B') => {
    const setter = side === 'A' ? setSideA : setSideB;
    setter(prev => [...prev, { id: ++_rowUid, key: side === 'A' ? 'suc_manh' : 'can_cot', value: 0 }]);
  };

  const removeRow = (side: 'A' | 'B', id: number) => {
    const setter = side === 'A' ? setSideA : setSideB;
    setter(prev => (prev.length > 1 ? prev.filter(r => r.id !== id) : prev));
  };

  const swapSides = () => {
    const tmp = sideA;
    setSideA(sideB);
    setSideB(tmp);
  };

  const summaryRows = [
    { label: 'Tấn Công', a: derivedA.tanCong, b: derivedB.tanCong },
    { label: 'Phá Phòng', a: derivedA.phaPhong, b: derivedB.phaPhong },
    { label: 'Hội Tâm', a: derivedA.hoiTam, b: derivedB.hoiTam },
    { label: 'Kháng Hội Tâm', a: derivedA.khangHoiTam, b: derivedB.khangHoiTam },
    { label: 'Phòng Ngự', a: derivedA.phongNgu, b: derivedB.phongNgu },
    { label: 'Khí Huyết tối đa', a: derivedA.khiHuyet, b: derivedB.khiHuyet },
    { label: 'Hồi Khí Huyết', a: derivedA.hoiMau, b: derivedB.hoiMau },
  ].filter(item => item.a > 0 || item.b > 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-start">
        {(['A', 'B'] as const).map((side, sideIdx) => {
          const rows = side === 'A' ? sideA : sideB;
          const derived = side === 'A' ? derivedA : derivedB;
          const badges = derivedToBadges(derived);
          const accent = side === 'A' ? '#dc2626' : '#1e40af';
          const accentBg = side === 'A' ? 'rgba(239,68,68,0.10)' : 'rgba(59,130,246,0.10)';

          const card = (
            <motion.div
              key={`card-${side}`}
              layout
              className="rounded-2xl border p-5 space-y-4 shadow-sm"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black"
                    style={{ backgroundColor: accentBg, color: accent }}
                  >
                    {side}
                  </span>
                  <span className="font-bold text-sm" style={{ color: 'var(--text-1)' }}>
                    Phương án {side}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => addRow(side)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors"
                  style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: accent }}
                >
                  <Plus size={12} /> Thêm dòng
                </button>
              </div>

              <div className="space-y-2.5">
                <AnimatePresence initial={false}>
                  {rows.map(row => (
                    <motion.div
                      key={row.id}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="flex items-center gap-2"
                    >
                      <StatSelect value={row.key} onChange={key => updateRow(side, row.id, { key })} />
                      <SmartNumberInput
                        value={row.value}
                        onChange={val => updateRow(side, row.id, { value: val })}
                        className="w-24 px-3 py-2 rounded-xl text-sm font-bold text-right border outline-none"
                        style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: accent }}
                      />
                      <button
                        type="button"
                        onClick={() => removeRow(side, row.id)}
                        disabled={rows.length <= 1}
                        title="Xóa dòng"
                        className="p-2 rounded-lg cursor-pointer disabled:opacity-25 disabled:cursor-default transition-colors"
                        style={{ color: 'var(--text-3)' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div
                className="rounded-xl p-3.5 border space-y-2"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                  Chỉ số nhận được sau quy đổi
                </div>
                {badges.length === 0 ? (
                  <div className="text-xs" style={{ color: 'var(--text-3)' }}>Nhập số điểm để xem kết quả quy đổi.</div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {badges.map(b => (
                      <span
                        key={b.label}
                        className="text-xs font-bold px-2.5 py-1 rounded-lg border"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border)',
                          color: b.color,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        +{fmtNum(b.value)} {b.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          );

          if (sideIdx === 0) {
            return [
              card,
              <div key="swap" className="flex justify-center lg:pt-16">
                <motion.button
                  type="button"
                  whileHover={{ rotate: 180, scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ duration: 0.25 }}
                  onClick={swapSides}
                  title="Đổi chỗ Phương án A và B"
                  className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer border shadow-sm"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)', color: '#dc2626' }}
                >
                  <ArrowLeftRight size={16} />
                </motion.button>
              </div>,
            ];
          }
          return card;
        })}
      </div>

      {summaryRows.length > 0 && (
        <div
          className="rounded-2xl border overflow-hidden shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="px-5 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <Swords size={15} style={{ color: '#dc2626' }} />
            <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
              Chi tiết so sánh sau quy đổi
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-sunken)', color: 'var(--text-2)' }}>
                  <th className="text-left px-5 py-2.5 font-bold">Chỉ số nhận được</th>
                  <th className="text-right px-5 py-2.5 font-bold" style={{ color: '#dc2626' }}>Phương án A</th>
                  <th className="text-right px-5 py-2.5 font-bold" style={{ color: '#1e40af' }}>Phương án B</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.map(r => (
                  <tr key={r.label} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-5 py-2.5 font-medium" style={{ color: 'var(--text-1)' }}>{r.label}</td>
                    <td className="px-5 py-2.5 text-right font-bold" style={{ color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
                      {fmtNum(r.a)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-bold" style={{ color: '#1e40af', fontVariantNumeric: 'tabular-nums' }}>
                      {fmtNum(r.b)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 11 Môn Phái & Buff mặc định trích từ nshm/js/main-WTF6WA6Z.js ────────────
interface SchoolBuff {
  id: string;
  label: string;
  icon?: string;
  color: string;
  summary: string;
  attackPct?: number;       // % Tấn Công cộng thêm
  critPct?: number;         // % Hội Tâm cộng thêm
  ignoreDefObjPct?: number; // % Bỏ qua phòng ngự mục tiêu
  bonusDmgPct?: number;     // % Tăng sát thương (thường / kỹ năng)
  attackSpeedPct?: number;  // % Tốc đánh
}

const SCHOOL_PRESETS: SchoolBuff[] = [
  { id: 'none',        label: 'Không chọn (Tự nhập)', color: '#64748b', summary: 'Không tự cộng buff môn phái.' },
  { id: 'cuu-linh',    label: 'Cửu Linh',    icon: '/images/icon-phai/cuu-linh.png',    color: '#7c3aed', summary: '+8% Tăng Sát Thương chung (từ kỹ năng đặc biệt Đồng Chiến - Vô Mộng / 同战 - 无梦)', bonusDmgPct: 8 },
  { id: 'hong-am',     label: 'Hồng Âm',     icon: '/images/icon-phai/hong-am.png',     color: '#ca8a04', summary: '+6% Tăng Sát Thương chung (từ kỹ năng đặc biệt Nghê Thường Thanh Vận / 霓裳清韵)', bonusDmgPct: 6 },
  { id: 'huyet-ha',    label: 'Huyết Hà',    icon: '/images/icon-phai/huyet-ha.png',    color: '#dc2626', summary: '+6% Tấn Công, +5% Tốc Đánh (từ kỹ năng đặc biệt Liệt Diễm Thương / 烈焰枪)',     attackPct: 6, attackSpeedPct: 5 },
  { id: 'huyen-co',    label: 'Huyền Cơ',    icon: '/images/icon-phai/huyen-co.png',    color: '#a16207', summary: '+6% Hội Tâm, +4% Tăng Cường Kỹ Năng (từ kỹ năng đặc biệt Xuyên Vân Diệt / 穿云灭)', critPct: 6, bonusDmgPct: 4 },
  { id: 'long-ngam',   label: 'Long Ngâm',   icon: '/images/icon-phai/long-ngam.png',   color: '#0d9488', summary: '+5% Bỏ qua phòng ngự, +2% Tăng Sát Thương chung (từ kỹ năng đặc biệt Long Tuyền Minh / 龙泉鸣)', ignoreDefObjPct: 5, bonusDmgPct: 2 },
  { id: 'than-tuong',  label: 'Thần Tương',  icon: '/images/icon-phai/than-tuong.png',  color: '#2563eb', summary: '+7% Tấn Công (từ kỹ năng đặc biệt Đan Diễm Ngưng Băng / 丹焰凝冰)',                attackPct: 7 },
  { id: 'thiet-y',     label: 'Thiết Y',     icon: '/images/icon-phai/thiet-y.png',     color: '#d97706', summary: '+10% Tăng Sát Thương chung (từ Thiết Giáp - nhánh Phá / 铁甲 - 破)',               bonusDmgPct: 10 },
  { id: 'thuong-lan',  label: 'Thương Lan',  icon: '/images/icon-phai/thuong-lang.png', color: '#6366f1', summary: '+5% Tăng Sát Thương chung (từ kỹ năng đặc biệt Kỳ Hữu / 麒佑)',                    bonusDmgPct: 5 },
  { id: 'toai-mong',   label: 'Toái Mộng',   icon: '/images/icon-phai/toai-mong.png',   color: '#0284c7', summary: '+2% Tấn Công (từ kỹ năng đặc biệt Nhất Mộng Thiên Nhất / 一梦千一)',               attackPct: 2 },
  { id: 'to-van',      label: 'Tố Vấn',      icon: '/images/icon-phai/to-van.png',      color: '#db2777', summary: '+6% ST kỹ năng phái (từ kỹ năng đặc biệt Thiên Vấn / 天问)',                       bonusDmgPct: 6 },
  { id: 'trieu-quang', label: 'Triều Quang', icon: '/images/icon-phai/trieu-quang.png', color: '#1d4ed8', summary: '+9% ST kỹ năng phái (từ kỹ năng đặc biệt Hãn Hải Lưu Thâm / 瀚海流深)',            bonusDmgPct: 9 },
];

function formatSchoolSummaryWithValues(
  school: SchoolBuff,
  attack: number,
  criticalStrike: number
): string {
  let text = school.summary;
  if (school.attackPct && attack > 0) {
    const add = (attack * school.attackPct) / 100;
    text = text.replace(
      `+${school.attackPct}% Tấn Công`,
      `+${school.attackPct}% Tấn Công (~+${fmtNum(add, 0)})`
    );
  }
  if (school.critPct && criticalStrike > 0) {
    const add = (criticalStrike * school.critPct) / 100;
    text = text.replace(
      `+${school.critPct}% Hội Tâm`,
      `+${school.critPct}% Hội Tâm (~+${fmtNum(add, 0)})`
    );
  }
  return text;
}

function SchoolSelect({
  value,
  onChange,
  attack,
  criticalStrike,
  label = 'Môn phái (tự cộng buff cơ bản)',
  placeholder,
  hideSummary = false,
}: {
  value: string;
  onChange: (id: string) => void;
  attack?: number;
  criticalStrike?: number;
  label?: string;
  placeholder?: string;
  hideSummary?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = SCHOOL_PRESETS.find(s => s.id === value) ?? SCHOOL_PRESETS[0];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div className="text-xs font-semibold mb-1 truncate" style={{ color: 'var(--text-2)' }}>
        {label}
      </div>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors"
        style={{
          backgroundColor: 'var(--bg-sunken)',
          borderColor: open ? current.color : 'var(--border)',
          color: 'var(--text-1)',
        }}
      >
        <span className="flex items-center gap-2 min-w-0">
          {current.icon ? (
            <img src={current.icon} alt={current.label} className="w-5 h-5 object-contain shrink-0" />
          ) : (
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: current.color }} />
          )}
          <span
            className="font-bold truncate"
            style={{ color: current.id === 'none' ? 'var(--text-2)' : current.color }}
          >
            {current.id === 'none' && placeholder ? placeholder : current.label}
          </span>
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.18 }}
          className="shrink-0 flex"
          style={{ color: 'var(--text-3)' }}
        >
          <ChevronDown size={15} />
        </motion.span>
      </button>

      {!hideSummary && current.id !== 'none' && (
        <div
          className="text-xs font-medium mt-1.5 px-3 py-1.5 rounded-lg border"
          style={{ backgroundColor: `${current.color}10`, borderColor: `${current.color}30`, color: current.color }}
        >
          Buff môn phái:{' '}
          <strong>
            {formatSchoolSummaryWithValues(current, attack ?? 0, criticalStrike ?? 0)}
          </strong>
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border p-1.5 shadow-lg max-h-64 overflow-y-auto custom-scrollbar"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border)',
              boxShadow: '0 12px 28px rgba(0,0,0,0.12)',
            }}
          >
            {SCHOOL_PRESETS.map(school => {
              const active = school.id === value;
              return (
                <button
                  key={school.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => { onChange(school.id); setOpen(false); }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors text-left"
                  style={{
                    backgroundColor: active ? `${school.color}14` : 'transparent',
                    color: active ? school.color : 'var(--text-1)',
                    fontWeight: active ? 700 : 500,
                  }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {school.icon ? (
                      <img src={school.icon} alt={school.label} className="w-5 h-5 object-contain shrink-0" />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: school.color }} />
                    )}
                    <span className="truncate">{school.label}</span>
                  </span>
                  {active && <Check size={14} style={{ color: school.color, flexShrink: 0 }} />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SchoolTransferResult {
  attack: number;
  criticalStrike: number;
  ignoreDefenseObjPct: number;
  bonusDmgPct: number;
  attackSpeedPct: number;
  changes: string[];
}

function calcSchoolTransfer(
  stats: {
    attack: number;
    criticalStrike: number;
    ignoreDefenseObjPct: number;
    bonusDmgPct?: number;
    attackSpeedPct?: number;
  },
  fromSchool: SchoolBuff,
  toSchool: SchoolBuff,
  includeBonusAndSpeed: boolean
): SchoolTransferResult {
  const fromAtkFactor = 1 + (fromSchool.attackPct ?? 0) / 100;
  const toAtkFactor = 1 + (toSchool.attackPct ?? 0) / 100;
  const attack = Math.round((stats.attack / fromAtkFactor) * toAtkFactor);

  const fromCritFactor = 1 + (fromSchool.critPct ?? 0) / 100;
  const toCritFactor = 1 + (toSchool.critPct ?? 0) / 100;
  const criticalStrike = Math.round((stats.criticalStrike / fromCritFactor) * toCritFactor);

  const ignoreDefenseObjPct = Math.max(
    0,
    Number(
      (
        stats.ignoreDefenseObjPct -
        (fromSchool.ignoreDefObjPct ?? 0) +
        (toSchool.ignoreDefObjPct ?? 0)
      ).toFixed(2)
    )
  );

  const bonusDmgPct = includeBonusAndSpeed
    ? Number(
        (
          (stats.bonusDmgPct ?? 0) -
          (fromSchool.bonusDmgPct ?? 0) +
          (toSchool.bonusDmgPct ?? 0)
        ).toFixed(2)
      )
    : stats.bonusDmgPct ?? 0;

  const attackSpeedPct = includeBonusAndSpeed
    ? Math.max(
        0,
        Number(
          (
            (stats.attackSpeedPct ?? 0) -
            (fromSchool.attackSpeedPct ?? 0) +
            (toSchool.attackSpeedPct ?? 0)
          ).toFixed(2)
        )
      )
    : stats.attackSpeedPct ?? 0;

  const changes: string[] = [];
  if (attack !== stats.attack) {
    changes.push(`Tấn Công: ${fmtNum(stats.attack, 0)} → ${fmtNum(attack, 0)}`);
  }
  if (criticalStrike !== stats.criticalStrike) {
    changes.push(`Hội Tâm: ${fmtNum(stats.criticalStrike, 0)} → ${fmtNum(criticalStrike, 0)}`);
  }
  if (ignoreDefenseObjPct !== stats.ignoreDefenseObjPct) {
    changes.push(`Bỏ Qua Phòng Ngự: ${stats.ignoreDefenseObjPct}% → ${ignoreDefenseObjPct}%`);
  }
  if (includeBonusAndSpeed && bonusDmgPct !== (stats.bonusDmgPct ?? 0)) {
    changes.push(`Tăng Sát Thương: ${stats.bonusDmgPct ?? 0}% → ${bonusDmgPct}%`);
  }
  if (includeBonusAndSpeed && attackSpeedPct !== (stats.attackSpeedPct ?? 0)) {
    changes.push(`Tốc Đánh: ${stats.attackSpeedPct ?? 0}% → ${attackSpeedPct}%`);
  }

  return {
    attack,
    criticalStrike,
    ignoreDefenseObjPct,
    bonusDmgPct,
    attackSpeedPct,
    changes,
  };
}

function SchoolTransferRow({
  fromSchoolId,
  toSchoolId,
  onFromChange,
  onToChange,
  attack,
  criticalStrike,
  transfer,
  currentDamage,
  previewDamage,
  onApply,
}: {
  fromSchoolId: string;
  toSchoolId: string;
  onFromChange: (id: string) => void;
  onToChange: (id: string) => void;
  attack: number;
  criticalStrike: number;
  transfer: SchoolTransferResult | null;
  currentDamage: number;
  previewDamage: number | null;
  onApply: () => void;
}) {
  const fromSchool = SCHOOL_PRESETS.find(s => s.id === fromSchoolId) ?? SCHOOL_PRESETS[0];
  const toSchool = SCHOOL_PRESETS.find(s => s.id === toSchoolId) ?? SCHOOL_PRESETS[0];
  const showPreview = toSchool.id !== 'none' && toSchool.id !== fromSchool.id && transfer !== null;
  const deltaPct =
    previewDamage !== null && currentDamage > 0
      ? (previewDamage / currentDamage - 1) * 100
      : 0;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <SchoolSelect
          label="Môn phái hiện tại"
          value={fromSchoolId}
          onChange={onFromChange}
          attack={attack}
          criticalStrike={criticalStrike}
          hideSummary
        />
        <SchoolSelect
          label="Mô phỏng chuyển phái"
          placeholder="Chọn phái muốn chuyển..."
          value={toSchoolId}
          onChange={onToChange}
          hideSummary
        />
      </div>

      {fromSchool.id !== 'none' && (
        <div
          className="text-xs font-medium px-3 py-1.5 rounded-lg border"
          style={{ backgroundColor: `${fromSchool.color}10`, borderColor: `${fromSchool.color}30`, color: fromSchool.color }}
        >
          Buff môn phái:{' '}
          <strong>
            {formatSchoolSummaryWithValues(fromSchool, attack, criticalStrike)}
          </strong>
        </div>
      )}

      {showPreview && transfer && (
        <div
          className="text-xs font-medium px-3 py-1.5 rounded-lg border"
          style={{ backgroundColor: `${toSchool.color}10`, borderColor: `${toSchool.color}30`, color: toSchool.color }}
        >
          Buff {toSchool.label}:{' '}
          <strong>
            {formatSchoolSummaryWithValues(toSchool, transfer.attack, transfer.criticalStrike)}
          </strong>
        </div>
      )}

      {showPreview && transfer && (
        <div
          className="text-xs px-3 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundColor: `${toSchool.color}10`,
            borderColor: `${toSchool.color}35`,
            color: 'var(--text-1)',
          }}
        >
          <div className="space-y-1 min-w-0 flex-1">
            <div className="font-bold flex flex-wrap items-center gap-x-2 gap-y-0.5" style={{ color: toSchool.color }}>
              <span>{fromSchool.label} → {toSchool.label}</span>
              {previewDamage !== null && (
                <span
                  className="font-extrabold"
                  style={{ color: deltaPct >= 0 ? '#15803d' : '#dc2626' }}
                >
                  Sát thương kỳ vọng: {fmtNum(currentDamage, 1)} → {fmtNum(previewDamage, 1)} ({deltaPct >= 0 ? '+' : ''}{deltaPct.toFixed(2)}%)
                </span>
              )}
            </div>
            <div className="text-[11.5px] leading-snug" style={{ color: 'var(--text-2)' }}>
              {transfer.changes.length > 0
                ? transfer.changes.join(' · ')
                : 'Không có thay đổi chỉ số trên các ô nhập.'}
            </div>
          </div>
          <button
            type="button"
            onClick={onApply}
            className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition-colors"
            style={{
              backgroundColor: toSchool.color,
              borderColor: toSchool.color,
              color: '#fff',
            }}
          >
            Áp dụng
          </button>
        </div>
      )}
    </div>
  );
}

// Danh sách phó bản / boss mục tiêu (lấy từ nshm/js/main-WTF6WA6Z.js)
const BOSS_PRESETS = [
  {
    id: 'ky-mong-nguyet-kien-linh-anh-hung',
    name: 'Kỳ Mộng Nguyệt Kiến Lĩnh - Anh Hùng',
    zh: '祈梦月见岭 - 英雄',
    defense: 8815,
    resist: 1727,
    critResist: 3085,
  },
];

// ── Custom Styled Boss / Dungeon Dropdown ────────────────────────────────────
function BossSelect({
  value,
  isCustom,
  onSelect,
}: {
  value: string;
  isCustom: boolean;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = BOSS_PRESETS.find(b => b.id === value) ?? BOSS_PRESETS[0];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div className="text-xs font-semibold mb-1" style={{ color: 'var(--text-2)' }}>
        Phó bản / Boss mục tiêu
      </div>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors"
        style={{
          backgroundColor: 'var(--bg-sunken)',
          borderColor: open ? '#1e40af' : 'var(--border)',
          color: 'var(--text-1)',
        }}
      >
        <span className="truncate">
          {isCustom ? (
            <span style={{ color: '#b45309', fontWeight: 700 }}>Tùy chỉnh</span>
          ) : (
            <>
              <span className="font-bold">{current.name}</span>{' '}
              <span style={{ color: 'var(--text-3)', fontWeight: 500 }}>({current.zh})</span>
            </>
          )}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.18 }}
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
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border p-1.5 shadow-lg max-h-60 overflow-y-auto custom-scrollbar"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border)',
              boxShadow: '0 12px 28px rgba(0,0,0,0.12)',
            }}
          >
            {BOSS_PRESETS.map(boss => {
              const active = !isCustom && boss.id === value;
              return (
                <button
                  key={boss.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onSelect(boss.id);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors text-left"
                  style={{
                    backgroundColor: active ? 'rgba(59,130,246,0.10)' : 'transparent',
                    color: active ? '#1e40af' : 'var(--text-1)',
                    fontWeight: active ? 700 : 500,
                  }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <span className="truncate">
                    {boss.name}{' '}
                    <span style={{ opacity: 0.65, fontWeight: 500 }}>({boss.zh})</span>
                  </span>
                  {active && <Check size={14} style={{ color: '#1e40af', flexShrink: 0 }} />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Tab 2: Tính Sát Thương PVE (from nshm PVE engine) ────────────────────────
const DEFAULT_PVE = {
  level: 89,
  attack: 5476,
  ignoreDefense: 5296,
  criticalStrike: 4200,
  criticalStrikeRatePct: 0,
  criticalStrikeHarmPct: 158,
  leaderRestrained: 1800,
  leaderRestrainedPct: 0,
  skillEnhancement: 0,
  ignoreDefenseObjPct: 0,
  bonusDmgPct: 0,
  attackSpeedPct: 0,
  // Boss mẫu (祈梦月见岭 - 英雄)
  bossDefense: 8815,
  bossResist: 1727,
  bossCritResist: 3085,
};

// ── Reusable Styled Option Dropdown for Extra Attributes ─────────────────────
function OptionSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  tooltip,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  tooltip?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find(o => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div className="text-xs font-semibold mb-1 flex items-center gap-1" style={{ color: 'var(--text-2)' }}>
        <span className="truncate">{label}</span>
        {tooltip && <HelpTooltip text={tooltip} />}
      </div>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        title={current.label}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors"
        style={{
          backgroundColor: 'var(--bg-sunken)',
          borderColor: open ? '#dc2626' : current.value !== options[0].value ? 'rgba(22,163,74,0.45)' : 'var(--border)',
          color: current.value !== options[0].value ? '#15803d' : 'var(--text-1)',
        }}
      >
        <span className="truncate font-semibold">{current.label}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.16 }}
          className="shrink-0 flex"
          style={{ color: 'var(--text-3)' }}
        >
          <ChevronDown size={14} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border p-1.5 shadow-lg max-h-56 overflow-y-auto custom-scrollbar"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border)',
              boxShadow: '0 12px 28px rgba(0,0,0,0.12)',
            }}
          >
            {options.map(opt => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors text-left"
                  style={{
                    backgroundColor: active ? 'rgba(22,163,74,0.10)' : 'transparent',
                    color: active ? '#15803d' : 'var(--text-1)',
                    fontWeight: active ? 700 : 500,
                  }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <span className="whitespace-normal leading-snug">{opt.label}</span>
                  {active && <Check size={14} style={{ color: '#15803d', flexShrink: 0 }} />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface MultiIconOption {
  id: string;
  label: string;
  subLabel: string;
  group?: string;
  imageUrl?: string;
}

function MultiIconSelect({
  label,
  placeholder,
  emptyText,
  items,
  selectedIds,
  onToggle,
  onClear,
  accent = '#15803d',
  accentBg = 'rgba(22,163,74,0.10)',
  accentBorder = 'rgba(22,163,74,0.45)',
  disabled = false,
}: {
  label: string;
  placeholder: string;
  emptyText: string;
  items: MultiIconOption[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onClear?: () => void;
  accent?: string;
  accentBg?: string;
  accentBorder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  const selectedItems = items.filter(it => selectedIds.includes(it.id));

  return (
    <div ref={ref} className="relative">
      <div className="text-xs font-semibold mb-1 truncate" style={{ color: 'var(--text-2)' }}>
        {label}
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(v => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium border transition-colors"
        style={{
          backgroundColor: 'var(--bg-sunken)',
          borderColor: open ? accent : selectedItems.length > 0 ? accentBorder : 'var(--border)',
          color: disabled ? 'var(--text-3)' : selectedItems.length > 0 ? accent : 'var(--text-1)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.65 : 1,
        }}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedItems.length > 0 ? (
            <>
              <span className="flex items-center -space-x-1.5 shrink-0">
                {selectedItems.slice(0, 4).map(it =>
                  it.imageUrl ? (
                    <img
                      key={it.id}
                      src={it.imageUrl}
                      alt={it.label}
                      className="w-5 h-5 rounded-md object-cover border"
                      style={{ borderColor: 'var(--bg-card)', backgroundColor: 'var(--bg-card)' }}
                    />
                  ) : null
                )}
              </span>
              <span className="truncate font-semibold">
                {selectedItems.length === 1
                  ? selectedItems[0].label
                  : `Đã chọn ${selectedItems.length}: ${selectedItems.map(it => it.label).join(', ')}`}
              </span>
            </>
          ) : (
            <span className="truncate" style={{ color: 'var(--text-3)', fontWeight: 500 }}>
              {placeholder}
            </span>
          )}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.16 }}
          className="shrink-0 flex"
          style={{ color: 'var(--text-3)' }}
        >
          <ChevronDown size={14} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-multiselectable="true"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border p-1.5 shadow-lg max-h-72 overflow-y-auto custom-scrollbar"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border)',
              boxShadow: '0 12px 28px rgba(0,0,0,0.14)',
            }}
          >
            {items.length === 0 ? (
              <div className="px-3 py-3 text-xs text-center" style={{ color: 'var(--text-3)' }}>
                {emptyText}
              </div>
            ) : (
              <>
                <div
                  className="flex items-center justify-between px-2.5 py-1.5 mb-1 border-b text-[11px]"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <span className="font-semibold" style={{ color: 'var(--text-3)' }}>
                    Đã chọn {selectedIds.length}/{items.length}
                  </span>
                  {onClear && selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={onClear}
                      className="font-bold cursor-pointer hover:underline"
                      style={{ color: '#dc2626' }}
                    >
                      Bỏ chọn tất cả
                    </button>
                  )}
                </div>
                {items.map((opt, idx) => {
                  const active = selectedIds.includes(opt.id);
                  const showGroupHeader = opt.group && (idx === 0 || items[idx - 1].group !== opt.group);
                  return (
                    <div key={opt.id}>
                      {showGroupHeader && (
                        <div
                          className="px-2.5 pt-2.5 pb-1 text-[10.5px] font-black uppercase tracking-wider"
                          style={{ color: 'var(--text-3)' }}
                        >
                          {opt.group}
                        </div>
                      )}
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => onToggle(opt.id)}
                        className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-sm cursor-pointer transition-colors text-left"
                        style={{
                          backgroundColor: active ? accentBg : 'transparent',
                          color: active ? accent : 'var(--text-1)',
                        }}
                        onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; }}
                        onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {opt.imageUrl && (
                            <img
                              src={opt.imageUrl}
                              alt={opt.label}
                              className="w-7 h-7 rounded-md object-cover shrink-0 border"
                              style={{ borderColor: active ? accentBorder : 'var(--border)', backgroundColor: 'var(--bg-sunken)' }}
                            />
                          )}
                          <span className="min-w-0">
                            <span className="block text-xs font-bold truncate">{opt.label}</span>
                            <span className="block text-[10.5px] truncate" style={{ color: 'var(--text-3)', fontWeight: 500 }}>
                              {opt.subLabel}
                            </span>
                          </span>
                        </span>
                        <span
                          className="w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors"
                          style={{
                            backgroundColor: active ? accent : 'transparent',
                            borderColor: active ? accent : 'var(--border-strong)',
                            color: '#fff',
                          }}
                        >
                          {active && <Check size={11} strokeWidth={3} />}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface InternalSkillPreset {
  id: string;
  label: string;
  group: string;
  effectLabel: string;
  pvpEffectLabel?: string;
  imageUrl: string;
  normal: {
    attackPct?: number;
    critRatePct?: number;
    critDmgPct?: number;
    leaderRestrainedPct?: number;
    schoolRestrainedPct?: number;
    bonusDmgPct?: number;
    pvpBonusDmgPct?: number;
  };
  lingYun: {
    attackPct?: number;
    critRatePct?: number;
    critDmgPct?: number;
    leaderRestrainedPct?: number;
    schoolRestrainedPct?: number;
    bonusDmgPct?: number;
    pvpBonusDmgPct?: number;
  };
}

const INTERNAL_SKILL_PRESETS: InternalSkillPreset[] = [
  // Nội công hiếm
  { id: 'khuynh-chieu-ngan-hoa', label: 'Khuynh Chiếu Ngân Hoa', group: 'Nội công hiếm', effectLabel: '+7.2% / +9.6% Tăng Sát Thương (tối đa 4 tầng)', imageUrl: '/images/noi-cong/hoa/khuynh-chieu-ngan-hoa.png', normal: { bonusDmgPct: 7.2 }, lingYun: { bonusDmgPct: 9.6 } },
  { id: 'chuoc-tinh-quan-nhat', label: 'Chước Tinh Quán Nhật', group: 'Nội công hiếm', effectLabel: '+3% / +4.5% Sát Thương ước tính (DoT & tăng Sát Thương Chu Thiên)', pvpEffectLabel: '+3% / +4% Sát Thương ước tính (DoT & tăng Sát Thương Chu Thiên)', imageUrl: '/images/noi-cong/hoa/chuoc-tinh-quan-nhat.png', normal: { bonusDmgPct: 3 }, lingYun: { bonusDmgPct: 4.5, pvpBonusDmgPct: -0.5 } },
  { id: 'thua-anh-phong-thuoc', label: 'Thừa Ảnh Phong Thước', group: 'Nội công hiếm', effectLabel: '+4% / +5.4% Tăng Sát Thương (+30%/40% Thừa Ảnh)', imageUrl: '/images/noi-cong/hoa/thua-anh-phong-thuoc.png', normal: { bonusDmgPct: 4 }, lingYun: { bonusDmgPct: 5.4 } },
  { id: 'tuyet-dien-kinh-sa', label: 'Tuyệt Điện Kinh Sa', group: 'Nội công hiếm', effectLabel: '+3.5% / +5% Sát Thương ước tính (DoT 105% hệ số/giây)', pvpEffectLabel: '+4.5% / +6% Sát Thương ước tính (DoT 105% hệ số/giây)', imageUrl: '/images/noi-cong/kim/tuyet-dien-kinh-sa.png', normal: { bonusDmgPct: 3.5, pvpBonusDmgPct: 1 }, lingYun: { bonusDmgPct: 5, pvpBonusDmgPct: 1 } },
  { id: 'nhat-nguyet-luong-nghi', label: 'Nhật Nguyệt Lưỡng Nghi', group: 'Nội công hiếm', effectLabel: '+5.6% / +8.1% Tăng Sát Thương (máu >50%)', imageUrl: '/images/noi-cong/hoa/nhat-nguyet-luong-nghi.png', normal: { bonusDmgPct: 5.6 }, lingYun: { bonusDmgPct: 8.1 } },
  { id: 'bat-dong-minh-vuong', label: 'Bất Động Minh Vương', group: 'Nội công hiếm', effectLabel: 'Phòng thủ: Giảm sát thương & hồi máu', imageUrl: '/images/noi-cong/moc/bat-dong-minh-vuong.png', normal: {}, lingYun: {} },

  // Linh Hoạt
  { id: 'ngu-van-dao', label: 'Ngũ Vận Dao', group: 'Nguyên tố linh hoạt', effectLabel: '+2% / +3.5% Tăng Sát Thương (giảm 1 nguyên tố Chu Thiên)', imageUrl: '/images/noi-cong/linh-hoat/ngu-van-dao.png', normal: { bonusDmgPct: 2 }, lingYun: { bonusDmgPct: 3.5 } },

  // Hệ Kim
  { id: 'ham-nguyet-mang', label: 'Hám Nguyệt Mang', group: 'Nội công hệ Kim', effectLabel: '+2% / +2.7% Tăng Sát Thương', imageUrl: '/images/noi-cong/kim/ham-nguyet-mang.png', normal: { bonusDmgPct: 2 }, lingYun: { bonusDmgPct: 2.7 } },
  { id: 'pha-phu', label: 'Phá Phủ', group: 'Nội công hệ Kim', effectLabel: '+6% / +8% Tấn Công', imageUrl: '/images/noi-cong/kim/pha-phu.png', normal: { attackPct: 6 }, lingYun: { attackPct: 8 } },
  { id: 'quan-son-nguyet', label: 'Quán Sơn Nguyệt', group: 'Nội công hệ Kim', effectLabel: 'Khắc Chế Lưu Phái (chỉ PVP)', pvpEffectLabel: '+5.25% / +7% Khắc Chế Lưu Phái (độ phủ 70%)', imageUrl: '/images/noi-cong/kim/quan-son-nguyet.png', normal: { schoolRestrainedPct: 5.25 }, lingYun: { schoolRestrainedPct: 7 } },
  { id: 'kinh-vu', label: 'Kinh Vũ', group: 'Nội công hệ Kim', effectLabel: 'Khắc Chế Lưu Phái (chỉ PVP)', pvpEffectLabel: '+5.1% / +6.8% Khắc Chế Lưu Phái (độ phủ 70%)', imageUrl: '/images/noi-cong/kim/kinh-vu.png', normal: { schoolRestrainedPct: 5.1 }, lingYun: { schoolRestrainedPct: 6.8 } },
  { id: 'kich-suy', label: 'Kích Suy', group: 'Nội công hệ Kim', effectLabel: '+4.5% / +6% Tăng Sát Thương', imageUrl: '/images/noi-cong/kim/kich-suy.png', normal: { bonusDmgPct: 4.5 }, lingYun: { bonusDmgPct: 6 } },
  { id: 'doan-han-mang', label: 'Đoán Hàn Mang', group: 'Nội công hệ Kim', effectLabel: '+10%/+13% Tỷ lệ Hội Tâm, +6.5%/+8% Sát Thương Hội Tâm, -2.5%/-3% Sát Thương', imageUrl: '/images/noi-cong/kim/doan-han-mang.png', normal: { critRatePct: 10, critDmgPct: 6.5, bonusDmgPct: -2.5 }, lingYun: { critRatePct: 13, critDmgPct: 8, bonusDmgPct: -3 } },

  // Hệ Hỏa
  { id: 'nhien-phong-nguyen', label: 'Nhiên Phong Nguyên', group: 'Nội công hệ Hỏa', effectLabel: '+6.5% / +8.8% Tăng Sát Thương (sau 8s chiến đấu)', imageUrl: '/images/noi-cong/hoa/nhien-phong-nguyen.png', normal: { bonusDmgPct: 6.5 }, lingYun: { bonusDmgPct: 8.8 } },
  { id: 'so-cuong-ca', label: 'Sở Cuồng Ca', group: 'Nội công hệ Hỏa', effectLabel: 'Khắc Chế Lưu Phái (chỉ PVP)', pvpEffectLabel: '+5.4% / +7.2% Khắc Chế Lưu Phái', imageUrl: '/images/noi-cong/hoa/so-cuong-ca.png', normal: { schoolRestrainedPct: 5.4 }, lingYun: { schoolRestrainedPct: 7.2 } },
  { id: 'tram-tinh', label: 'Trảm Tinh', group: 'Nội công hệ Hỏa', effectLabel: '+4.5% / +6% Tăng Sát Thương', imageUrl: '/images/noi-cong/hoa/tram-tinh.png', normal: { bonusDmgPct: 4.5 }, lingYun: { bonusDmgPct: 6 } },
  { id: 'chung-dieu', label: 'Chúng Diệu', group: 'Nội công hệ Hỏa', effectLabel: '+1.5% / +2% Tăng Sát Thương', imageUrl: '/images/noi-cong/hoa/chung-dieu.png', normal: { bonusDmgPct: 1.5 }, lingYun: { bonusDmgPct: 2 } },
  { id: 'tan-nguyen', label: 'Tẫn Nguyên', group: 'Nội công hệ Hỏa', effectLabel: '+5.5% / +7.5% Khắc Chế Thủ Lĩnh (đủ 5 tầng Chu Thiên Hỏa)', pvpEffectLabel: 'Chỉ áp dụng PVE (Khắc Chế Thủ Lĩnh)', imageUrl: '/images/noi-cong/hoa/tan-nguyen.png', normal: { leaderRestrainedPct: 5.5 }, lingYun: { leaderRestrainedPct: 7.5 } },
  { id: 'phan-nhan', label: 'Phần Nhận', group: 'Nội công hệ Hỏa', effectLabel: 'Khắc Chế Lưu Phái (chỉ PVP)', pvpEffectLabel: '+5.04% / +6.72% Khắc Chế Lưu Phái (độ phủ 70%)', imageUrl: '/images/noi-cong/hoa/phan-nhan.png', normal: { schoolRestrainedPct: 5.04 }, lingYun: { schoolRestrainedPct: 6.72 } },

  // Hệ Mộc
  { id: 'di-tinh-chuong', label: 'Di Tinh Chướng', group: 'Nội công hệ Mộc', effectLabel: 'Tăng ST lên mục tiêu có khiên (chỉ PVP)', pvpEffectLabel: '+8.4% / +11.2% Tăng Sát Thương lên khiên (độ phủ 70%)', imageUrl: '/images/noi-cong/moc/di-tinh-chuong.png', normal: { pvpBonusDmgPct: 8.4 }, lingYun: { pvpBonusDmgPct: 11.2 } },
  { id: 'tai-phong', label: 'Tài Phong', group: 'Nội công hệ Mộc', effectLabel: '+5% / +6.5% Tăng Sát Thương', imageUrl: '/images/noi-cong/moc/tai-phong.png', normal: { bonusDmgPct: 5 }, lingYun: { bonusDmgPct: 6.5 } },
  { id: 'lang-khung', label: 'Lăng Khung', group: 'Nội công hệ Mộc', effectLabel: '+5% / +6.3% Sát Thương ước tính (Sát Thương phụ 135% mỗi 4 kỹ năng)', pvpEffectLabel: '+2.5% / +3.5% Sát Thương ước tính (Sát Thương phụ 135% mỗi 4 kỹ năng)', imageUrl: '/images/noi-cong/moc/lang-khung.png', normal: { bonusDmgPct: 5, pvpBonusDmgPct: -2.5 }, lingYun: { bonusDmgPct: 6.3, pvpBonusDmgPct: -2.8 } },
  { id: 'thuong-lang-hanh', label: 'Thương Lãng Hành', group: 'Nội công hệ Mộc', effectLabel: '+5.4% / +7.2% Tăng Sát Thương', imageUrl: '/images/noi-cong/moc/thuong-lang-hanh.png', normal: { bonusDmgPct: 5.4 }, lingYun: { bonusDmgPct: 7.2 } },
  { id: 'pha-trong-van', label: 'Phá Trọng Vân', group: 'Nội công hệ Mộc', effectLabel: '+4% / +5.4% Khắc Chế Thủ Lĩnh', pvpEffectLabel: 'Chỉ áp dụng PVE (Khắc Chế Thủ Lĩnh)', imageUrl: '/images/noi-cong/moc/pha-trong-van.png', normal: { leaderRestrainedPct: 4 }, lingYun: { leaderRestrainedPct: 5.4 } },

  // Hệ Thổ
  { id: 'thua-nhac', label: 'Thừa Nhạc', group: 'Nội công hệ Thổ', effectLabel: 'Phòng thủ: Giảm sát thương phải chịu', imageUrl: '/images/noi-cong/tho/thua-nhac.png', normal: {}, lingYun: {} },
  { id: 'chinh-bao', label: 'Chinh Bào', group: 'Nội công hệ Thổ', effectLabel: 'Phòng thủ: Tạo lá chắn 6% Khí Huyết mỗi 10s', imageUrl: '/images/noi-cong/tho/chinh-bao.png', normal: {}, lingYun: {} },
  { id: 'ngu-thien-chuong', label: 'Ngự Thiên Chướng', group: 'Nội công hệ Thổ', effectLabel: 'Phòng thủ: Kháng Hội Tâm & giảm ST đòn lớn', imageUrl: '/images/noi-cong/tho/ngu-thien-chuong.png', normal: {}, lingYun: {} },
  { id: 'co-luy', label: 'Cố Lũy', group: 'Nội công hệ Thổ', effectLabel: 'Phòng thủ: +6% Giảm ST, -2.5% Sát Thương gây ra', imageUrl: '/images/noi-cong/tho/co-luy.png', normal: { bonusDmgPct: -2.5 }, lingYun: { bonusDmgPct: -2.5 } },
  { id: 'phuc-sa-khuyet', label: 'Phúc Sa Khuyết', group: 'Nội công hệ Thổ', effectLabel: 'Hỗ trợ/Phòng thủ: Giảm sát thương đội & bản thân', imageUrl: '/images/noi-cong/tho/phuc-sa-khuyet.png', normal: {}, lingYun: {} },
  { id: 'nap-bach-quan', label: 'Nạp Bách Quán', group: 'Nội công hệ Thổ', effectLabel: 'Phòng thủ: Hồi máu & tăng ST khi bị đánh', imageUrl: '/images/noi-cong/tho/nap-bach-quan.png', normal: {}, lingYun: {} },

  // Hệ Thủy
  { id: 'vong-kinh-xuyen', label: 'Vọng Kinh Xuyên', group: 'Nội công hệ Thủy', effectLabel: '+2% / +2.7% Khắc Chế Thủ Lĩnh', pvpEffectLabel: 'Chỉ áp dụng PVE (Khắc Chế Thủ Lĩnh)', imageUrl: '/images/noi-cong/thuy/vong-kinh-xuyen.png', normal: { leaderRestrainedPct: 2 }, lingYun: { leaderRestrainedPct: 2.7 } },
  { id: 'chau-minh', label: 'Châu Minh', group: 'Nội công hệ Thủy', effectLabel: 'Hỗ trợ: Hào quang trị liệu đồng đội', imageUrl: '/images/noi-cong/thuy/chau-minh.png', normal: {}, lingYun: {} },
  { id: 'kinh-lac', label: 'Kình Lạc', group: 'Nội công hệ Thủy', effectLabel: '+3.6% / +4.8% Tấn Công (bản thân x2)', imageUrl: '/images/noi-cong/thuy/kinh-lac.png', normal: { attackPct: 3.6 }, lingYun: { attackPct: 4.8 } },
  { id: 'tram-lang', label: 'Trầm Lãng', group: 'Nội công hệ Thủy', effectLabel: '+1.2% / +1.6% Tăng Sát Thương (Chu Thiên Thủy)', imageUrl: '/images/noi-cong/thuy/tram-lang.png', normal: { bonusDmgPct: 1.2 }, lingYun: { bonusDmgPct: 1.6 } },
  { id: 'hoan-tich', label: 'Hoán Tịch', group: 'Nội công hệ Thủy', effectLabel: 'Hỗ trợ: Tạo lá chắn cho bản thân & đồng đội', imageUrl: '/images/noi-cong/thuy/hoan-tich.png', normal: {}, lingYun: {} },
];

interface ExtraStats {
  battleTime: number;
  armorSet: '0' | '2' | '4' | '181-2' | '181-4' | '183-2' | '183-4';
  attackSet: '0' | '2' | '181-2' | '183-2';
  youyingCount: number;
  divineWeapon: '0' | '1';
  shuangSheng:
    | '0'
    | '181-cuoi'
    | '181-khoc'
    | '181-honor-cuoi'
    | '181-honor-khoc'
    | '183-cuoi'
    | '183-khoc';
  chaoLu: '0' | '179' | '185';
  wuMingArmor: '0' | '1';
  goldChuThien: '0' | '1' | '2' | '3';
  fireChuThien: '0' | '1' | '2' | '3';
  soilChuThien: '0' | '1' | '2' | '3';
  selectedInternalSkills: string[];
  selectedLingYunSkills: string[];
}

const DEFAULT_EXTRA: ExtraStats = {
  battleTime: 240,
  armorSet: '0',
  attackSet: '0',
  youyingCount: 0,
  divineWeapon: '0',
  shuangSheng: '0',
  chaoLu: '0',
  wuMingArmor: '0',
  goldChuThien: '0',
  fireChuThien: '0',
  soilChuThien: '0',
  selectedInternalSkills: [],
  selectedLingYunSkills: [],
};

const DEFAULT_EXTRA_PVP: ExtraStats = {
  ...DEFAULT_EXTRA,
  battleTime: 60,
};

interface BuffSourceItem {
  label: string;
  value: number;
}

function buildPctBreakdownLines(
  statLabel: string,
  totalPct: number,
  items: BuffSourceItem[],
  baseVal?: number
): string[] {
  const valid = items.filter(it => Math.abs(it.value) > 0.0001);
  if (valid.length === 0) return [];
  const header =
    baseVal !== undefined && baseVal > 0
      ? `Tổng ${formatSignedPct(totalPct)} ${statLabel} (~${totalPct >= 0 ? '+' : ''}${fmtNum((baseVal * totalPct) / 100, 0)} điểm)`
      : `Tổng ${formatSignedPct(totalPct)} ${statLabel}`;
  const rows = valid.map(it => {
    const pts =
      baseVal !== undefined && baseVal > 0
        ? ` (~${it.value >= 0 ? '+' : ''}${fmtNum((baseVal * it.value) / 100, 0)} điểm)`
        : '';
    return `• ${it.label}: ${formatSignedPct(it.value)}${pts}`;
  });
  return [header, ...rows];
}

function calcExtraBuffs(extra: ExtraStats, schoolId: string, mode: 'pve' | 'pvp' = 'pve') {
  let attackPct = 0;
  let attackFlat = 0;
  let ignoreDefFlat = 0;
  let critPct = 0;
  let critFlat = 0;
  let critRatePct = 0;
  let critDmgPct = 0;
  let leaderRestrainedPct = 0;
  let schoolRestrainedPct = 0;
  let bonusDmgPct = 0;

  const sources = {
    attackPct: [] as BuffSourceItem[],
    critPct: [] as BuffSourceItem[],
    critRatePct: [] as BuffSourceItem[],
    critDmgPct: [] as BuffSourceItem[],
    leaderRestrainedPct: [] as BuffSourceItem[],
    schoolRestrainedPct: [] as BuffSourceItem[],
    bonusDmgPct: [] as BuffSourceItem[],
  };

  const isArmor2 = extra.armorSet === '2' || extra.armorSet === '181-2' || extra.armorSet === '183-2';
  const isArmor4 = extra.armorSet === '4' || extra.armorSet === '181-4' || extra.armorSet === '183-4';

  if (isArmor2 || isArmor4) {
    attackPct += 2.5;
    sources.attackPct.push({ label: 'Bách luyện giáp', value: 2.5 });
  }
  if (mode === 'pvp') {
    if (extra.armorSet === '181-2') {
      bonusDmgPct += 10.0;
      sources.bonusDmgPct.push({ label: 'Bách luyện giáp Lv.181 (2 mảnh)', value: 10.0 });
    } else if (extra.armorSet === '181-4') {
      bonusDmgPct += 20.0;
      sources.bonusDmgPct.push({ label: 'Bách luyện giáp Lv.181 (4 mảnh)', value: 20.0 });
    } else if (extra.armorSet === '183-2') {
      bonusDmgPct += 10.2;
      sources.bonusDmgPct.push({ label: 'Bách luyện giáp Lv.183 (2 mảnh)', value: 10.2 });
    } else if (extra.armorSet === '183-4') {
      bonusDmgPct += 20.4;
      sources.bonusDmgPct.push({ label: 'Bách luyện giáp Lv.183 (4 mảnh)', value: 20.4 });
    }
  }
  if (isArmor4) {
    const bt = Math.max(1, extra.battleTime);
    const getCov = (dur: number, cd: number) => {
      let active = 0;
      let t = 0;
      while (t < bt) {
        active += Math.min(t + dur, bt) - t;
        t += cd;
      }
      return active / bt;
    };

    switch (schoolId) {
      case 'long-ngam': {
        const v = 6 * getCov(5, 12);
        bonusDmgPct += v;
        sources.bonusDmgPct.push({ label: 'Bộ giáp 4 mảnh (Long Ngâm)', value: v });
        break;
      }
      case 'than-tuong':
        attackPct += 6;
        critPct += 6;
        sources.attackPct.push({ label: 'Bộ giáp 4 mảnh (Thần Tương)', value: 6 });
        sources.critPct.push({ label: 'Bộ giáp 4 mảnh (Thần Tương)', value: 6 });
        break;
      case 'huyen-co':
        bonusDmgPct += 4;
        critRatePct += 5;
        sources.bonusDmgPct.push({ label: 'Bộ giáp 4 mảnh (Huyền Cơ)', value: 4 });
        sources.critRatePct.push({ label: 'Bộ giáp 4 mảnh (Huyền Cơ)', value: 5 });
        break;
      case 'to-van':
        attackPct += 10;
        sources.attackPct.push({ label: 'Bộ giáp 4 mảnh (Tố Vấn)', value: 10 });
        break;
      case 'trieu-quang':
        bonusDmgPct += 6;
        sources.bonusDmgPct.push({ label: 'Bộ giáp 4 mảnh (Triều Quang)', value: 6 });
        break;
      case 'thuong-lan':
        bonusDmgPct += 4;
        sources.bonusDmgPct.push({ label: 'Bộ giáp 4 mảnh (Thương Lan)', value: 4 });
        break;
    }
  }
  if (extra.attackSet === '2') {
    attackPct += 2.5;
    sources.attackPct.push({ label: 'Bách luyện trang sức', value: 2.5 });
  } else if (mode === 'pvp' && extra.attackSet === '181-2') {
    attackPct += 2.5;
    bonusDmgPct += 10.0;
    sources.attackPct.push({ label: 'Bách luyện trang sức Lv.181', value: 2.5 });
    sources.bonusDmgPct.push({ label: 'Bách luyện trang sức Lv.181', value: 10.0 });
  } else if (mode === 'pvp' && extra.attackSet === '183-2') {
    attackPct += 2.5;
    bonusDmgPct += 10.2;
    sources.attackPct.push({ label: 'Bách luyện trang sức Lv.183', value: 2.5 });
    sources.bonusDmgPct.push({ label: 'Bách luyện trang sức Lv.183', value: 10.2 });
  }
  if (mode === 'pve' && extra.youyingCount > 0) bonusDmgPct += extra.youyingCount * 3.5;

  // Thần binh / Vũ khí cam (Thừa Linh Chi Khiếu: +289 Tấn Công theo chengWuAttack trong nshm)
  if (mode === 'pvp' && extra.divineWeapon === '1') {
    attackFlat += 289;
  }

  if (mode === 'pve') {
    if (extra.shuangSheng === '181-cuoi') {
      ignoreDefFlat += 180;
    } else if (extra.shuangSheng === '181-khoc') {
      critFlat += 100;
      attackFlat -= 20;
    } else if (extra.shuangSheng === '181-honor-cuoi') {
      ignoreDefFlat += 360;
    } else if (extra.shuangSheng === '181-honor-khoc') {
      critFlat += 200;
      attackFlat -= 40;
    } else if (extra.shuangSheng === '183-cuoi') {
      ignoreDefFlat += 190;
    } else if (extra.shuangSheng === '183-khoc') {
      critFlat += 120;
      attackFlat -= 20;
    }
    if (extra.chaoLu === '179') {
      ignoreDefFlat += 50;
      critFlat += 120;
    } else if (extra.chaoLu === '185') {
      ignoreDefFlat += 65;
      critFlat += 130;
    }
    if (extra.wuMingArmor === '1') {
      leaderRestrainedPct += 4;
    }
  }

  // Chu Thiên Kim: +6% / +12% / +20% Sát Thương Hội Tâm trong 8s / hồi 20s
  const bt = Math.max(1, extra.battleTime);
  if (extra.goldChuThien !== '0') {
    const duration = 8;
    const cd = 20;
    let active = 0;
    let t = 0;
    while (t < bt) {
      active += Math.min(t + duration, bt) - t;
      t += cd;
    }
    const cov = active / bt;
    const rawVal = extra.goldChuThien === '1' ? 6 : extra.goldChuThien === '2' ? 12 : 20;
    const v = rawVal * cov;
    critDmgPct += v;
    sources.critDmgPct.push({ label: `Chu Thiên Kim cấp ${extra.goldChuThien}`, value: v });
  }

  // Chu Thiên Hỏa: cộng dồn tối đa 5 tầng, mỗi tầng 5s (+0.4% / +0.8% / +1.6% mỗi tầng)
  if (extra.fireChuThien !== '0') {
    const perStack = extra.fireChuThien === '1' ? 0.4 : extra.fireChuThien === '2' ? 0.8 : 1.6;
    let total = 0;
    let stack = 1;
    let elapsed = 0;
    while (elapsed < bt) {
      const seg = Math.min(5, bt - elapsed);
      total += stack * perStack * seg;
      elapsed += seg;
      if (stack < 5 && elapsed < bt) stack++;
    }
    const v = total / bt;
    bonusDmgPct += v;
    sources.bonusDmgPct.push({ label: `Chu Thiên Hỏa cấp ${extra.fireChuThien}`, value: v });
  }

  // Chu Thiên Thổ (chỉ hiển thị & cộng bên PVP): Giảm Sát Thương (+1.5%/+3%/+5%) & Khí Huyết tối đa (+1.5%/+3%/+6%)
  const soilDmgReducePct =
    mode === 'pvp'
      ? extra.soilChuThien === '1'
        ? 1.5
        : extra.soilChuThien === '2'
          ? 3
          : extra.soilChuThien === '3'
            ? 5
            : 0
      : 0;
  const soilHealthPct =
    mode === 'pvp'
      ? extra.soilChuThien === '1'
        ? 1.5
        : extra.soilChuThien === '2'
          ? 3
          : extra.soilChuThien === '3'
            ? 6
            : 0
      : 0;

  // Nội Công & Linh Vận
  const lingYunSet = new Set(extra.selectedLingYunSkills);
  for (const id of extra.selectedInternalSkills) {
    const preset = INTERNAL_SKILL_PRESETS.find(s => s.id === id);
    if (!preset) continue;
    const isLY = lingYunSet.has(id);
    const stats = isLY ? preset.lingYun : preset.normal;
    const tag = isLY ? `${preset.label} (Linh Vận)` : preset.label;
    if (stats.attackPct) {
      attackPct += stats.attackPct;
      sources.attackPct.push({ label: tag, value: stats.attackPct });
    }
    if (stats.critRatePct) {
      critRatePct += stats.critRatePct;
      sources.critRatePct.push({ label: tag, value: stats.critRatePct });
    }
    if (stats.critDmgPct) {
      critDmgPct += stats.critDmgPct;
      sources.critDmgPct.push({ label: tag, value: stats.critDmgPct });
    }
    if (mode === 'pve' && stats.leaderRestrainedPct) {
      leaderRestrainedPct += stats.leaderRestrainedPct;
      sources.leaderRestrainedPct.push({ label: tag, value: stats.leaderRestrainedPct });
    }
    if (mode === 'pvp' && stats.schoolRestrainedPct) {
      schoolRestrainedPct += stats.schoolRestrainedPct;
      sources.schoolRestrainedPct.push({ label: tag, value: stats.schoolRestrainedPct });
    }
    const bVal = (stats.bonusDmgPct ?? 0) + (mode === 'pvp' ? stats.pvpBonusDmgPct ?? 0 : 0);
    if (bVal) {
      bonusDmgPct += bVal;
      sources.bonusDmgPct.push({ label: tag, value: bVal });
    }
  }

  return {
    attackPct, attackFlat, ignoreDefFlat,
    critPct, critFlat, critRatePct, critDmgPct,
    leaderRestrainedPct, schoolRestrainedPct, bonusDmgPct,
    soilDmgReducePct, soilHealthPct,
    sources,
  };
}

function ExtraAttributesPanel({
  mode,
  extra,
  setExtra,
  showExtra,
  setShowExtra,
  selectedSchoolId,
}: {
  mode: 'pve' | 'pvp';
  extra: ExtraStats;
  setExtra: React.Dispatch<React.SetStateAction<ExtraStats>>;
  showExtra: boolean;
  setShowExtra: React.Dispatch<React.SetStateAction<boolean>>;
  selectedSchoolId: string;
}) {
  const schoolBuff = SCHOOL_PRESETS.find(s => s.id === selectedSchoolId) ?? SCHOOL_PRESETS[0];
  const setEx = <K extends keyof ExtraStats>(k: K, v: ExtraStats[K]) =>
    setExtra(prev => ({ ...prev, [k]: v }));

  const shuangShengOptions: Array<{ value: ExtraStats['shuangSheng']; label: string }> = [
    { value: '0', label: 'Không' },
    { value: '181-cuoi', label: 'Lv.181 – Quẻ Cười (+180 Phá Phòng)' },
    { value: '181-khoc', label: 'Lv.181 – Quẻ Khóc (+100 Hội Tâm, -20 Tấn Công)' },
    { value: '181-honor-cuoi', label: 'Lv.181 Vinh Dự – Quẻ Cười (+360 Phá Phòng)' },
    { value: '181-honor-khoc', label: 'Lv.181 Vinh Dự – Quẻ Khóc (+200 Hội Tâm, -40 Tấn Công)' },
    { value: '183-cuoi', label: 'Lv.183 Huyết Nguyệt – Quẻ Cười (+190 Phá Phòng)' },
    { value: '183-khoc', label: 'Lv.183 Huyết Nguyệt – Quẻ Khóc (+120 Hội Tâm, -20 Tấn Công)' },
  ];

  return (
    <div
      className="rounded-2xl border shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
    >
      <button
        type="button"
        onClick={() => setShowExtra(v => !v)}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-2 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Shield size={15} style={{ color: '#15803d' }} />
          <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
            Thuộc tính bổ sung ({mode === 'pve' ? 'PVE' : 'PVP'} · Trang bị &amp; Chu Thiên)
          </span>
        </div>
        <motion.span
          animate={{ rotate: showExtra ? 180 : 0 }}
          transition={{ duration: 0.18 }}
          className="flex"
          style={{ color: 'var(--text-3)' }}
        >
          <ChevronDown size={16} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {showExtra && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: showExtra ? 'visible' : 'hidden' }}
          >
            <div className="px-5 pb-5 pt-2 border-t space-y-5" style={{ borderColor: 'var(--border)' }}>
              {/* 1. Thông thường */}
              <div className="flex flex-col md:flex-row md:items-start gap-3">
                <div className="md:w-28 shrink-0 text-xs font-extrabold md:pt-7" style={{ color: 'var(--text-2)' }}>
                  Thông thường
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <NumField
                    label="Thời gian đánh (giây)"
                    value={extra.battleTime}
                    onChange={v => setEx('battleTime', Math.max(1, v))}
                  />
                </div>
              </div>

              {/* 2. Trang bị */}
              <div className="flex flex-col md:flex-row md:items-start gap-3">
                <div className="md:w-28 shrink-0 text-xs font-extrabold md:pt-7" style={{ color: 'var(--text-2)' }}>
                  Trang bị
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <OptionSelect
                    label="Bách luyện giáp"
                    value={extra.armorSet}
                    onChange={v => setEx('armorSet', v)}
                    tooltip={
                      mode === 'pvp'
                        ? 'Theo ảnh cửa hàng Dương Uy trong game: Lv.181 Bách Luyện · Tĩnh Uyên (2 mảnh: +10.0% Sát Thương, +2.5% Tấn Công · 4 mảnh: +20.0% Sát Thương, +2.5% Tấn Công). Lv.183 Bách Luyện · Chiêu Nhạc (2 mảnh: +10.2% Sát Thương, +2.5% Tấn Công · 4 mảnh: +20.4% Sát Thương, +2.5% Tấn Công). Tự cộng thêm hiệu ứng 4 mảnh riêng của môn phái (nếu có).'
                        : (() => {
                            switch (selectedSchoolId) {
                              case 'long-ngam':
                                return '2 mảnh: +2.5% Tấn Công. 4 mảnh: +2.5% Tấn Công, +6% Tăng Sát Thương (độ phủ 5s/12s).';
                              case 'than-tuong':
                                return '2 mảnh: +2.5% Tấn Công. 4 mảnh: +8.5% Tấn Công, +6% Hội Tâm.';
                              case 'huyen-co':
                                return '2 mảnh: +2.5% Tấn Công. 4 mảnh: +2.5% Tấn Công, +4% Tăng Sát Thương, +5% Tỷ lệ Hội Tâm.';
                              case 'to-van':
                                return '2 mảnh: +2.5% Tấn Công. 4 mảnh: +12.5% Tấn Công.';
                              case 'trieu-quang':
                                return '2 mảnh: +2.5% Tấn Công. 4 mảnh: +2.5% Tấn Công, +6% Tăng Sát Thương.';
                              case 'thuong-lan':
                                return '2 mảnh: +2.5% Tấn Công. 4 mảnh: +2.5% Tấn Công, +4% Tăng Sát Thương.';
                              default:
                                return selectedSchoolId !== 'none'
                                  ? `2 mảnh: +2.5% Tấn Công. 4 mảnh: +2.5% Tấn Công (${schoolBuff.label} không có buff riêng).`
                                  : '2 mảnh: +2.5% Tấn Công. Chọn Môn phái ở trên để xem hiệu ứng 4 mảnh riêng.';
                            }
                          })()
                    }
                    options={
                      mode === 'pvp'
                        ? [
                            { value: '0', label: 'Không' },
                            { value: '181-2', label: 'Lv.181 Tĩnh Uyên – 2 mảnh (+10.0% Sát Thương, +2.5% Tấn Công)' },
                            { value: '181-4', label: 'Lv.181 Tĩnh Uyên – 4 mảnh (+20.0% Sát Thương, +2.5% Tấn Công)' },
                            { value: '183-2', label: 'Lv.183 Chiêu Nhạc – 2 mảnh (+10.2% Sát Thương, +2.5% Tấn Công)' },
                            { value: '183-4', label: 'Lv.183 Chiêu Nhạc – 4 mảnh (+20.4% Sát Thương, +2.5% Tấn Công)' },
                          ]
                        : [
                            { value: '0', label: 'Không' },
                            { value: '2', label: '2 mảnh (+2.5% Tấn Công)' },
                            {
                              value: '4',
                              label: (() => {
                                switch (selectedSchoolId) {
                                  case 'long-ngam':
                                    return '4 mảnh (+2.5% Tấn Công, +6% Tăng Sát Thương theo độ phủ 5s/12s)';
                                  case 'than-tuong':
                                    return '4 mảnh (+8.5% Tấn Công, +6% Hội Tâm)';
                                  case 'huyen-co':
                                    return '4 mảnh (+2.5% Tấn Công, +4% Tăng Sát Thương, +5% Tỷ lệ Hội Tâm)';
                                  case 'to-van':
                                    return '4 mảnh (+12.5% Tấn Công)';
                                  case 'trieu-quang':
                                    return '4 mảnh (+2.5% Tấn Công, +6% Tăng Sát Thương)';
                                  case 'thuong-lan':
                                    return '4 mảnh (+2.5% Tấn Công, +4% Tăng Sát Thương)';
                                  default:
                                    return selectedSchoolId !== 'none'
                                      ? `4 mảnh (+2.5% Tấn Công · ${schoolBuff.label} không có buff riêng)`
                                      : '4 mảnh (+2.5% Tấn Công)';
                                }
                              })(),
                            },
                          ]
                    }
                  />
                  <OptionSelect
                    label="Bách luyện trang sức"
                    value={extra.attackSet}
                    onChange={v => setEx('attackSet', v)}
                    tooltip={
                      mode === 'pvp'
                        ? 'Theo ảnh cửa hàng Dương Uy trong game: Lv.181 Bách Luyện · Thính Lan (2 mảnh: +10.0% Sát Thương, +2.5% Tấn Công). Lv.183 Bách Luyện · Ngưng Huy (2 mảnh: +10.2% Sát Thương, +2.5% Tấn Công).'
                        : undefined
                    }
                    options={
                      mode === 'pvp'
                        ? [
                            { value: '0', label: 'Không' },
                            { value: '181-2', label: 'Lv.181 Thính Lan – 2 mảnh (+10.0% Sát Thương, +2.5% Tấn Công)' },
                            { value: '183-2', label: 'Lv.183 Ngưng Huy – 2 mảnh (+10.2% Sát Thương, +2.5% Tấn Công)' },
                          ]
                        : [
                            { value: '0', label: 'Không' },
                            { value: '2', label: '2 mảnh (+2.5% Tấn Công)' },
                          ]
                    }
                  />
                </div>
              </div>

              {/* 3. Nội công */}
              <div className="flex flex-col md:flex-row md:items-start gap-3">
                <div className="md:w-28 shrink-0 text-xs font-extrabold md:pt-7" style={{ color: 'var(--text-2)' }}>
                  Nội công
                </div>
                <div className="flex-1 space-y-3">
                  <div className={`grid grid-cols-1 ${mode === 'pvp' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                    <OptionSelect
                      label="Chu Thiên Kim (Sát Thương Hội Tâm)"
                      value={extra.goldChuThien}
                      onChange={v => setEx('goldChuThien', v)}
                      options={[
                        { value: '0', label: 'Không' },
                        { value: '1', label: 'Cấp 1 (+6% · 8s/20s)' },
                        { value: '2', label: 'Cấp 2 (+12% · 8s/20s)' },
                        { value: '3', label: 'Cấp 3 (+20% · 8s/20s)' },
                      ]}
                    />
                    <OptionSelect
                      label="Chu Thiên Hỏa (Tăng Sát Thương)"
                      value={extra.fireChuThien}
                      onChange={v => setEx('fireChuThien', v)}
                      options={[
                        { value: '0', label: 'Không' },
                        { value: '1', label: 'Cấp 1 (+0.4%/tầng · tối đa 5 tầng)' },
                        { value: '2', label: 'Cấp 2 (+0.8%/tầng · tối đa 5 tầng)' },
                        { value: '3', label: 'Cấp 3 (+1.6%/tầng · tối đa 5 tầng)' },
                      ]}
                    />
                    {mode === 'pvp' && (
                      <OptionSelect
                        label="Chu Thiên Thổ (Phòng Thủ)"
                        value={extra.soilChuThien}
                        onChange={v => setEx('soilChuThien', v)}
                        tooltip="Chu Thiên Thổ tăng khả năng chống chịu của bản thân: Cấp 1 (+1.5% Giảm Sát Thương, +1.5% Khí Huyết), Cấp 2 (+3% Giảm Sát Thương, +3% Khí Huyết), Cấp 3 (+5% Giảm Sát Thương, +6% Khí Huyết)."
                        options={[
                          { value: '0', label: 'Không' },
                          { value: '1', label: 'Cấp 1 (+1.5% Giảm ST, +1.5% Khí Huyết)' },
                          { value: '2', label: 'Cấp 2 (+3% Giảm ST, +3% Khí Huyết)' },
                          { value: '3', label: 'Cấp 3 (+5% Giảm ST, +6% Khí Huyết)' },
                        ]}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <MultiIconSelect
                      label="Danh sách Nội Công"
                      placeholder="Chọn Nội Công..."
                      emptyText="Không có Nội Công khả dụng."
                      items={INTERNAL_SKILL_PRESETS.map(sk => ({
                        id: sk.id,
                        label: sk.label,
                        group: sk.group,
                        subLabel: mode === 'pvp' && sk.pvpEffectLabel ? sk.pvpEffectLabel : sk.effectLabel,
                        imageUrl: sk.imageUrl,
                      }))}
                      selectedIds={extra.selectedInternalSkills}
                      onToggle={id => {
                        setExtra(prev => {
                          const has = prev.selectedInternalSkills.includes(id);
                          return {
                            ...prev,
                            selectedInternalSkills: has
                              ? prev.selectedInternalSkills.filter(x => x !== id)
                              : [...prev.selectedInternalSkills, id],
                            selectedLingYunSkills: has
                              ? prev.selectedLingYunSkills.filter(x => x !== id)
                              : prev.selectedLingYunSkills,
                          };
                        });
                      }}
                      onClear={() =>
                        setExtra(prev => ({
                          ...prev,
                          selectedInternalSkills: [],
                          selectedLingYunSkills: [],
                        }))
                      }
                    />

                    <MultiIconSelect
                      label="Linh Vận"
                      placeholder={
                        extra.selectedInternalSkills.length === 0
                          ? 'Hãy chọn Nội Công trước'
                          : 'Chọn Nội Công kích hoạt Linh Vận...'
                      }
                      emptyText="Hãy chọn ít nhất 1 Nội Công ở danh sách bên trái."
                      disabled={extra.selectedInternalSkills.length === 0}
                      accent="#dc2626"
                      accentBg="rgba(220,38,38,0.10)"
                      accentBorder="rgba(220,38,38,0.45)"
                      items={INTERNAL_SKILL_PRESETS.filter(sk =>
                        extra.selectedInternalSkills.includes(sk.id)
                      ).map(sk => ({
                        id: sk.id,
                        label: sk.label,
                        group: sk.group,
                        subLabel: `Linh Vận: ${mode === 'pvp' && sk.pvpEffectLabel ? sk.pvpEffectLabel : sk.effectLabel}`,
                        imageUrl: sk.imageUrl,
                      }))}
                      selectedIds={extra.selectedLingYunSkills}
                      onToggle={id => {
                        setExtra(prev => {
                          const has = prev.selectedLingYunSkills.includes(id);
                          return {
                            ...prev,
                            selectedLingYunSkills: has
                              ? prev.selectedLingYunSkills.filter(x => x !== id)
                              : [...prev.selectedLingYunSkills, id],
                          };
                        });
                      }}
                      onClear={() =>
                        setExtra(prev => ({
                          ...prev,
                          selectedLingYunSkills: [],
                        }))
                      }
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 min-h-[34px] pt-0.5">
                    {extra.selectedInternalSkills.length === 0 ? (
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-lg border border-dashed text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-3)',
                        }}
                      >
                        Chưa chọn nội công nào
                      </span>
                    ) : (
                      INTERNAL_SKILL_PRESETS.filter(sk =>
                        extra.selectedInternalSkills.includes(sk.id)
                      ).map(sk => {
                        const isLY = extra.selectedLingYunSkills.includes(sk.id);
                        return (
                          <span
                            key={sk.id}
                            className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-lg border text-[11px] font-bold"
                            style={{
                              backgroundColor: isLY ? 'rgba(220,38,38,0.10)' : 'rgba(22,163,74,0.08)',
                              borderColor: isLY ? 'rgba(220,38,38,0.40)' : 'rgba(22,163,74,0.35)',
                              color: isLY ? '#dc2626' : '#15803d',
                            }}
                          >
                            <img
                              src={sk.imageUrl}
                              alt={sk.label}
                              className="w-4 h-4 rounded object-cover"
                            />
                            <span>{sk.label}</span>
                            {isLY && (
                              <span
                                className="text-[9.5px] font-extrabold px-1 py-0.5 rounded leading-none"
                                style={{ backgroundColor: 'rgba(220,38,38,0.16)', color: '#dc2626' }}
                              >
                                Linh Vận
                              </span>
                            )}
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface MarginalGainItem {
  key: 'atk' | 'pp' | 'crit' | 'restrain' | 'restrainPct';
  label: string;
  delta: number;
  gainPct: number;
  color: string;
  isPct?: boolean;
  note?: string;
}

interface CompareDeltas {
  atk: number;
  pp: number;
  crit: number;
  restrain: number;
  restrainPct: number;
}

const DEFAULT_COMPARE_DELTAS: CompareDeltas = {
  atk: 100,
  pp: 100,
  crit: 100,
  restrain: 100,
  restrainPct: 1.2,
};

function MarginalCompareBox({
  deltas,
  onDeltaChange,
  onReset,
  items,
  targetName,
  realDef,
  defCoeffLabel,
}: {
  deltas: CompareDeltas;
  onDeltaChange: (key: keyof CompareDeltas, val: number) => void;
  onReset: () => void;
  items: MarginalGainItem[];
  targetName: string;
  realDef: number;
  defCoeffLabel: string;
}) {
  const bestGain = Math.max(...items.map(it => it.gainPct));
  const isCustom =
    deltas.atk !== DEFAULT_COMPARE_DELTAS.atk ||
    deltas.pp !== DEFAULT_COMPARE_DELTAS.pp ||
    deltas.crit !== DEFAULT_COMPARE_DELTAS.crit ||
    deltas.restrain !== DEFAULT_COMPARE_DELTAS.restrain ||
    deltas.restrainPct !== DEFAULT_COMPARE_DELTAS.restrainPct;

  return (
    <div
      className="rounded-2xl border p-5 2xl:p-6 space-y-3.5 2xl:space-y-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Swords size={15} style={{ color: '#dc2626' }} />
          <span className="text-xs 2xl:text-[13px] font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
            So sánh thực tế: Nhập số điểm cộng thêm cho từng chỉ số
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isCustom && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] 2xl:text-xs font-semibold cursor-pointer border"
              style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
            >
              <RotateCcw size={11} /> Đặt lại mặc định
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5 2xl:gap-3.5">
        {items.map(it => {
          const isBest = bestGain > 0 && Math.abs(it.gainPct - bestGain) < 0.0001;
          return (
            <div
              key={it.key}
              className="rounded-xl px-3.5 py-3 2xl:px-4 2xl:py-3.5 border relative transition-colors flex flex-col justify-between gap-2"
              style={{
                backgroundColor: isBest ? 'rgba(22,163,74,0.08)' : 'var(--bg-sunken)',
                borderColor: isBest ? 'rgba(22,163,74,0.45)' : 'var(--border)',
              }}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs 2xl:text-[13px] font-bold truncate" style={{ color: 'var(--text-2)' }}>
                  {it.label}
                </span>
                {isBest && (
                  <span
                    className="shrink-0 text-[10px] 2xl:text-[11px] font-extrabold px-1.5 py-0.5 rounded-md leading-none"
                    style={{ backgroundColor: 'rgba(22,163,74,0.16)', color: '#15803d' }}
                  >
                    Tối ưu nhất
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 2xl:py-1 rounded-lg border shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: isBest ? 'rgba(22,163,74,0.40)' : 'var(--border)',
                  }}
                >
                  <span className="text-xs 2xl:text-[13px] font-extrabold" style={{ color: it.color }}>+</span>
                  <SmartNumberInput
                    step={it.isPct ? 0.1 : 1}
                    value={it.delta}
                    onChange={v => onDeltaChange(it.key, Math.max(0, v))}
                    className="w-12 2xl:w-14 bg-transparent text-xs 2xl:text-[13px] font-extrabold text-center outline-none"
                    style={{
                      color: it.color,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  />
                  {it.isPct && (
                    <span className="text-[11px] font-extrabold pr-0.5" style={{ color: it.color }}>%</span>
                  )}
                </div>

                <span className="text-xs font-semibold" style={{ color: 'var(--text-3)' }}>→</span>

                <span
                  className="text-lg 2xl:text-xl font-extrabold leading-none"
                  style={{
                    color: it.gainPct <= 0 ? 'var(--text-3)' : it.color,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {it.gainPct > 0 ? `+${it.gainPct.toFixed(2)}%` : '+0.00%'}
                </span>
              </div>

              <div className="text-[11px] 2xl:text-xs leading-none truncate" style={{ color: 'var(--text-3)' }}>
                {it.note ?? 'sát thương thực tế'}
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="rounded-xl px-4 py-3 2xl:py-3.5 border text-xs 2xl:text-[13px] leading-relaxed space-y-2"
        style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <div className="space-y-0.5">
          <div>
            <strong style={{ color: '#dc2626' }}>• Tấn Công (giảm dần theo %):</strong>{' '}
            <code>% tăng = (+Δ × (1 + % Tấn Công)) ÷ (Hệ số cấp + Tấn Công thực + Khắc Chế + Tăng Cường Kỹ Năng − Kháng)</code>
          </div>
          <div className="pl-3 text-[11.5px]" style={{ color: 'var(--text-3)' }}>
            Tử số không đổi (<code>+{fmtNum(deltas.atk, 0)}</code> nhân hệ số <code>% Tấn Công</code>), nhưng mẫu số tăng lên khi chỉ số càng cao nên tỷ lệ <code>% tăng thêm</code> giảm dần.
          </div>
        </div>
        <div className="space-y-0.5">
          <div>
            <strong style={{ color: '#1e40af' }}>• Phá Phòng (tăng dần đến trần):</strong>{' '}
            <code>Xuyên thủ = 1 − [Phòng Ngự còn lại ÷ (Phòng Ngự còn lại + {defCoeffLabel})]</code>
          </div>
          <div className="pl-3 text-[11.5px]" style={{ color: 'var(--text-3)' }}>
            Trong đó <strong>Phòng Ngự còn lại</strong> = <code>Phòng Ngự thực − Phá Phòng</code> (nếu ra số âm thì tính là <code>0</code>); phần giảm sát thương trong ngoặc vuông tối đa là <code>80%</code> (<code>0.8</code>). Khi <code>Phá Phòng ≥ {fmtNum(realDef, 0)}</code> thì Phòng Ngự còn lại bằng <code>0</code> (đạt trần xuyên thủ <code>100%</code>), cộng thêm cho <code>+0.00%</code>.
          </div>
        </div>
        <div
          className="pt-2 border-t text-[11.5px] flex flex-wrap gap-x-4 gap-y-1"
          style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}
        >
          <span><strong>Δ (delta):</strong> số điểm bạn nhập cộng thêm (hiện là <code>+{fmtNum(deltas.atk, 0)}</code> cho Tấn Công).</span>
          <span><strong>Phòng Ngự thực:</strong> <code>Phòng Ngự {targetName} × (1 − % Bỏ Qua Phòng Ngự)</code>.</span>
        </div>
      </div>
    </div>
  );
}

function SelectedInternalSummary({
  selectedIds,
  lingYunIds,
}: {
  selectedIds: string[];
  lingYunIds: string[];
}) {
  if (selectedIds.length === 0) return null;
  const skills = INTERNAL_SKILL_PRESETS.filter(sk => selectedIds.includes(sk.id));
  const lySet = new Set(lingYunIds);
  const lyCount = skills.filter(sk => lySet.has(sk.id)).length;

  return (
    <div
      className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-2"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {skills.map(sk => {
          const isLY = lySet.has(sk.id);
          return (
            <span
              key={sk.id}
              title={isLY ? `${sk.label} (Linh Vận)` : sk.label}
              className="relative inline-flex rounded-lg p-0.5 border"
              style={{
                backgroundColor: isLY ? 'rgba(220,38,38,0.10)' : 'var(--bg-card)',
                borderColor: isLY ? 'rgba(220,38,38,0.50)' : 'var(--border)',
              }}
            >
              <img
                src={sk.imageUrl}
                alt={sk.label}
                className="w-6 h-6 rounded-md object-cover"
              />
              {isLY && (
                <span
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border"
                  style={{ backgroundColor: '#dc2626', borderColor: 'var(--bg-card)' }}
                />
              )}
            </span>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5 text-[11px] font-bold shrink-0">
        <span style={{ color: 'var(--text-3)' }}>
          {skills.length} nội công
        </span>
        <span
          className="px-1.5 py-0.5 rounded-md leading-none"
          style={{
            backgroundColor: lyCount > 0 ? 'rgba(220,38,38,0.12)' : 'var(--bg-card)',
            color: lyCount > 0 ? '#dc2626' : 'var(--text-3)',
          }}
        >
          Linh Vận: {lyCount}
        </span>
      </div>
    </div>
  );
}

function ImportExportButtons({
  filename,
  getData,
  onImport,
}: {
  filename: string;
  getData: () => unknown;
  onImport: (data: Record<string, unknown>) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = JSON.stringify(getData(), null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && typeof parsed === 'object') {
          onImport(parsed as Record<string, unknown>);
        } else {
          alert('File JSON không hợp lệ.');
        }
      } catch {
        alert('Không thể đọc file JSON. Vui lòng kiểm tra lại định dạng.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        title="Nhập dữ liệu từ file JSON đã lưu"
        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors"
        style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <Upload size={11} /> Nhập
      </button>
      <button
        type="button"
        onClick={handleExport}
        title="Xuất dữ liệu đã nhập ra file JSON"
        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors"
        style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <Download size={11} /> Xuất
      </button>
    </>
  );
}

interface EarningsDelta {
  attackPct?: number;
  attackFlat?: number;
  ignoreDefFlat?: number;
  critFlat?: number;
  critRatePct?: number;
  critDmgPct?: number;
  leaderRestrainedPct?: number;
  schoolRestrainedPct?: number;
  bonusDmgPct?: number;
}

interface InternalEntryDef {
  id: string;
  label: string;
  tooltip: string;
  tiers: [number, number, number, number];
  modeOnly?: 'pve' | 'pvp';
  toDelta: (val: number) => EarningsDelta;
}

const INTERNAL_ENTRY_DEFS: InternalEntryDef[] = [
  { id: 'season-pct', label: 'Mùa giải / Tăng Sát Thương %', tooltip: 'Tăng trực tiếp % Sát Thương tổng (dòng đặc trưng mùa giải trên nội công).', tiers: [1.8, 1.8, 1.8, 1.8], toDelta: v => ({ bonusDmgPct: v }) },
  { id: 'power-gas', label: 'Sức Mạnh / Khí Hải', tooltip: 'Mỗi +1 điểm quy đổi thành +2.5 Tấn Công và +1.0 Phá Phòng.', tiers: [14, 16, 18, 20], toDelta: v => ({ attackFlat: v * 2.5, ignoreDefFlat: v * 1.0 }) },
  { id: 'body-tech', label: 'Thân Pháp', tooltip: 'Mỗi +1 điểm quy đổi thành +6.0 Hội Tâm và +2.0 Kháng Hội Tâm.', tiers: [14, 16, 18, 20], toDelta: v => ({ critFlat: v * 6.0 }) },
  { id: 'attack', label: 'Tấn Công', tooltip: 'Cộng thẳng vào Tấn Công nhân vật (được nhân thêm bởi các buff % Tấn Công).', tiers: [51, 55, 60, 64], toDelta: v => ({ attackFlat: v }) },
  { id: 'attack-max-min', label: 'Tấn Công tối đa / tối thiểu', tooltip: 'Tăng biên độ Tấn Công tối đa hoặc tối thiểu; trung bình tương đương +0.5× giá trị vào Tấn Công thực.', tiers: [57, 60, 66, 70], toDelta: v => ({ attackFlat: v * 0.5 }) },
  { id: 'ignore-def', label: 'Phá Phòng', tooltip: 'Trừ trực tiếp vào Phòng Ngự thực của mục tiêu, giúp tăng tỷ lệ Xuyên thủ (tối đa 100%).', tiers: [51, 55, 60, 64], toDelta: v => ({ ignoreDefFlat: v }) },
  { id: 'crit', label: 'Hội Tâm', tooltip: 'Tăng xác suất nổ Hội Tâm (chí mạng) sau khi trừ Kháng Hội Tâm của mục tiêu (giới hạn 5%–100%).', tiers: [101, 111, 119, 129], toDelta: v => ({ critFlat: v }) },
  { id: 'leader-pct', label: 'Khắc Chế Thủ Lĩnh %', tooltip: 'Nhân trực tiếp % sát thương gây lên Boss / Thủ Lĩnh trong phó bản PVE.', tiers: [0.9, 1.0, 1.1, 1.2], modeOnly: 'pve', toDelta: v => ({ leaderRestrainedPct: v }) },
  { id: 'school-pct', label: 'Khắc Chế Lưu Phái %', tooltip: 'Tăng % Khắc Chế Lưu Phái trong PVP (phần ròng sau khi trừ % Chống Đỡ địch, giới hạn −35% đến +30%).', tiers: [0.9, 1.0, 1.1, 1.2], modeOnly: 'pvp', toDelta: v => ({ schoolRestrainedPct: v }) },
  { id: 'bone', label: 'Căn Cốt', tooltip: 'Mỗi +1 điểm quy đổi thành +115 Khí Huyết tối đa, +1.0 Tấn Công và +0.25 Hồi Khí Huyết.', tiers: [14, 16, 18, 20], toDelta: v => ({ attackFlat: v * 1.0 }) },
  { id: 'endurance', label: 'Sức Bền', tooltip: 'Mỗi +1 điểm quy đổi thành +2.75 Phòng Ngự và +1.0 Tấn Công.', tiers: [14, 16, 18, 20], toDelta: v => ({ attackFlat: v * 1.0 }) },
];

function negateDelta(d: EarningsDelta): EarningsDelta {
  return {
    attackPct: d.attackPct ? -d.attackPct : undefined,
    attackFlat: d.attackFlat ? -d.attackFlat : undefined,
    ignoreDefFlat: d.ignoreDefFlat ? -d.ignoreDefFlat : undefined,
    critFlat: d.critFlat ? -d.critFlat : undefined,
    critRatePct: d.critRatePct ? -d.critRatePct : undefined,
    critDmgPct: d.critDmgPct ? -d.critDmgPct : undefined,
    leaderRestrainedPct: d.leaderRestrainedPct ? -d.leaderRestrainedPct : undefined,
    schoolRestrainedPct: d.schoolRestrainedPct ? -d.schoolRestrainedPct : undefined,
    bonusDmgPct: d.bonusDmgPct ? -d.bonusDmgPct : undefined,
  };
}

function addDeltas(a: EarningsDelta, b: EarningsDelta): EarningsDelta {
  return {
    attackPct: (a.attackPct ?? 0) + (b.attackPct ?? 0),
    attackFlat: (a.attackFlat ?? 0) + (b.attackFlat ?? 0),
    ignoreDefFlat: (a.ignoreDefFlat ?? 0) + (b.ignoreDefFlat ?? 0),
    critFlat: (a.critFlat ?? 0) + (b.critFlat ?? 0),
    critRatePct: (a.critRatePct ?? 0) + (b.critRatePct ?? 0),
    critDmgPct: (a.critDmgPct ?? 0) + (b.critDmgPct ?? 0),
    leaderRestrainedPct: (a.leaderRestrainedPct ?? 0) + (b.leaderRestrainedPct ?? 0),
    schoolRestrainedPct: (a.schoolRestrainedPct ?? 0) + (b.schoolRestrainedPct ?? 0),
    bonusDmgPct: (a.bonusDmgPct ?? 0) + (b.bonusDmgPct ?? 0),
  };
}

function InternalSkillEarningsPanels({
  mode,
  selectedInternalIds,
  selectedLingYunIds,
  baseDamage,
  calcDamageWithDelta,
}: {
  mode: 'pve' | 'pvp';
  selectedInternalIds: string[];
  selectedLingYunIds: string[];
  baseDamage: number;
  calcDamageWithDelta: (delta: EarningsDelta) => number;
}) {
  const [showTraits, setShowTraits] = useState(true);
  const [showEntries, setShowEntries] = useState(true);
  const [traitSortBy, setTraitSortBy] = useState<'lingyun' | 'normal'>('lingyun');
  const [traitSortDir, setTraitSortDir] = useState<'desc' | 'asc'>('desc');
  const [entrySortDir, setEntrySortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const traitRows = useMemo(() => {
    const selSet = new Set(selectedInternalIds);
    const lySet = new Set(selectedLingYunIds);

    const hasRelevantStat = (st: InternalSkillPreset['normal']) => {
      const atk = st.attackPct ?? 0;
      const cr = st.critRatePct ?? 0;
      const cd = st.critDmgPct ?? 0;
      const bonus = (st.bonusDmgPct ?? 0) + (mode === 'pvp' ? st.pvpBonusDmgPct ?? 0 : 0);
      const res = mode === 'pve' ? st.leaderRestrainedPct ?? 0 : st.schoolRestrainedPct ?? 0;
      return atk !== 0 || cr !== 0 || cd !== 0 || bonus !== 0 || res !== 0;
    };

    const rows = INTERNAL_SKILL_PRESETS.filter(
      sk => hasRelevantStat(sk.normal) || hasRelevantStat(sk.lingYun)
    ).map(sk => {
      const toD = (st: InternalSkillPreset['normal']): EarningsDelta => ({
        attackPct: st.attackPct,
        critRatePct: st.critRatePct,
        critDmgPct: st.critDmgPct,
        leaderRestrainedPct: mode === 'pve' ? st.leaderRestrainedPct : undefined,
        schoolRestrainedPct: mode === 'pvp' ? st.schoolRestrainedPct : undefined,
        bonusDmgPct: (st.bonusDmgPct ?? 0) + (mode === 'pvp' ? st.pvpBonusDmgPct ?? 0 : 0),
      });
      const isSelected = selSet.has(sk.id);
      const isLingYun = isSelected && lySet.has(sk.id);
      const normalD = toD(sk.normal);
      const lingYunD = toD(sk.lingYun);

      // Nếu nội công đang được đeo, tính lợi ích thực so với lúc THÁO nó ra (tránh cộng chồng 2 lần)
      const removeCurrent = isSelected ? negateDelta(isLingYun ? lingYunD : normalD) : {};
      const baseline = isSelected ? calcDamageWithDelta(removeCurrent) : baseDamage;
      const normalPct =
        baseline > 0 ? (calcDamageWithDelta(addDeltas(removeCurrent, normalD)) / baseline - 1) * 100 : 0;
      const lingYunPct =
        baseline > 0 ? (calcDamageWithDelta(addDeltas(removeCurrent, lingYunD)) / baseline - 1) * 100 : 0;

      return {
        id: sk.id,
        label: sk.label,
        effectLabel: mode === 'pvp' && sk.pvpEffectLabel ? sk.pvpEffectLabel : sk.effectLabel,
        imageUrl: sk.imageUrl,
        normalPct,
        lingYunPct,
        isSelected,
        isLingYun,
      };
    });

    rows.sort((a, b) => {
      const valA = traitSortBy === 'lingyun' ? a.lingYunPct : a.normalPct;
      const valB = traitSortBy === 'lingyun' ? b.lingYunPct : b.normalPct;
      return traitSortDir === 'desc' ? valB - valA : valA - valB;
    });
    return rows;
  }, [mode, selectedInternalIds, selectedLingYunIds, baseDamage, calcDamageWithDelta, traitSortBy, traitSortDir]);

  const maxNormalPct = Math.max(0.01, ...traitRows.map(r => Math.max(0, r.normalPct)));
  const maxLingYunPct = Math.max(0.01, ...traitRows.map(r => Math.max(0, r.lingYunPct)));
  const totalPages = Math.max(1, Math.ceil(traitRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = traitRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const entryRows = useMemo(() => {
    const rows = INTERNAL_ENTRY_DEFS.filter(def => !def.modeOnly || def.modeOnly === mode).map(def => {
      const tierGains = def.tiers.map(val => ({
        val,
        pct: baseDamage > 0 ? (calcDamageWithDelta(def.toDelta(val)) / baseDamage - 1) * 100 : 0,
      }));
      return {
        id: def.id,
        label: def.label,
        tooltip: def.tooltip,
        tierGains,
        maxTierPct: tierGains[tierGains.length - 1]?.pct ?? 0,
      };
    });
    rows.sort((a, b) =>
      entrySortDir === 'desc' ? b.maxTierPct - a.maxTierPct : a.maxTierPct - b.maxTierPct
    );
    return rows;
  }, [mode, baseDamage, calcDamageWithDelta, entrySortDir]);

  const maxEntryTierPct = useMemo(() => {
    const maxes = [0.01, 0.01, 0.01, 0.01];
    for (const row of entryRows) {
      row.tierGains.forEach((tg, i) => {
        if (tg.pct > maxes[i]) maxes[i] = tg.pct;
      });
    }
    return maxes;
  }, [entryRows]);

  return (
    <div className="space-y-5">
      {/* 1. Lợi ích đặc tính nội công */}
      <div
        className="rounded-2xl border shadow-sm overflow-hidden"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <button
          type="button"
          onClick={() => setShowTraits(v => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Flame size={15} style={{ color: '#dc2626' }} />
            <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
              Lợi ích đặc tính nội công ({mode === 'pve' ? 'PVE' : 'PVP'})
            </span>
          </div>
          <motion.span
            animate={{ rotate: showTraits ? 180 : 0 }}
            transition={{ duration: 0.18 }}
            className="flex"
            style={{ color: 'var(--text-3)' }}
          >
            <ChevronDown size={16} />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {showTraits && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <div className="px-5 pb-4 pt-1 border-t overflow-x-auto space-y-2" style={{ borderColor: 'var(--border)' }}>
                <table className="w-full text-sm min-w-[540px]">
                  <thead>
                    <tr className="text-xs font-bold border-b" style={{ color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                      <th className="text-left py-2.5 pr-4 w-[34%]">Tên nội công</th>
                      <th className="text-left py-2.5 pr-4 w-[33%]">Lợi ích đặc tính</th>
                      <th className="text-left py-2.5 w-[33%]">Lợi ích đặc tính Linh Vận</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map(row => {
                      const nW = clamp((Math.max(0, row.normalPct) / maxNormalPct) * 100, 0, 100);
                      const lW = clamp((Math.max(0, row.lingYunPct) / maxLingYunPct) * 100, 0, 100);
                      return (
                        <tr
                          key={row.id}
                          className="border-b last:border-b-0"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <td className="py-2.5 pr-4">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={row.imageUrl}
                                alt={row.label}
                                className="w-7 h-7 rounded-md object-cover shrink-0 border"
                                style={{
                                  borderColor: row.isLingYun ? 'rgba(220,38,38,0.55)' : row.isSelected ? 'rgba(22,163,74,0.50)' : 'var(--border)',
                                }}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold truncate" style={{ color: 'var(--text-1)' }}>
                                    {row.label}
                                  </span>
                                  {row.isSelected && (
                                    <span
                                      className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded leading-none shrink-0"
                                      style={{
                                        backgroundColor: row.isLingYun ? 'rgba(220,38,38,0.14)' : 'rgba(22,163,74,0.14)',
                                        color: row.isLingYun ? '#dc2626' : '#15803d',
                                      }}
                                    >
                                      {row.isLingYun ? 'Linh Vận' : 'Đang dùng'}
                                    </span>
                                  )}
                                </div>
                                <div
                                  className="text-[10.5px] leading-snug"
                                  style={{ color: 'var(--text-3)' }}
                                >
                                  {row.effectLabel}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 pr-4">
                            <div className="space-y-1">
                              <div
                                className="text-xs font-extrabold"
                                style={{ color: row.normalPct < 0 ? '#dc2626' : 'var(--text-1)', fontVariantNumeric: 'tabular-nums' }}
                              >
                                {row.normalPct >= 0 ? `${row.normalPct.toFixed(2)}%` : `${row.normalPct.toFixed(2)}%`}
                              </div>
                              <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(22,163,74,0.14)' }}>
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{ width: `${nW}%`, backgroundColor: '#16a34a' }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5">
                            <div className="space-y-1">
                              <div
                                className="text-xs font-extrabold"
                                style={{ color: 'var(--text-1)', fontVariantNumeric: 'tabular-nums' }}
                              >
                                {row.lingYunPct.toFixed(2)}%
                              </div>
                              <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(220,38,38,0.14)' }}>
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{ width: `${lW}%`, backgroundColor: '#dc2626' }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-xs" style={{ borderColor: 'var(--border)', color: 'var(--text-2)' }}>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold mr-1" style={{ color: 'var(--text-3)' }}>Sắp xếp theo:</span>
                    <button
                      type="button"
                      onClick={() => { setTraitSortBy('normal'); setPage(1); }}
                      className="px-2 py-1 rounded-lg border font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: traitSortBy === 'normal' ? 'rgba(22,163,74,0.10)' : 'var(--bg-sunken)',
                        borderColor: traitSortBy === 'normal' ? 'rgba(22,163,74,0.40)' : 'var(--border)',
                        color: traitSortBy === 'normal' ? '#15803d' : 'var(--text-2)',
                      }}
                    >
                      Đặc tính
                    </button>
                    <button
                      type="button"
                      onClick={() => { setTraitSortBy('lingyun'); setPage(1); }}
                      className="px-2 py-1 rounded-lg border font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: traitSortBy === 'lingyun' ? 'rgba(220,38,38,0.10)' : 'var(--bg-sunken)',
                        borderColor: traitSortBy === 'lingyun' ? 'rgba(220,38,38,0.40)' : 'var(--border)',
                        color: traitSortBy === 'lingyun' ? '#dc2626' : 'var(--text-2)',
                      }}
                    >
                      Linh Vận
                    </button>
                    <button
                      type="button"
                      onClick={() => { setTraitSortDir(d => (d === 'desc' ? 'asc' : 'desc')); setPage(1); }}
                      className="px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: 'var(--border)',
                        color: 'var(--text-1)',
                      }}
                    >
                      {traitSortDir === 'desc' ? 'Giảm dần ↓' : 'Tăng dần ↑'}
                    </button>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-2">
                      <span style={{ color: 'var(--text-3)' }}>
                        {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, traitRows.length)} / {traitRows.length} mục
                      </span>
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-lg border font-bold cursor-pointer disabled:opacity-35 disabled:cursor-default"
                        style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                      >
                        Trước
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        className="px-2.5 py-1 rounded-lg border font-bold cursor-pointer disabled:opacity-35 disabled:cursor-default"
                        style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                      >
                        Sau
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 2. Lợi ích dòng nội công */}
      <div
        className="rounded-2xl border shadow-sm overflow-hidden"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <button
          type="button"
          onClick={() => setShowEntries(v => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Swords size={15} style={{ color: '#1e40af' }} />
            <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
              Lợi ích dòng nội công ({mode === 'pve' ? 'PVE' : 'PVP'})
            </span>
          </div>
          <motion.span
            animate={{ rotate: showEntries ? 180 : 0 }}
            transition={{ duration: 0.18 }}
            className="flex"
            style={{ color: 'var(--text-3)' }}
          >
            <ChevronDown size={16} />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {showEntries && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <div className="px-5 pb-4 pt-1 border-t overflow-x-auto space-y-2" style={{ borderColor: 'var(--border)' }}>
                <table className="w-full text-sm min-w-[660px]">
                  <thead>
                    <tr className="text-xs font-bold border-b" style={{ color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                      <th className="text-left py-2.5 pr-4 w-[24%]">Dòng</th>
                      <th className="text-left py-2.5 pr-3 w-[19%]">Mốc 1 (Thấp)</th>
                      <th className="text-left py-2.5 pr-3 w-[19%]">Mốc 2 (Trung bình)</th>
                      <th className="text-left py-2.5 pr-3 w-[19%]">Mốc 3 (Khá)</th>
                      <th className="text-left py-2.5 w-[19%]">Mốc 4 (Cao)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entryRows.map(row => (
                      <tr key={row.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                        <td className="py-2.5 pr-4 text-xs font-bold" style={{ color: 'var(--text-1)' }}>
                          <span className="inline-flex items-center gap-1.5">
                            <span>{row.label}</span>
                            <HelpTooltip text={row.tooltip} />
                          </span>
                        </td>
                        {row.tierGains.map((tg, idx) => {
                          const w = clamp((Math.max(0, tg.pct) / maxEntryTierPct[idx]) * 100, 0, 100);
                          return (
                            <td key={idx} className={`py-2.5 ${idx < 3 ? 'pr-3' : ''}`}>
                              <div className="space-y-1">
                                <div
                                  className="text-xs font-extrabold whitespace-nowrap"
                                  style={{ color: 'var(--text-1)', fontVariantNumeric: 'tabular-nums' }}
                                >
                                  {fmtNum(tg.val, 1)}{' '}
                                  <span style={{ color: tg.pct > 0 ? '#dc2626' : 'var(--text-3)' }}>
                                    ({tg.pct > 0 ? `${tg.pct.toFixed(2)}%` : '0.00%'})
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(220,38,38,0.12)' }}>
                                  <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{ width: `${w}%`, backgroundColor: '#dc2626' }}
                                  />
                                </div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex flex-wrap items-center justify-end gap-1.5 pt-3 border-t text-[11px]" style={{ borderColor: 'var(--border)' }}>
                  <span className="font-semibold mr-1" style={{ color: 'var(--text-3)' }}>Thứ tự dòng:</span>
                  <button
                    type="button"
                    onClick={() => setEntrySortDir('desc')}
                    className="px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: entrySortDir === 'desc' ? 'rgba(30,64,175,0.10)' : 'var(--bg-sunken)',
                      borderColor: entrySortDir === 'desc' ? 'rgba(30,64,175,0.40)' : 'var(--border)',
                      color: entrySortDir === 'desc' ? '#1e40af' : 'var(--text-2)',
                    }}
                  >
                    Giảm dần ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntrySortDir('asc')}
                    className="px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: entrySortDir === 'asc' ? 'rgba(30,64,175,0.10)' : 'var(--bg-sunken)',
                      borderColor: entrySortDir === 'asc' ? 'rgba(30,64,175,0.40)' : 'var(--border)',
                      color: entrySortDir === 'asc' ? '#1e40af' : 'var(--text-2)',
                    }}
                  >
                    Tăng dần ↑
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FinalStatsNote() {
  return (
    <div
      className="px-3 py-2 rounded-xl border text-[11.5px] leading-relaxed"
      style={{
        backgroundColor: 'var(--bg-sunken)',
        borderColor: 'var(--border)',
        color: 'var(--text-2)',
      }}
    >
      Nhập trực tiếp <strong style={{ color: 'var(--text-1)' }}>chỉ số tổng kết cuối cùng</strong> trên bảng nhân vật trong game. Các số cộng/trừ bên cạnh ô chỉ để tham khảo môn phái, trang bị, Chu Thiên và Nội Công đó tăng gì — không cộng trùng vào sát thương. Đối với <strong style={{ color: 'var(--text-1)' }}>độc trân, nội công đặc thù hoặc hiệu ứng khi vào chiến đấu mới kích hoạt</strong>, người dùng tự cộng thêm vào các ô tương ứng.
    </div>
  );
}

function PveCalculatorTab() {
  const [cachedPve] = useState(() =>
    readCache<{
      p?: Partial<typeof DEFAULT_PVE>;
      extra?: Partial<ExtraStats>;
      showExtra?: boolean;
      compareDeltas?: Partial<CompareDeltas>;
      selectedBossId?: string;
      selectedSchoolId?: string;
    }>(STORAGE_KEYS.pve)
  );
  const [p, setP] = useState(() => ({ ...DEFAULT_PVE, ...(cachedPve?.p ?? {}) }));
  const [extra, setExtra] = useState<ExtraStats>(() => ({ ...DEFAULT_EXTRA, ...(cachedPve?.extra ?? {}) }));
  const [showExtra, setShowExtra] = useState(() =>
    typeof cachedPve?.showExtra === 'boolean' ? cachedPve.showExtra : true
  );
  const [compareDeltas, setCompareDeltas] = useState<CompareDeltas>(() => ({
    ...DEFAULT_COMPARE_DELTAS,
    ...(cachedPve?.compareDeltas ?? {}),
  }));
  const [selectedBossId, setSelectedBossId] = useState(() =>
    typeof cachedPve?.selectedBossId === 'string' ? cachedPve.selectedBossId : BOSS_PRESETS[0].id
  );
  const [selectedSchoolId, setSelectedSchoolId] = useState(() =>
    typeof cachedPve?.selectedSchoolId === 'string' ? cachedPve.selectedSchoolId : 'none'
  );

  useEffect(() => {
    writeCache(STORAGE_KEYS.pve, {
      p,
      extra,
      showExtra,
      compareDeltas,
      selectedBossId,
      selectedSchoolId,
    });
  }, [p, extra, showExtra, compareDeltas, selectedBossId, selectedSchoolId]);
  const [editBoss, setEditBoss] = useState(false);
  const [targetSchoolId, setTargetSchoolId] = useState('none');
  const set = <K extends keyof typeof DEFAULT_PVE>(k: K, v: number) =>
    setP(prev => ({ ...prev, [k]: v }));
  const setEx = <K extends keyof ExtraStats>(k: K, v: ExtraStats[K]) =>
    setExtra(prev => ({ ...prev, [k]: v }));

  const schoolBuff = SCHOOL_PRESETS.find(s => s.id === selectedSchoolId) ?? SCHOOL_PRESETS[0];
  const extraBuff = useMemo(() => calcExtraBuffs(extra, selectedSchoolId, 'pve'), [extra, selectedSchoolId]);

  const activeBoss = BOSS_PRESETS.find(b => b.id === selectedBossId);
  const isCustomBoss =
    !activeBoss ||
    p.bossDefense !== activeBoss.defense ||
    p.bossResist !== activeBoss.resist ||
    p.bossCritResist !== activeBoss.critResist;

  const totalAtkPct = (schoolBuff.attackPct ?? 0) + extraBuff.attackPct;
  const totalCritPct = (schoolBuff.critPct ?? 0) + extraBuff.critPct;
  const totalIgnoreDefObjPct = p.ignoreDefenseObjPct + (schoolBuff.ignoreDefObjPct ?? 0);
  const totalBonusDmgPct = (schoolBuff.bonusDmgPct ?? 0) + extraBuff.bonusDmgPct;
  const totalLeaderPct = extraBuff.leaderRestrainedPct;
  const totalSpeedPct = schoolBuff.attackSpeedPct ?? 0;

  // Luôn dùng đúng chỉ số tổng kết cuối cùng trên bảng nhân vật; các badge chỉ hiển thị tham khảo
  const appliedAtkPct = 0;
  const appliedAtkFlat = 0;
  const appliedIgnoreDefFlat = 0;
  const appliedCritPct = 0;
  const appliedCritFlat = 0;
  const appliedCritRatePct = 0;
  const appliedCritDmgPct = 0;
  const appliedIgnoreDefObjPct = p.ignoreDefenseObjPct;
  const appliedBonusDmgPct = 0;
  const appliedLeaderPct = 0;
  const appliedSpeedPct = 0;

  const result = useMemo(() => {
    const gradeCoeff = 8 * (p.level - 75) - 2;
    const effAttack = (p.attack + appliedAtkFlat) * (1 + appliedAtkPct / 100);
    const effIgnoreDef = p.ignoreDefense + appliedIgnoreDefFlat;
    const effCrit = (p.criticalStrike + appliedCritFlat) * (1 + appliedCritPct / 100);
    const effCritRatePct = p.criticalStrikeRatePct + appliedCritRatePct;
    const effCritHarm = p.criticalStrikeHarmPct + appliedCritDmgPct;
    const effBonusDmgPct = p.bonusDmgPct + appliedBonusDmgPct;
    const effLeaderPct = p.leaderRestrainedPct + appliedLeaderPct;
    const effSpeedPct = p.attackSpeedPct + appliedSpeedPct;

    const realDef = p.bossDefense * (1 - appliedIgnoreDefObjPct / 100);
    const remainDef = Math.max(0, realDef - effIgnoreDef);
    const defenseReduction = Math.min(0.8, remainDef / (remainDef + PVE_DEF_COEFF));
    const defensePenetrateRate = 1 - defenseReduction;

    const critRate = clamp(
      1 / (1 + Math.exp(1 - (effCrit - p.bossCritResist) / PVE_CRIT_COEFF)) +
        effCritRatePct / 100,
      0.05,
      1
    );

    const baseAttackDamage =
      (gradeCoeff + effAttack + p.leaderRestrained + p.skillEnhancement - p.bossResist) *
      defensePenetrateRate;

    const critMultiplier = 1 + critRate * (effCritHarm / 100 - 1);
    const finalDamage =
      Math.max(0, baseAttackDamage) *
      critMultiplier *
      (1 + effLeaderPct / 100) *
      (1 + effBonusDmgPct / 100) *
      (1 + (effSpeedPct / 100) * 0.5);

    const calcPveGain = (dAtk: number, dIgnore: number, dCrit: number, dLeader: number, dLeaderPct = 0) => {
      if (finalDamage <= 0) return 0;
      const nAtk = (p.attack + dAtk + appliedAtkFlat) * (1 + appliedAtkPct / 100);
      const nIgnore = p.ignoreDefense + dIgnore + appliedIgnoreDefFlat;
      const nCrit = (p.criticalStrike + dCrit + appliedCritFlat) * (1 + appliedCritPct / 100);
      const nRemainDef = Math.max(0, realDef - nIgnore);
      const nPen = 1 - Math.min(0.8, nRemainDef / (nRemainDef + PVE_DEF_COEFF));
      const nCritRate = clamp(
        1 / (1 + Math.exp(1 - (nCrit - p.bossCritResist) / PVE_CRIT_COEFF)) +
          effCritRatePct / 100,
        0.05,
        1
      );
      const nBase =
        (gradeCoeff + nAtk + (p.leaderRestrained + dLeader) + p.skillEnhancement - p.bossResist) *
        nPen;
      const nCritMult = 1 + nCritRate * (effCritHarm / 100 - 1);
      const nDmg =
        Math.max(0, nBase) *
        nCritMult *
        (1 + (effLeaderPct + dLeaderPct) / 100) *
        (1 + effBonusDmgPct / 100) *
        (1 + (effSpeedPct / 100) * 0.5);
      return (nDmg / finalDamage - 1) * 100;
    };

    const marginal: MarginalGainItem[] = [
      { key: 'atk', label: 'Tấn Công', delta: compareDeltas.atk, gainPct: calcPveGain(compareDeltas.atk, 0, 0, 0, 0), color: '#dc2626', note: appliedAtkPct ? `đã nhân +${fmtNum(appliedAtkPct, 1)}%` : undefined },
      { key: 'pp', label: 'Phá Phòng', delta: compareDeltas.pp, gainPct: calcPveGain(0, compareDeltas.pp, 0, 0, 0), color: '#1e40af', note: remainDef <= 0 ? 'đã chạm trần 100%' : undefined },
      { key: 'crit', label: 'Hội Tâm', delta: compareDeltas.crit, gainPct: calcPveGain(0, 0, compareDeltas.crit, 0, 0), color: '#6b21a8', note: critRate >= 1 ? 'đã chạm trần 100%' : undefined },
      { key: 'restrain', label: 'Khắc Chế Thủ Lĩnh', delta: compareDeltas.restrain, gainPct: calcPveGain(0, 0, 0, compareDeltas.restrain, 0), color: '#15803d', note: undefined },
      { key: 'restrainPct', label: 'Khắc Chế Thủ Lĩnh %', delta: compareDeltas.restrainPct, gainPct: calcPveGain(0, 0, 0, 0, compareDeltas.restrainPct), color: '#b45309', isPct: true, note: 'theo % Khắc Chế Thủ Lĩnh' },
    ];

    const calcCritNeeded = (targetRate: number): number | null => {
      const pSig = targetRate - effCritRatePct / 100;
      if (pSig <= 0) return 0;
      if (pSig >= 1) return null;
      return Math.ceil(p.bossCritResist + PVE_CRIT_COEFF * (1 - Math.log(1 / pSig - 1)));
    };
    const nextCritTarget =
      critRate >= 1
        ? null
        : critRate < 0.6
          ? 0.6
          : critRate < 0.8
            ? 0.8
            : critRate < 0.9
              ? 0.9
              : 0.95;
    const critNeededForNext = nextCritTarget !== null ? calcCritNeeded(nextCritTarget) : null;

    const nextPenTarget =
      remainDef <= 0
        ? null
        : defensePenetrateRate < 0.5
          ? 0.5
          : defensePenetrateRate < 0.6
            ? 0.6
            : defensePenetrateRate < 0.75
              ? 0.75
              : defensePenetrateRate < 0.9
                ? 0.9
                : 1;
    const ppNeedForNextPen =
      nextPenTarget === null
        ? null
        : nextPenTarget >= 1
          ? Math.max(0, Math.ceil(remainDef))
          : Math.max(
              0,
              Math.ceil(realDef - (PVE_DEF_COEFF * (1 - nextPenTarget)) / nextPenTarget - effIgnoreDef)
            );

    return {
      gradeCoeff,
      effAttack,
      realDef,
      remainDef,
      effIgnoreDef,
      effCrit,
      defenseReduction,
      defensePenetrateRate,
      nextPenTarget,
      ppNeedForNextPen,
      critRate,
      nextCritTarget,
      critNeededForNext,
      baseAttackDamage,
      critMultiplier,
      finalDamage,
      marginal,
    };
  }, [p, schoolBuff, extraBuff, appliedAtkPct, appliedAtkFlat, appliedIgnoreDefFlat, appliedCritPct, appliedCritFlat, appliedCritRatePct, appliedCritDmgPct, appliedIgnoreDefObjPct, appliedBonusDmgPct, appliedLeaderPct, appliedSpeedPct, compareDeltas]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Nhân vật */}
        <div
          className="rounded-2xl border p-5 space-y-4 shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame size={15} style={{ color: '#dc2626' }} />
              <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
                Chỉ số nhân vật (PVE)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ImportExportButtons
                filename={`nth-pve-${selectedSchoolId || 'build'}.json`}
                getData={() => ({
                  version: 1,
                  mode: 'pve',
                  p,
                  extra,
                  selectedSchoolId,
                  selectedBossId,
                  compareDeltas,
                })}
                onImport={data => {
                  if (data.p && typeof data.p === 'object') {
                    setP(prev => ({ ...prev, ...(data.p as Partial<typeof DEFAULT_PVE>) }));
                  }
                  if (data.extra && typeof data.extra === 'object') {
                    setExtra(prev => ({ ...prev, ...(data.extra as Partial<ExtraStats>) }));
                  }
                  if (typeof data.selectedSchoolId === 'string') setSelectedSchoolId(data.selectedSchoolId);
                  if (typeof data.selectedBossId === 'string') setSelectedBossId(data.selectedBossId);
                  if (data.compareDeltas && typeof data.compareDeltas === 'object') {
                    setCompareDeltas(prev => ({ ...prev, ...(data.compareDeltas as Partial<CompareDeltas>) }));
                  }
                }}
              />
              <button
                type="button"
                onClick={() => { setP(DEFAULT_PVE); setExtra(DEFAULT_EXTRA); setSelectedSchoolId('none'); setTargetSchoolId('none'); setCompareDeltas(DEFAULT_COMPARE_DELTAS); }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
              >
                <RotateCcw size={11} /> Mặc định
              </button>
            </div>
          </div>
          <FinalStatsNote />
          <SchoolTransferRow
            fromSchoolId={selectedSchoolId}
            toSchoolId={targetSchoolId}
            onFromChange={setSelectedSchoolId}
            onToChange={setTargetSchoolId}
            attack={p.attack}
            criticalStrike={p.criticalStrike}
            {...(() => {
              const toSchool = SCHOOL_PRESETS.find(s => s.id === targetSchoolId) ?? SCHOOL_PRESETS[0];
              if (toSchool.id === 'none' || toSchool.id === selectedSchoolId) {
                return {
                  transfer: null,
                  currentDamage: result.finalDamage,
                  previewDamage: null,
                  onApply: () => {},
                };
              }
              const transfer = calcSchoolTransfer(p, schoolBuff, toSchool, true);
              const gradeCoeff = 8 * (p.level - 75) - 2;
              const nRealDef = p.bossDefense * (1 - transfer.ignoreDefenseObjPct / 100);
              const nRemainDef = Math.max(0, nRealDef - p.ignoreDefense);
              const nPen = 1 - Math.min(0.8, nRemainDef / (nRemainDef + PVE_DEF_COEFF));
              const nCritRate = clamp(
                1 / (1 + Math.exp(1 - (transfer.criticalStrike - p.bossCritResist) / PVE_CRIT_COEFF)) +
                  p.criticalStrikeRatePct / 100,
                0.05,
                1
              );
              const nBase =
                (gradeCoeff + transfer.attack + p.leaderRestrained + p.skillEnhancement - p.bossResist) *
                nPen;
              const nDmg =
                Math.max(0, nBase) *
                (1 + nCritRate * (p.criticalStrikeHarmPct / 100 - 1)) *
                (1 + p.leaderRestrainedPct / 100) *
                (1 + transfer.bonusDmgPct / 100) *
                (1 + (transfer.attackSpeedPct / 100) * 0.5);
              return {
                transfer,
                currentDamage: result.finalDamage,
                previewDamage: nDmg,
                onApply: () => {
                  setP(prev => ({
                    ...prev,
                    attack: transfer.attack,
                    criticalStrike: transfer.criticalStrike,
                    ignoreDefenseObjPct: transfer.ignoreDefenseObjPct,
                    bonusDmgPct: transfer.bonusDmgPct,
                    attackSpeedPct: transfer.attackSpeedPct,
                  }));
                  setSelectedSchoolId(toSchool.id);
                  setTargetSchoolId('none');
                },
              };
            })()}
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumField label="Cấp độ" value={p.level} onChange={v => set('level', v)} />
            <NumField
              label="Tấn Công"
              value={p.attack}
              onChange={v => set('attack', v)}
              accent="#dc2626"
              bonusText={totalAtkPct ? formatSignedPct(totalAtkPct) : undefined}
              bonusLines={buildPctBreakdownLines(
                'Tấn Công',
                totalAtkPct,
                [
                  ...(schoolBuff.attackPct ? [{ label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.attackPct }] : []),
                  ...extraBuff.sources.attackPct,
                ],
                p.attack
              )}
            />
            <NumField label="Phá Phòng" value={p.ignoreDefense} onChange={v => set('ignoreDefense', v)} accent="#1e40af" bonusText={extraBuff.ignoreDefFlat ? `${extraBuff.ignoreDefFlat > 0 ? '+' : ''}${fmtNum(extraBuff.ignoreDefFlat, 0)}` : undefined} />
            <NumField
              label="Hội Tâm"
              value={p.criticalStrike}
              onChange={v => set('criticalStrike', v)}
              accent="#6b21a8"
              bonusText={totalCritPct ? formatSignedPct(totalCritPct) : extraBuff.critFlat ? `${extraBuff.critFlat > 0 ? '+' : ''}${fmtNum(extraBuff.critFlat, 0)}` : undefined}
              bonusLines={
                totalCritPct
                  ? buildPctBreakdownLines(
                      'Hội Tâm',
                      totalCritPct,
                      [
                        ...(schoolBuff.critPct ? [{ label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.critPct }] : []),
                        ...extraBuff.sources.critPct,
                      ],
                      p.criticalStrike
                    )
                  : undefined
              }
            />
            <NumField
              label="Tỷ lệ Hội Tâm thêm"
              value={p.criticalStrikeRatePct}
              onChange={v => set('criticalStrikeRatePct', v)}
              suffix="%"
              bonusText={extraBuff.critRatePct ? formatSignedPct(extraBuff.critRatePct) : undefined}
              bonusLines={buildPctBreakdownLines('Tỷ lệ Hội Tâm thêm', extraBuff.critRatePct, extraBuff.sources.critRatePct)}
            />
            <NumField
              label="Sát Thương Hội Tâm"
              value={p.criticalStrikeHarmPct}
              onChange={v => set('criticalStrikeHarmPct', v)}
              suffix="%"
              bonusText={extraBuff.critDmgPct ? formatSignedPct(extraBuff.critDmgPct) : undefined}
              bonusLines={buildPctBreakdownLines('Sát Thương Hội Tâm', extraBuff.critDmgPct, extraBuff.sources.critDmgPct)}
            />
            <NumField label="Khắc Chế Thủ Lĩnh" value={p.leaderRestrained} onChange={v => set('leaderRestrained', v)} />
            <NumField
              label="Khắc Chế Thủ Lĩnh %"
              value={p.leaderRestrainedPct}
              onChange={v => set('leaderRestrainedPct', v)}
              suffix="%"
              bonusText={totalLeaderPct ? formatSignedPct(totalLeaderPct) : undefined}
              bonusLines={buildPctBreakdownLines('Khắc Chế Thủ Lĩnh %', totalLeaderPct, extraBuff.sources.leaderRestrainedPct)}
            />
            <NumField label="Tăng Cường Kỹ Năng" value={p.skillEnhancement} onChange={v => set('skillEnhancement', v)} />
            <NumField
              label="Bỏ Qua Phòng Ngự %"
              value={p.ignoreDefenseObjPct}
              onChange={v => set('ignoreDefenseObjPct', v)}
              suffix="%"
              bonusText={schoolBuff.ignoreDefObjPct ? formatSignedPct(schoolBuff.ignoreDefObjPct) : undefined}
              bonusLines={
                schoolBuff.ignoreDefObjPct
                  ? buildPctBreakdownLines(
                      'Bỏ Qua Phòng Ngự %',
                      schoolBuff.ignoreDefObjPct,
                      [{ label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.ignoreDefObjPct }],
                      p.bossDefense
                    )
                  : undefined
              }
            />
            <NumField
              label="Tăng Sát Thương %"
              value={p.bonusDmgPct}
              onChange={v => set('bonusDmgPct', v)}
              suffix="%"
              bonusText={totalBonusDmgPct ? formatSignedPct(totalBonusDmgPct) : undefined}
              bonusLines={buildPctBreakdownLines(
                'Tăng Sát Thương %',
                totalBonusDmgPct,
                [
                  ...(schoolBuff.bonusDmgPct ? [{ label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.bonusDmgPct }] : []),
                  ...extraBuff.sources.bonusDmgPct,
                ]
              )}
            />
            <NumField
              label="Tốc Đánh %"
              value={p.attackSpeedPct}
              onChange={v => set('attackSpeedPct', v)}
              suffix="%"
              bonusText={totalSpeedPct ? formatSignedPct(totalSpeedPct) : undefined}
              bonusLines={
                schoolBuff.attackSpeedPct
                  ? buildPctBreakdownLines('Tốc Đánh %', schoolBuff.attackSpeedPct, [
                      { label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.attackSpeedPct },
                    ])
                  : undefined
              }
            />
          </div>
        </div>

        {/* Mục tiêu Boss */}
        <div
          className="rounded-2xl border p-5 space-y-4 shadow-sm flex flex-col justify-between"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield size={15} style={{ color: '#1e40af' }} />
                <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
                  Chỉ số Boss mục tiêu
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {isCustomBoss && (
                  <button
                    type="button"
                    onClick={() => {
                      const boss = BOSS_PRESETS.find(b => b.id === selectedBossId) ?? BOSS_PRESETS[0];
                      setSelectedBossId(boss.id);
                      setP(prev => ({
                        ...prev,
                        bossDefense: boss.defense,
                        bossResist: boss.resist,
                        bossCritResist: boss.critResist,
                      }));
                      setEditBoss(false);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
                    style={{ backgroundColor: 'rgba(220,38,38,0.08)', borderColor: 'rgba(220,38,38,0.30)', color: '#dc2626' }}
                  >
                    <RotateCcw size={11} /> Khôi phục
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditBoss(v => !v)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
                  style={{
                    backgroundColor: editBoss ? 'rgba(30,64,175,0.10)' : 'var(--bg-sunken)',
                    borderColor: editBoss ? 'rgba(30,64,175,0.35)' : 'var(--border)',
                    color: editBoss ? '#1e40af' : 'var(--text-2)',
                  }}
                >
                  {editBoss ? 'Xong' : 'Tùy chỉnh'}
                </button>
              </div>
            </div>

            <BossSelect
              value={selectedBossId}
              isCustom={isCustomBoss}
              onSelect={id => {
                const boss = BOSS_PRESETS.find(b => b.id === id);
                if (!boss) return;
                setSelectedBossId(boss.id);
                setP(prev => ({
                  ...prev,
                  bossDefense: boss.defense,
                  bossResist: boss.resist,
                  bossCritResist: boss.critResist,
                }));
                setEditBoss(false);
              }}
            />

            {editBoss ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <NumField label="Phòng Ngự Boss" value={p.bossDefense} onChange={v => set('bossDefense', v)} accent="#1e40af" />
                <NumField label="Chống Đỡ / Kháng" value={p.bossResist} onChange={v => set('bossResist', v)} />
                <NumField label="Kháng Hội Tâm" value={p.bossCritResist} onChange={v => set('bossCritResist', v)} />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Phòng Ngự Boss', val: p.bossDefense, color: '#1e40af' },
                  { label: 'Chống Đỡ / Kháng', val: p.bossResist, color: 'var(--text-1)' },
                  { label: 'Kháng Hội Tâm', val: p.bossCritResist, color: 'var(--text-1)' },
                ].map(item => (
                  <div key={item.label} className="flex flex-col gap-1">
                    <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-2)' }}>
                      {item.label}
                    </span>
                    <div
                      className="px-3 py-2 rounded-xl text-[15px] font-bold border"
                      style={{
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: 'var(--border)',
                        color: item.color,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {fmtNum(item.val, 0)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 2 thanh tiến độ chạm trần Boss */}
            <div className="space-y-3 pt-1">
              {/* Bar 1: Phá Phòng / Phòng Ngự thực của Boss */}
              {(() => {
                const ppRatio = result.realDef > 0 ? clamp((result.effIgnoreDef / result.realDef) * 100, 0, 100) : 100;
                const isCapped = result.remainDef <= 0;
                return (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: 'var(--text-2)' }}>
                        Phá Phòng / Phòng Ngự Boss
                      </span>
                      <span className="font-extrabold" style={{ color: isCapped ? '#15803d' : '#1e40af', fontVariantNumeric: 'tabular-nums' }}>
                        {fmtNum(result.effIgnoreDef, 0)} / {fmtNum(result.realDef, 0)} ({ppRatio.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden border" style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}>
                      <motion.div
                        className="h-full rounded-full"
                        initial={false}
                        animate={{ width: `${ppRatio}%` }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                          background: isCapped
                            ? 'linear-gradient(90deg, #16a34a, #22c55e)'
                            : 'linear-gradient(90deg, #1e40af, #3b82f6)',
                        }}
                      />
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                      {isCapped
                        ? 'Đã đạt xuyên thủ tối đa 100% — thêm Phá Phòng không tăng sát thương.'
                        : result.nextPenTarget !== null &&
                            result.nextPenTarget < 1 &&
                            result.ppNeedForNextPen !== null
                          ? `Cần thêm ~${fmtNum(result.ppNeedForNextPen, 0)} Phá Phòng để lên xuyên thủ ${Math.round(result.nextPenTarget * 100)}% (còn thiếu ${fmtNum(result.remainDef, 0)} để đạt 100%).`
                          : `Còn thiếu ${fmtNum(result.remainDef, 0)} Phá Phòng để đạt xuyên thủ 100%.`}
                    </div>
                  </div>
                );
              })()}

              {/* Bar 2: Tỷ lệ Hội Tâm thực tế */}
              {(() => {
                const critPct = clamp(result.critRate * 100, 0, 100);
                const isCapped = result.critRate >= 1;
                const diff = result.effCrit - p.bossCritResist;
                const needMore =
                  result.critNeededForNext !== null
                    ? Math.max(0, result.critNeededForNext - result.effCrit)
                    : null;
                return (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: 'var(--text-2)' }}>
                        Hội Tâm / Kháng Hội Tâm Boss
                      </span>
                      <span className="font-extrabold" style={{ color: isCapped ? '#15803d' : '#6b21a8', fontVariantNumeric: 'tabular-nums' }}>
                        {fmtNum(result.effCrit, 0)} vs {fmtNum(p.bossCritResist, 0)} ({diff >= 0 ? `+${fmtNum(diff, 0)}` : fmtNum(diff, 0)})
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden border" style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}>
                      <motion.div
                        className="h-full rounded-full"
                        initial={false}
                        animate={{ width: `${critPct}%` }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                          background: isCapped
                            ? 'linear-gradient(90deg, #16a34a, #22c55e)'
                            : 'linear-gradient(90deg, #6b21a8, #a855f7)',
                        }}
                      />
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                      {isCapped
                        ? 'Đã đạt trần 100% Tỷ lệ Hội Tâm.'
                        : result.nextCritTarget !== null && needMore !== null
                          ? `Hiện đạt ${critPct.toFixed(2)}% — cần thêm khoảng ${fmtNum(needMore, 0)} Hội Tâm để lên ${Math.round(result.nextCritTarget * 100)}%.`
                          : `Hiện đạt ${critPct.toFixed(2)}% Tỷ lệ Hội Tâm.`}
                    </div>
                  </div>
                );
              })()}

              {/* Tác động của Boss lên sát thương của bạn */}
              {(() => {
                const restrainDiff = p.leaderRestrained - p.bossResist;
                return (
                  <div className="grid grid-cols-2 gap-2 pt-1.5">
                    <div
                      className="rounded-lg px-2.5 py-2 border text-center"
                      style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                        Boss giảm sát thương
                      </div>
                      <div className="text-sm font-extrabold mt-0.5" style={{ color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
                        {fmtNum(result.defenseReduction * 100, 2)}%
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                        Xuyên thủ {fmtNum(result.defensePenetrateRate * 100, 2)}%
                      </div>
                    </div>

                    <div
                      className="rounded-lg px-2.5 py-2 border text-center"
                      style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                        Khắc Chế − Chống Đỡ
                      </div>
                      <div
                        className="text-sm font-extrabold mt-0.5"
                        style={{ color: restrainDiff >= 0 ? '#15803d' : '#dc2626', fontVariantNumeric: 'tabular-nums' }}
                      >
                        {restrainDiff >= 0 ? '+' : ''}{fmtNum(restrainDiff, 0)}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                        Khắc Chế Thủ Lĩnh {fmtNum(p.leaderRestrained, 0)} vs Chống Đỡ Boss {fmtNum(p.bossResist, 0)}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Live Results */}
          <div
            className="rounded-xl p-4 border space-y-3 mt-4"
            style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                Sát thương kỳ vọng PVE
              </span>
              <span className="text-2xl font-extrabold" style={{ color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
                {fmtNum(result.finalDamage, 1)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                {
                  label: 'Xuyên thủ',
                  val: fmtPct(result.defensePenetrateRate),
                  color: '#1e40af',
                  tip:
                    result.remainDef > 0
                      ? `Tỷ lệ sát thương xuyên qua Phòng Ngự Boss (giới hạn từ 20% đến 100%). Đạt tối đa 100% khi Phá Phòng ≥ ${fmtNum(result.realDef, 0)} (hiện còn thiếu ${fmtNum(result.remainDef, 0)} Phá Phòng để xuyên thủ tối đa). Vượt quá mốc này không tăng thêm sát thương.`
                      : `Đã đạt xuyên thủ tối đa 100%! (Phòng Ngự thực của Boss: ${fmtNum(result.realDef, 0)}). Cộng thêm Phá Phòng vượt mốc này sẽ không tăng thêm sát thương.`,
                },
                {
                  label: 'Tỷ lệ Hội Tâm',
                  val: fmtPct(result.critRate),
                  color: '#6b21a8',
                  tip: 'Xác suất nổ Hội Tâm thực tế sau khi trừ Kháng Hội Tâm của Boss (giới hạn từ 5% đến 100%).',
                },
                {
                  label: 'Hệ số Bạo kích',
                  val: `×${result.critMultiplier.toFixed(3)}`,
                  color: '#b45309',
                  tip: 'Hệ số nhân sát thương kỳ vọng từ Hội Tâm = 1 + Tỷ lệ Hội Tâm × (Sát Thương Hội Tâm − 1).',
                },
                {
                  label: 'Hệ số cấp',
                  val: fmtNum(result.gradeCoeff, 0),
                  color: '#15803d',
                  tip: 'Điểm cộng thêm theo cấp độ nhân vật: 8 × (Cấp − 75) − 2.',
                },
              ].map(m => (
                <div
                  key={m.label}
                  className="rounded-lg p-2 border text-center"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
                >
                  <div className="text-xs font-semibold flex items-center justify-center gap-1" style={{ color: 'var(--text-3)' }}>
                    <span>{m.label}</span>
                    <HelpTooltip text={m.tip} />
                  </div>
                  <div className="text-base font-extrabold mt-0.5" style={{ color: m.color, fontVariantNumeric: 'tabular-nums' }}>
                    {m.val}
                  </div>
                </div>
              ))}
            </div>

            <SelectedInternalSummary
              selectedIds={extra.selectedInternalSkills}
              lingYunIds={extra.selectedLingYunSkills}
            />
          </div>
        </div>
      </div>

      {/* So sánh hiệu quả điểm thực tế & Chú thích dễ hiểu (PVE) */}
      <MarginalCompareBox
        deltas={compareDeltas}
        onDeltaChange={(key, val) => setCompareDeltas(prev => ({ ...prev, [key]: val }))}
        onReset={() => setCompareDeltas(DEFAULT_COMPARE_DELTAS)}
        items={result.marginal}
        targetName="Boss"
        realDef={result.realDef}
        defCoeffLabel="1.5 × 72^1.8"
      />

      {/* Collapsible Thuộc Tính Bổ Sung (PVE) */}
      <ExtraAttributesPanel
        mode="pve"
        extra={extra}
        setExtra={setExtra}
        showExtra={showExtra}
        setShowExtra={setShowExtra}
        selectedSchoolId={selectedSchoolId}
      />

      {/* Lợi ích đặc tính nội công & Lợi ích dòng nội công (PVE) */}
      <InternalSkillEarningsPanels
        mode="pve"
        selectedInternalIds={extra.selectedInternalSkills}
        selectedLingYunIds={extra.selectedLingYunSkills}
        baseDamage={result.finalDamage}
        calcDamageWithDelta={delta => {
          const gradeCoeff = 8 * (p.level - 75) - 2;
          const nAtkPct = appliedAtkPct + (delta.attackPct ?? 0);
          const nAtk = (p.attack + appliedAtkFlat + (delta.attackFlat ?? 0)) * (1 + nAtkPct / 100);
          const nIgnore = p.ignoreDefense + appliedIgnoreDefFlat + (delta.ignoreDefFlat ?? 0);
          const nCrit = (p.criticalStrike + appliedCritFlat + (delta.critFlat ?? 0)) * (1 + appliedCritPct / 100);
          const nCritRatePct = p.criticalStrikeRatePct + appliedCritRatePct + (delta.critRatePct ?? 0);
          const nCritHarm = p.criticalStrikeHarmPct + appliedCritDmgPct + (delta.critDmgPct ?? 0);
          const nLeaderPct = p.leaderRestrainedPct + appliedLeaderPct + (delta.leaderRestrainedPct ?? 0);
          const nBonusDmgPct = p.bonusDmgPct + appliedBonusDmgPct + (delta.bonusDmgPct ?? 0);
          const nSpeedPct = p.attackSpeedPct + appliedSpeedPct;

          const nRemainDef = Math.max(0, result.realDef - nIgnore);
          const nPen = 1 - Math.min(0.8, nRemainDef / (nRemainDef + PVE_DEF_COEFF));
          const nCritRate = clamp(
            1 / (1 + Math.exp(1 - (nCrit - p.bossCritResist) / PVE_CRIT_COEFF)) +
              nCritRatePct / 100,
            0.05,
            1
          );
          const nBase =
            (gradeCoeff + nAtk + p.leaderRestrained + p.skillEnhancement - p.bossResist) * nPen;
          const nCritMult = 1 + nCritRate * (nCritHarm / 100 - 1);
          return (
            Math.max(0, nBase) *
            nCritMult *
            (1 + nLeaderPct / 100) *
            (1 + nBonusDmgPct / 100) *
            (1 + (nSpeedPct / 100) * 0.5)
          );
        }}
      />

      {/* Formula Reference Card */}
      <div
        className="rounded-2xl border p-5 space-y-2.5 shadow-sm text-[13px] leading-relaxed"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'var(--text-3)' }}>
          Công thức PVE áp dụng
        </p>
        <div>• <strong>Hệ số cấp</strong> = <code>8 × (Cấp − 75) − 2</code></div>
        <div>• <strong>Phòng Ngự còn lại</strong> = <code>Phòng Ngự Boss × (1 − % Bỏ Qua) − Phá Phòng</code> <em>(nếu ra số âm thì tính là 0)</em></div>
        <div>• <strong>Tỷ lệ Xuyên Thủ</strong> = <code>1 − [Phòng Ngự còn lại ÷ (Phòng Ngự còn lại + 1.5 × 72^1.8)]</code> <em>(phần giảm sát thương tối đa 80%)</em></div>
        <div>• <strong>Tỷ lệ Hội Tâm</strong> = <code>Giới hạn 5%–100% của [1 ÷ (1 + e^(1 − (Hội Tâm − Kháng Hội Tâm) ÷ (0.6 × 72^1.8))) + % Hội Tâm thêm]</code></div>
        <div>• <strong>Sát thương cơ bản</strong> = <code>(Hệ số cấp + Tấn Công + Khắc Chế Thủ Lĩnh + Tăng Cường Kỹ Năng − Kháng Boss) × Tỷ lệ Xuyên Thủ</code></div>
        <div>• <strong>Sát thương kỳ vọng</strong> = <code>Sát thương cơ bản × (1 + Tỷ lệ Hội Tâm × (Sát Thương Hội Tâm − 1)) × (1 + % Khắc Chế) × (1 + % Tăng Sát Thương) × (1 + % Tốc Đánh × 0.5)</code></div>
        <div className="pt-2.5 mt-1 border-t text-xs flex flex-wrap gap-x-5 gap-y-1" style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}>
          <span><strong>e:</strong> hằng số toán học Euler (≈ <code>2.71828</code>), tạo đường cong tỷ lệ Hội Tâm mềm (tăng nhanh ở giữa, chậm dần gần 5% và 100%).</span>
          <span><strong>^:</strong> dấu lũy thừa / mũ (ví dụ <code>72^1.8</code> là 72 mũ 1.8 ≈ <code>2.204</code>).</span>
        </div>
      </div>
    </div>
  );
}

// ── Tab 3: Tính Sát Thương PVP (from nshm PVP engine) ────────────────────────
const DEFAULT_PVP = {
  level: 89,
  attack: 5800,
  ignoreDefense: 4600,
  criticalStrike: 3800,
  criticalStrikeRatePct: 0,
  criticalStrikeHarmPct: 165,
  schoolRestrained: 1200,
  schoolRestrainedPct: 12,
  skillEnhancement: 0,
  ignoreDefenseObjPct: 0,
  skillMagnificationPct: 100,
  skillBlockRatioPct: 50,
  // Đối thủ PVP
  targetDefense: 6200,
  targetCritResist: 2500,
  targetCritDmgResistPct: 0,
  targetSchoolResist: 900,
  targetSchoolResistPct: 8,
  targetSkillDmgReducePct: 0,
  targetHealth: 180000,
};

function PvpCalculatorTab() {
  const [cachedPvp] = useState(() =>
    readCache<{
      p?: Partial<typeof DEFAULT_PVP>;
      extra?: Partial<ExtraStats>;
      showExtra?: boolean;
      compareDeltas?: Partial<CompareDeltas>;
      selectedSchoolId?: string;
    }>(STORAGE_KEYS.pvp)
  );
  const [p, setP] = useState(() => ({ ...DEFAULT_PVP, ...(cachedPvp?.p ?? {}) }));
  const [extra, setExtra] = useState<ExtraStats>(() => ({ ...DEFAULT_EXTRA_PVP, ...(cachedPvp?.extra ?? {}) }));
  const [showExtra, setShowExtra] = useState(() =>
    typeof cachedPvp?.showExtra === 'boolean' ? cachedPvp.showExtra : true
  );
  const [compareDeltas, setCompareDeltas] = useState<CompareDeltas>(() => ({
    ...DEFAULT_COMPARE_DELTAS,
    ...(cachedPvp?.compareDeltas ?? {}),
  }));
  const [selectedSchoolId, setSelectedSchoolId] = useState(() =>
    typeof cachedPvp?.selectedSchoolId === 'string' ? cachedPvp.selectedSchoolId : 'none'
  );
  const [targetSchoolId, setTargetSchoolId] = useState('none');

  useEffect(() => {
    writeCache(STORAGE_KEYS.pvp, {
      p,
      extra,
      showExtra,
      compareDeltas,
      selectedSchoolId,
    });
  }, [p, extra, showExtra, compareDeltas, selectedSchoolId]);
  const set = <K extends keyof typeof DEFAULT_PVP>(k: K, v: number) =>
    setP(prev => ({ ...prev, [k]: v }));

  const schoolBuff = SCHOOL_PRESETS.find(s => s.id === selectedSchoolId) ?? SCHOOL_PRESETS[0];
  const extraBuff = useMemo(() => calcExtraBuffs(extra, selectedSchoolId, 'pvp'), [extra, selectedSchoolId]);

  const totalAtkPct = (schoolBuff.attackPct ?? 0) + extraBuff.attackPct;
  const totalCritPct = (schoolBuff.critPct ?? 0) + extraBuff.critPct;
  const totalBonusDmgPct = (schoolBuff.bonusDmgPct ?? 0) + extraBuff.bonusDmgPct;
  const totalSchoolRestrainedPct = extraBuff.schoolRestrainedPct;

  // Luôn dùng đúng chỉ số tổng kết cuối cùng trên bảng nhân vật; các badge chỉ hiển thị tham khảo
  const appliedAtkPct = 0;
  const appliedAtkFlat = 0;
  const appliedIgnoreDefFlat = 0;
  const appliedCritPct = 0;
  const appliedCritFlat = 0;
  const appliedCritRatePct = 0;
  const appliedCritDmgPct = 0;
  const appliedSchoolRestrainedPct = 0;
  const appliedIgnoreDefObjPct = p.ignoreDefenseObjPct;
  const appliedBonusDmgPct = 0;
  const appliedSpeedPct = 0;

  const result = useMemo(() => {
    const gradeCoeff = 8 * (p.level - 75) - 2;
    const effAttack = (p.attack + appliedAtkFlat) * (1 + appliedAtkPct / 100);
    const effIgnoreDef = p.ignoreDefense + appliedIgnoreDefFlat;
    const effCrit = (p.criticalStrike + appliedCritFlat) * (1 + appliedCritPct / 100);
    const effCritRatePct = p.criticalStrikeRatePct + appliedCritRatePct;
    const effCritHarm = p.criticalStrikeHarmPct + appliedCritDmgPct;
    const effSchoolRestrainedPct = p.schoolRestrainedPct + appliedSchoolRestrainedPct;
    const effIgnoreDefObjPct = appliedIgnoreDefObjPct;
    const effBonusDmgPct = appliedBonusDmgPct;
    const effSpeedPct = appliedSpeedPct;

    const realDef = p.targetDefense * (1 - effIgnoreDefObjPct / 100);
    const remainDef = Math.max(0, realDef - effIgnoreDef);
    const defenseReduction = Math.min(0.8, remainDef / (remainDef + PVP_DEF_COEFF));
    const defensePenetrateRate = 1 - defenseReduction;

    const critRate = clamp(
      1 / (1 + Math.exp(1 - (effCrit - p.targetCritResist) / PVP_CRIT_COEFF)) +
        effCritRatePct / 100,
      0.05,
      1
    );

    const schoolPct = clamp((effSchoolRestrainedPct - p.targetSchoolResistPct) / 100, -0.35, 0.30);
    const effectiveCritMult = Math.max(
      (effCritHarm - p.targetCritDmgResistPct) / 100,
      1.35
    );
    const dmgReduce = Math.max(0, p.targetSkillDmgReducePct / 100);

    const attackDamage =
      (gradeCoeff + effAttack + p.schoolRestrained - p.targetSchoolResist + p.skillEnhancement) *
      defensePenetrateRate;

    const d = Math.max(0, attackDamage) * (1 + schoolPct) * (1 - dmgReduce) * (1 + effBonusDmgPct / 100);
    const expectation = d * (1 + critRate * (effectiveCritMult - 1)) * (1 + (effSpeedPct / 100) * 0.5);
    const normalHit = d * (p.skillMagnificationPct / 100) * 0.5;
    const blockHit = normalHit * (1 - p.skillBlockRatioPct / 100);
    const critHit = normalHit * ((effCritHarm - p.targetCritDmgResistPct) / 100);
    const survivability = expectation > 0 ? p.targetHealth / (expectation * 0.5) : 0;

    const calcPvpGain = (dAtk: number, dIgnore: number, dCrit: number, dSchool: number, dSchoolPct = 0) => {
      if (expectation <= 0) return 0;
      const nAtk = (p.attack + dAtk + appliedAtkFlat) * (1 + appliedAtkPct / 100);
      const nIgnore = p.ignoreDefense + dIgnore + appliedIgnoreDefFlat;
      const nCrit = (p.criticalStrike + dCrit + appliedCritFlat) * (1 + appliedCritPct / 100);
      const nRemainDef = Math.max(0, realDef - nIgnore);
      const nPen = 1 - Math.min(0.8, nRemainDef / (nRemainDef + PVP_DEF_COEFF));
      const nCritRate = clamp(
        1 / (1 + Math.exp(1 - (nCrit - p.targetCritResist) / PVP_CRIT_COEFF)) +
          effCritRatePct / 100,
        0.05,
        1
      );
      const nSchoolPct = clamp((effSchoolRestrainedPct + dSchoolPct - p.targetSchoolResistPct) / 100, -0.35, 0.30);
      const nAtkDmg =
        (gradeCoeff + nAtk + (p.schoolRestrained + dSchool) - p.targetSchoolResist + p.skillEnhancement) *
        nPen;
      const nD = Math.max(0, nAtkDmg) * (1 + nSchoolPct) * (1 - dmgReduce) * (1 + effBonusDmgPct / 100);
      const nExp = nD * (1 + nCritRate * (effectiveCritMult - 1)) * (1 + (effSpeedPct / 100) * 0.5);
      return (nExp / expectation - 1) * 100;
    };

    const marginal: MarginalGainItem[] = [
      { key: 'atk', label: 'Tấn Công', delta: compareDeltas.atk, gainPct: calcPvpGain(compareDeltas.atk, 0, 0, 0, 0), color: '#dc2626', note: appliedAtkPct ? `đã nhân +${fmtNum(appliedAtkPct, 1)}%` : undefined },
      { key: 'pp', label: 'Phá Phòng', delta: compareDeltas.pp, gainPct: calcPvpGain(0, compareDeltas.pp, 0, 0, 0), color: '#1e40af', note: remainDef <= 0 ? 'đã chạm trần 100%' : undefined },
      { key: 'crit', label: 'Hội Tâm', delta: compareDeltas.crit, gainPct: calcPvpGain(0, 0, compareDeltas.crit, 0, 0), color: '#6b21a8', note: critRate >= 1 ? 'đã chạm trần 100%' : undefined },
      { key: 'restrain', label: 'Khắc Chế Lưu Phái', delta: compareDeltas.restrain, gainPct: calcPvpGain(0, 0, 0, compareDeltas.restrain, 0), color: '#15803d', note: undefined },
      { key: 'restrainPct', label: 'Khắc Chế Lưu Phái %', delta: compareDeltas.restrainPct, gainPct: calcPvpGain(0, 0, 0, 0, compareDeltas.restrainPct), color: '#b45309', isPct: true, note: schoolPct >= 0.30 ? 'đã chạm trần +30%' : 'theo % Khắc Chế Lưu Phái' },
    ];

    return {
      gradeCoeff,
      realDef,
      remainDef,
      defensePenetrateRate,
      critRate,
      schoolPct,
      effectiveCritMult,
      expectation,
      blockHit,
      normalHit,
      critHit,
      survivability,
      marginal,
    };
  }, [p, schoolBuff, extraBuff, appliedAtkPct, appliedAtkFlat, appliedIgnoreDefFlat, appliedCritPct, appliedCritFlat, appliedCritRatePct, appliedCritDmgPct, appliedSchoolRestrainedPct, appliedIgnoreDefObjPct, appliedBonusDmgPct, appliedSpeedPct, compareDeltas]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bên công */}
        <div
          className="rounded-2xl border p-5 space-y-4 shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Swords size={15} style={{ color: '#dc2626' }} />
              <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
                Chỉ số bên tấn công (PVP)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ImportExportButtons
                filename={`nth-pvp-${selectedSchoolId || 'build'}.json`}
                getData={() => ({
                  version: 1,
                  mode: 'pvp',
                  p,
                  extra,
                  selectedSchoolId,
                  compareDeltas,
                })}
                onImport={data => {
                  if (data.p && typeof data.p === 'object') {
                    setP(prev => ({ ...prev, ...(data.p as Partial<typeof DEFAULT_PVP>) }));
                  }
                  if (data.extra && typeof data.extra === 'object') {
                    setExtra(prev => ({ ...prev, ...(data.extra as Partial<ExtraStats>) }));
                  }
                  if (typeof data.selectedSchoolId === 'string') setSelectedSchoolId(data.selectedSchoolId);
                  if (data.compareDeltas && typeof data.compareDeltas === 'object') {
                    setCompareDeltas(prev => ({ ...prev, ...(data.compareDeltas as Partial<CompareDeltas>) }));
                  }
                }}
              />
              <button
                type="button"
                onClick={() => { setP(DEFAULT_PVP); setExtra(DEFAULT_EXTRA_PVP); setSelectedSchoolId('none'); setTargetSchoolId('none'); setCompareDeltas(DEFAULT_COMPARE_DELTAS); }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
              >
                <RotateCcw size={11} /> Mặc định
              </button>
            </div>
          </div>
          <FinalStatsNote />
          <SchoolTransferRow
            fromSchoolId={selectedSchoolId}
            toSchoolId={targetSchoolId}
            onFromChange={setSelectedSchoolId}
            onToChange={setTargetSchoolId}
            attack={p.attack}
            criticalStrike={p.criticalStrike}
            {...(() => {
              const toSchool = SCHOOL_PRESETS.find(s => s.id === targetSchoolId) ?? SCHOOL_PRESETS[0];
              if (toSchool.id === 'none' || toSchool.id === selectedSchoolId) {
                return {
                  transfer: null,
                  currentDamage: result.expectation,
                  previewDamage: null,
                  onApply: () => {},
                };
              }
              const transfer = calcSchoolTransfer(p, schoolBuff, toSchool, false);
              const gradeCoeff = 8 * (p.level - 75) - 2;
              const nRealDef = p.targetDefense * (1 - transfer.ignoreDefenseObjPct / 100);
              const nRemainDef = Math.max(0, nRealDef - p.ignoreDefense);
              const nPen = 1 - Math.min(0.8, nRemainDef / (nRemainDef + PVP_DEF_COEFF));
              const nCritRate = clamp(
                1 / (1 + Math.exp(1 - (transfer.criticalStrike - p.targetCritResist) / PVP_CRIT_COEFF)) +
                  p.criticalStrikeRatePct / 100,
                0.05,
                1
              );
              const nSchoolPct = clamp((p.schoolRestrainedPct - p.targetSchoolResistPct) / 100, -0.35, 0.30);
              const nCritMult = Math.max((p.criticalStrikeHarmPct - p.targetCritDmgResistPct) / 100, 1.35);
              const dmgReduce = Math.max(0, p.targetSkillDmgReducePct / 100);
              const nAtkDmg =
                (gradeCoeff + transfer.attack + p.schoolRestrained - p.targetSchoolResist + p.skillEnhancement) *
                nPen;
              const nD = Math.max(0, nAtkDmg) * (1 + nSchoolPct) * (1 - dmgReduce);
              const nExp = nD * (1 + nCritRate * (nCritMult - 1));
              return {
                transfer,
                currentDamage: result.expectation,
                previewDamage: nExp,
                onApply: () => {
                  setP(prev => ({
                    ...prev,
                    attack: transfer.attack,
                    criticalStrike: transfer.criticalStrike,
                    ignoreDefenseObjPct: transfer.ignoreDefenseObjPct,
                  }));
                  setSelectedSchoolId(toSchool.id);
                  setTargetSchoolId('none');
                },
              };
            })()}
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumField label="Cấp độ" value={p.level} onChange={v => set('level', v)} />
            <NumField
              label="Tấn Công"
              value={p.attack}
              onChange={v => set('attack', v)}
              accent="#dc2626"
              bonusText={totalAtkPct ? formatSignedPct(totalAtkPct) : undefined}
              bonusLines={buildPctBreakdownLines(
                'Tấn Công',
                totalAtkPct,
                [
                  ...(schoolBuff.attackPct ? [{ label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.attackPct }] : []),
                  ...extraBuff.sources.attackPct,
                ],
                p.attack
              )}
            />
            <NumField label="Phá Phòng" value={p.ignoreDefense} onChange={v => set('ignoreDefense', v)} accent="#1e40af" bonusText={extraBuff.ignoreDefFlat ? `${extraBuff.ignoreDefFlat > 0 ? '+' : ''}${fmtNum(extraBuff.ignoreDefFlat, 0)}` : undefined} />
            <NumField
              label="Hội Tâm"
              value={p.criticalStrike}
              onChange={v => set('criticalStrike', v)}
              accent="#6b21a8"
              bonusText={totalCritPct ? formatSignedPct(totalCritPct) : extraBuff.critFlat ? `${extraBuff.critFlat > 0 ? '+' : ''}${fmtNum(extraBuff.critFlat, 0)}` : undefined}
              bonusLines={
                totalCritPct
                  ? buildPctBreakdownLines(
                      'Hội Tâm',
                      totalCritPct,
                      [
                        ...(schoolBuff.critPct ? [{ label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.critPct }] : []),
                        ...extraBuff.sources.critPct,
                      ],
                      p.criticalStrike
                    )
                  : undefined
              }
            />
            <NumField
              label="Tỷ lệ Hội Tâm thêm"
              value={p.criticalStrikeRatePct}
              onChange={v => set('criticalStrikeRatePct', v)}
              suffix="%"
              bonusText={extraBuff.critRatePct ? formatSignedPct(extraBuff.critRatePct) : undefined}
              bonusLines={buildPctBreakdownLines('Tỷ lệ Hội Tâm thêm', extraBuff.critRatePct, extraBuff.sources.critRatePct)}
            />
            <NumField
              label="Sát Thương Hội Tâm"
              value={p.criticalStrikeHarmPct}
              onChange={v => set('criticalStrikeHarmPct', v)}
              suffix="%"
              bonusText={extraBuff.critDmgPct ? formatSignedPct(extraBuff.critDmgPct) : undefined}
              bonusLines={buildPctBreakdownLines('Sát Thương Hội Tâm', extraBuff.critDmgPct, extraBuff.sources.critDmgPct)}
            />
            <NumField label="Khắc Chế Lưu Phái" value={p.schoolRestrained} onChange={v => set('schoolRestrained', v)} />
            <NumField
              label="Khắc Chế Lưu Phái %"
              value={p.schoolRestrainedPct}
              onChange={v => set('schoolRestrainedPct', v)}
              suffix="%"
              bonusText={totalSchoolRestrainedPct ? formatSignedPct(totalSchoolRestrainedPct) : undefined}
              bonusLines={buildPctBreakdownLines('Khắc Chế Lưu Phái %', totalSchoolRestrainedPct, extraBuff.sources.schoolRestrainedPct)}
            />
            <NumField
              label="Bỏ Qua Phòng Ngự %"
              value={p.ignoreDefenseObjPct}
              onChange={v => set('ignoreDefenseObjPct', v)}
              suffix="%"
              bonusText={schoolBuff.ignoreDefObjPct ? formatSignedPct(schoolBuff.ignoreDefObjPct) : undefined}
              bonusLines={
                schoolBuff.ignoreDefObjPct
                  ? buildPctBreakdownLines(
                      'Bỏ Qua Phòng Ngự %',
                      schoolBuff.ignoreDefObjPct,
                      [{ label: `Môn phái (${schoolBuff.label})`, value: schoolBuff.ignoreDefObjPct }],
                      p.targetDefense
                    )
                  : undefined
              }
            />
            <NumField label="Hệ số kỹ năng %" value={p.skillMagnificationPct} onChange={v => set('skillMagnificationPct', v)} suffix="%" />
            <NumField label="Tỷ lệ Đỡ kỹ năng %" value={p.skillBlockRatioPct} onChange={v => set('skillBlockRatioPct', v)} suffix="%" />
          </div>
          {(totalBonusDmgPct !== 0 || extraBuff.soilDmgReducePct > 0) && (
            <div className="space-y-1.5">
              {totalBonusDmgPct !== 0 && (
                <div
                  className="text-xs font-semibold px-3 py-2 rounded-lg border"
                  style={{
                    backgroundColor: totalBonusDmgPct > 0 ? 'rgba(22,163,74,0.08)' : 'rgba(220,38,38,0.08)',
                    borderColor: totalBonusDmgPct > 0 ? 'rgba(22,163,74,0.30)' : 'rgba(220,38,38,0.30)',
                    color: totalBonusDmgPct > 0 ? '#15803d' : '#dc2626',
                  }}
                >
                  Tổng Tăng Sát Thương từ môn phái &amp; thuộc tính bổ sung: <strong>{formatSignedPct(totalBonusDmgPct)}</strong>
                </div>
              )}
              {extraBuff.soilDmgReducePct > 0 && (
                <div
                  className="text-xs font-semibold px-3 py-2 rounded-lg border"
                  style={{
                    backgroundColor: 'rgba(133,77,14,0.08)',
                    borderColor: 'rgba(133,77,14,0.30)',
                    color: '#854d0e',
                  }}
                >
                  Chu Thiên Thổ (bản thân): <strong>+{extraBuff.soilDmgReducePct}% Giảm Sát Thương</strong>, <strong>+{extraBuff.soilHealthPct}% Khí Huyết tối đa</strong>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bên thủ */}
        <div
          className="rounded-2xl border p-5 space-y-4 shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <Shield size={15} style={{ color: '#1e40af' }} />
            <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
              Chỉ số đối thủ (PVP)
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumField label="Phòng Ngự địch" value={p.targetDefense} onChange={v => set('targetDefense', v)} accent="#1e40af" />
            <NumField label="Kháng Hội Tâm địch" value={p.targetCritResist} onChange={v => set('targetCritResist', v)} />
            <NumField label="Kháng ST Hội Tâm %" value={p.targetCritDmgResistPct} onChange={v => set('targetCritDmgResistPct', v)} suffix="%" />
            <NumField label="Chống Đỡ Lưu Phái" value={p.targetSchoolResist} onChange={v => set('targetSchoolResist', v)} />
            <NumField label="Chống Đỡ Lưu Phái %" value={p.targetSchoolResistPct} onChange={v => set('targetSchoolResistPct', v)} suffix="%" />
            <NumField label="Giảm ST Kỹ Năng %" value={p.targetSkillDmgReducePct} onChange={v => set('targetSkillDmgReducePct', v)} suffix="%" />
            <NumField label="Khí Huyết địch" value={p.targetHealth} onChange={v => set('targetHealth', v)} accent="#15803d" />
          </div>

          {/* 3-tier hit damage + expectation */}
          <div
            className="rounded-xl p-4 border space-y-3"
            style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                Sát thương kỳ vọng PVP
              </span>
              <span className="text-2xl font-extrabold" style={{ color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
                {fmtNum(result.expectation, 1)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  label: 'Đòn bị Đỡ',
                  val: fmtNum(result.blockHit, 0),
                  color: '#64748b',
                  tip: 'Sát thương khi đối thủ đỡ được chiêu (mặc định giảm theo % Tỷ lệ Đỡ kỹ năng). Công thức: Đòn thường × (1 − % Tỷ lệ Đỡ).',
                },
                {
                  label: 'Đòn thường',
                  val: fmtNum(result.normalHit, 0),
                  color: '#1e40af',
                  tip: 'Sát thương bình thường khi chiêu đánh trúng mà không bị đỡ và không bạo kích. Hệ số 0.5 là mức cân bằng PVP.',
                },
                {
                  label: 'Đòn Bạo kích',
                  val: fmtNum(result.critHit, 0),
                  color: '#dc2626',
                  tip: 'Sát thương khi chiêu nổ Hội Tâm (chí mạng): Đòn thường × (Sát Thương Hội Tâm − Kháng Sát Thương Hội Tâm).',
                },
              ].map(m => (
                <div
                  key={m.label}
                  className="rounded-lg p-2.5 border text-center"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
                >
                  <div className="text-xs font-semibold flex items-center justify-center gap-1" style={{ color: 'var(--text-3)' }}>
                    <span>{m.label}</span>
                    <HelpTooltip text={m.tip} />
                  </div>
                  <div className="text-lg font-extrabold mt-0.5" style={{ color: m.color, fontVariantNumeric: 'tabular-nums' }}>
                    {m.val}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-x-3 gap-y-1.5 text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--text-2)' }}>
              <span className="inline-flex items-center gap-1">
                Xuyên thủ: <strong style={{ color: '#1e40af' }}>{fmtPct(result.defensePenetrateRate)}</strong>
                <HelpTooltip text="Tỷ lệ sát thương xuyên qua Phòng Ngự địch sau khi trừ Phá Phòng (tối thiểu 20%, vì Phòng Ngự giảm tối đa 80%)." />
              </span>
              <span className="inline-flex items-center gap-1">
                Tỷ lệ Hội Tâm: <strong style={{ color: '#6b21a8' }}>{fmtPct(result.critRate)}</strong>
                <HelpTooltip text="Xác suất nổ Hội Tâm (chí mạng) thực tế sau khi trừ Kháng Hội Tâm của đối thủ (giới hạn từ 5% đến 100%)." />
              </span>
              <span className="inline-flex items-center gap-1">
                Khắc chế ròng: <strong style={{ color: '#b45309' }}>{fmtPct(result.schoolPct)}</strong>
                <HelpTooltip text="Phần chênh lệch thực tế = % Khắc Chế Lưu Phái của bạn − % Chống Đỡ Lưu Phái của địch (giới hạn từ −35% đến +30%)." />
              </span>
              <span className="inline-flex items-center gap-1">
                Sinh tồn địch: <strong style={{ color: '#15803d' }}>{fmtNum(result.survivability, 1)}</strong>
                <HelpTooltip text="Điểm sinh tồn (độ trâu) tương đối của đối thủ: Khí Huyết địch / (Sát thương kỳ vọng × 0.5). Số càng cao càng chịu đòn lâu." />
              </span>
            </div>

            <SelectedInternalSummary
              selectedIds={extra.selectedInternalSkills}
              lingYunIds={extra.selectedLingYunSkills}
            />
          </div>
        </div>
      </div>

      {/* So sánh hiệu quả điểm thực tế & Chú thích dễ hiểu (PVP) */}
      <MarginalCompareBox
        deltas={compareDeltas}
        onDeltaChange={(key, val) => setCompareDeltas(prev => ({ ...prev, [key]: val }))}
        onReset={() => setCompareDeltas(DEFAULT_COMPARE_DELTAS)}
        items={result.marginal}
        targetName="đối thủ"
        realDef={result.realDef}
        defCoeffLabel="1.5 × 66^1.8"
      />

      {/* Collapsible Thuộc Tính Bổ Sung (PVP) */}
      <ExtraAttributesPanel
        mode="pvp"
        extra={extra}
        setExtra={setExtra}
        showExtra={showExtra}
        setShowExtra={setShowExtra}
        selectedSchoolId={selectedSchoolId}
      />

      {/* Lợi ích đặc tính nội công & Lợi ích dòng nội công (PVP) */}
      <InternalSkillEarningsPanels
        mode="pvp"
        selectedInternalIds={extra.selectedInternalSkills}
        selectedLingYunIds={extra.selectedLingYunSkills}
        baseDamage={result.expectation}
        calcDamageWithDelta={delta => {
          const gradeCoeff = 8 * (p.level - 75) - 2;
          const nAtkPct = appliedAtkPct + (delta.attackPct ?? 0);
          const nAtk = (p.attack + appliedAtkFlat + (delta.attackFlat ?? 0)) * (1 + nAtkPct / 100);
          const nIgnore = p.ignoreDefense + appliedIgnoreDefFlat + (delta.ignoreDefFlat ?? 0);
          const nCrit = (p.criticalStrike + appliedCritFlat + (delta.critFlat ?? 0)) * (1 + appliedCritPct / 100);
          const nCritRatePct = p.criticalStrikeRatePct + appliedCritRatePct + (delta.critRatePct ?? 0);
          const nCritHarm = p.criticalStrikeHarmPct + appliedCritDmgPct + (delta.critDmgPct ?? 0);
          const nSchoolRestrainedPct = p.schoolRestrainedPct + appliedSchoolRestrainedPct + (delta.schoolRestrainedPct ?? 0);
          const nBonusDmgPct = appliedBonusDmgPct + (delta.bonusDmgPct ?? 0);
          const nSpeedPct = appliedSpeedPct;

          const nRemainDef = Math.max(0, result.realDef - nIgnore);
          const nPen = 1 - Math.min(0.8, nRemainDef / (nRemainDef + PVP_DEF_COEFF));
          const nCritRate = clamp(
            1 / (1 + Math.exp(1 - (nCrit - p.targetCritResist) / PVP_CRIT_COEFF)) +
              nCritRatePct / 100,
            0.05,
            1
          );
          const nSchoolPct = clamp((nSchoolRestrainedPct - p.targetSchoolResistPct) / 100, -0.35, 0.30);
          const nCritMult = Math.max((nCritHarm - p.targetCritDmgResistPct) / 100, 1.35);
          const dmgReduce = Math.max(0, p.targetSkillDmgReducePct / 100);
          const nAtkDmg =
            (gradeCoeff + nAtk + p.schoolRestrained - p.targetSchoolResist + p.skillEnhancement) * nPen;
          const nD = Math.max(0, nAtkDmg) * (1 + nSchoolPct) * (1 - dmgReduce) * (1 + nBonusDmgPct / 100);
          return nD * (1 + nCritRate * (nCritMult - 1)) * (1 + (nSpeedPct / 100) * 0.5);
        }}
      />

      {/* Formula Reference Card */}
      <div
        className="rounded-2xl border p-5 space-y-2.5 shadow-sm text-[13px] leading-relaxed"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'var(--text-3)' }}>
          Công thức PVP áp dụng
        </p>
        <div>• <strong>Tỷ lệ Xuyên Thủ PVP</strong> = <code>1 − [Phòng Ngự còn lại ÷ (Phòng Ngự còn lại + 1.5 × 66^1.8)]</code> <em>(phần giảm sát thương tối đa 80%)</em></div>
        <div>• <strong>Tỷ lệ Hội Tâm PVP</strong> = <code>Giới hạn 5%–100% của [1 ÷ (1 + e^(1 − (Hội Tâm − Kháng Hội Tâm) ÷ (0.6 × 66^1.8))) + % Hội Tâm thêm]</code></div>
        <div>• <strong>% Khắc chế lưu phái ròng</strong> = <code>Giới hạn −35% đến +30% của (% Khắc chế lưu phái − % Chống đỡ lưu phái)</code></div>
        <div>• <strong>Hệ số Sát Thương Hội Tâm hiệu dụng</strong> = <code>Sát Thương Hội Tâm − Kháng Sát Thương Hội Tâm</code> <em>(thấp nhất là 135%)</em></div>
        <div>• <strong>3 mức sát thương kỹ năng</strong>: Đòn thường = <code>Sát thương sau xuyên thủ, khắc chế &amp; giảm sát thương địch × (Hệ số kỹ năng ÷ 100) × 0.5</code>; Đòn bị Đỡ = <code>Đòn thường × (1 − % Tỷ lệ đỡ)</code>; Đòn Bạo kích = <code>Đòn thường × (Sát Thương Hội Tâm − Kháng Sát Thương Hội Tâm)</code></div>
        <div className="pt-2.5 mt-1 border-t text-xs flex flex-wrap gap-x-5 gap-y-1" style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}>
          <span><strong>e:</strong> hằng số toán học Euler (≈ <code>2.71828</code>), tạo đường cong tỷ lệ Hội Tâm mềm (tăng nhanh ở giữa, chậm dần gần 5% và 100%).</span>
          <span><strong>^:</strong> dấu lũy thừa / mũ (ví dụ <code>66^1.8</code> là 66 mũ 1.8 ≈ <code>1.887</code>).</span>
        </div>
      </div>
    </div>
  );
}

// ── Hover / Tap Tooltip Helper (portal-based, centered & never clipped) ──────
function HelpTooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    arrowLeft: number;
    placement: 'top' | 'bottom';
  }>({ left: 0, top: 0, arrowLeft: 0, placement: 'top' });

  const WIDTH = 280;
  const GAP = 9;
  const MARGIN = 12;

  const updatePos = () => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      MARGIN,
      Math.min(window.innerWidth - WIDTH - MARGIN, centerX - WIDTH / 2)
    );
    const arrowLeft = Math.max(14, Math.min(WIDTH - 14, centerX - clampedLeft));
    const showBelow = rect.top < 120;

    setPos({
      left: clampedLeft,
      top: showBelow ? rect.bottom + GAP : rect.top - GAP,
      arrowLeft,
      placement: showBelow ? 'bottom' : 'top',
    });
  };

  const handleOpen = () => {
    updatePos();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => setOpen(false);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  return (
    <span
      className="relative inline-flex items-center shrink-0"
      onMouseEnter={handleOpen}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={btnRef}
        type="button"
        onClick={e => {
          e.stopPropagation();
          if (open) setOpen(false);
          else handleOpen();
        }}
        onFocus={handleOpen}
        onBlur={() => setOpen(false)}
        aria-label="Giải thích công thức"
        className="inline-flex items-center justify-center rounded-full cursor-pointer transition-opacity hover:opacity-100 opacity-65"
        style={{ color: 'var(--text-2)' }}
      >
        <HelpCircle size={13} />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div
                style={{
                  position: 'fixed',
                  left: pos.left,
                  top: pos.top,
                  width: WIDTH,
                  transform: pos.placement === 'top' ? 'translateY(-100%)' : 'none',
                  zIndex: 9999,
                  pointerEvents: 'none',
                }}
              >
                <motion.div
                  initial={{ opacity: 0, y: pos.placement === 'top' ? 5 : -5, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: pos.placement === 'top' ? 5 : -5, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="relative rounded-xl border p-3 text-xs font-normal leading-relaxed whitespace-normal text-left"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-1)',
                    boxShadow: '0 12px 28px rgba(0,0,0,0.16)',
                  }}
                >
                  {text}
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: pos.arrowLeft,
                      width: 8,
                      height: 8,
                      backgroundColor: 'var(--bg-card)',
                      transform: 'translateX(-50%) rotate(45deg)',
                      ...(pos.placement === 'top'
                        ? {
                            bottom: -5,
                            borderRight: '1px solid var(--border-strong)',
                            borderBottom: '1px solid var(--border-strong)',
                          }
                        : {
                            top: -5,
                            borderLeft: '1px solid var(--border-strong)',
                            borderTop: '1px solid var(--border-strong)',
                          }),
                    }}
                  />
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </span>
  );
}

// ── Tab 4: Tổng Hợp Tất Cả Công Thức ─────────────────────────────────────────
const FORMULA_SECTIONS: Array<{
  title: string;
  color: string;
  bg: string;
  border: string;
  items: Array<{ name: string; formula: string; note?: string; tooltip?: string }>;
}> = [
  {
    title: '1. Quy Đổi 5 Thuộc Tính Cơ Bản',
    color: '#b91c1c',
    bg: 'rgba(239,68,68,0.06)',
    border: 'rgba(239,68,68,0.22)',
    items: [
      { name: 'Sức Mạnh / Khí Hải', formula: '1 điểm = +2.5 Tấn Công, +1 Phá Phòng' },
      { name: 'Căn Cốt', formula: '1 điểm = +115 Khí Huyết tối đa, +1.0 Tấn Công, +0.25 Hồi Khí Huyết', note: 'Trong bản PVP cũ của trang nguồn dùng +70 Khí Huyết / điểm.' },
      { name: 'Thân Pháp', formula: '1 điểm = +6 Hội Tâm, +2 Kháng Hội Tâm' },
      { name: 'Sức Bền', formula: '1 điểm = +2.75 Phòng Ngự, +1.0 Tấn Công' },
      {
        name: 'Tấn Công cuối (khi có buff %)',
        formula: '(Tấn Công gốc / (1 + % tĩnh) + Tấn Công thêm) × (1 + % tĩnh + % thêm)',
        note: '% tĩnh là % sẵn có trên trang bị/bảng thuộc tính; % thêm là % tăng từ buff hoặc kỹ năng mới.',
        tooltip: 'Game cộng các nguồn % Tấn Công theo kiểu cộng dồn chứ không nhân chồng lên nhau, nên khi tính toán phải tách phần % có sẵn ra trước rồi mới cộng thêm.',
      },
      {
        name: 'Hội Tâm cuối (khi có buff %)',
        formula: '(Hội Tâm gốc / (1 + % tĩnh) + Hội Tâm thêm) × (1 + % tĩnh + % thêm)',
        note: 'Cách tách % tĩnh và % thêm giống Tấn Công cuối.',
      },
      { name: 'Phá Phòng cuối (khi có buff %)', formula: '(Phá Phòng gốc + Phá Phòng thêm) × (1 + % Phá Phòng thêm)' },
      { name: 'Trung bình dao động Công (Min / Max)', formula: 'Công nhỏ nhất × 0.5 + Công lớn nhất × 0.5' },
    ],
  },
  {
    title: '2. Hệ Số Cấp Độ & Phòng Ngự Mục Tiêu',
    color: '#1e40af',
    bg: 'rgba(59,130,246,0.06)',
    border: 'rgba(59,130,246,0.22)',
    items: [
      { name: 'Hệ số cấp độ', formula: '8 × (Cấp − 75) − 2', note: 'Ví dụ: Cấp 89 cho hệ số 110 (được cộng thẳng vào sát thương gốc trước khi xuyên thủ).' },
      { name: 'Hệ số Phòng Ngự (PVE)', formula: '1.5 × 72^1.8 ≈ 3,310.7', tooltip: 'Hằng số của game dùng để quy đổi điểm Phòng Ngự còn lại thành % giảm sát thương trong phó bản (PVE).' },
      { name: 'Hệ số Phòng Ngự (PVP)', formula: '1.5 × 66^1.8 ≈ 2,828.2', tooltip: 'Hằng số của game dùng để quy đổi điểm Phòng Ngự còn lại thành % giảm sát thương khi đánh nhau giữa người chơi (PVP).' },
      { name: 'Hệ số Kháng Hội Tâm (PVE)', formula: '0.6 × 72^1.8 ≈ 1,324.3' },
      { name: 'Hệ số Kháng Hội Tâm (PVP)', formula: '0.6 × 66^1.8 ≈ 1,131.3' },
      { name: 'Phòng Ngự thực tế của mục tiêu', formula: 'Phòng Ngự mục tiêu × (1 − % Bỏ qua phòng ngự)' },
      { name: 'Phòng Ngự còn lại sau Phá Phòng', formula: 'max(0, Phòng Ngự thực tế − Phá Phòng)', note: 'Nếu Phá Phòng cao hơn Phòng Ngự thực tế thì kết quả chỉ tính bằng 0 (không âm).' },
      {
        name: 'Tỷ lệ Xuyên Thủ',
        formula: '1 − min(0.8, Phòng Ngự còn lại / (Phòng Ngự còn lại + Hệ số Phòng Ngự))',
        note: 'Mức giảm sát thương nhờ Phòng Ngự tối đa là 80%, nên Tỷ lệ Xuyên Thủ tối thiểu luôn là 20%.',
      },
    ],
  },
  {
    title: '3. Tỷ Lệ Hội Tâm (Bạo Kích)',
    color: '#6b21a8',
    bg: 'rgba(168,85,247,0.06)',
    border: 'rgba(168,85,247,0.22)',
    items: [
      {
        name: 'Tỷ lệ Hội Tâm thực tế',
        formula: 'Giới hạn 5%–100% của [1 / (1 + e^(1 − (Hội Tâm − Kháng Hội Tâm) / Hệ số Kháng Hội Tâm)) + % Hội Tâm thêm]',
        note: 'Trong đó e ≈ 2.71828 là hằng số toán học (hàm mũ exp). Tỷ lệ ra bạo kích luôn bị kẹp trong khoảng từ 5% đến 100%.',
        tooltip: 'Đây là đường cong chữ S (sigmoid): khi Hội Tâm càng cao hơn Kháng Hội Tâm của địch thì tỷ lệ bạo kích tăng nhanh rồi chậm dần về sát 100%.',
      },
      {
        name: 'Hệ số Bạo kích kỳ vọng',
        formula: '1 + Tỷ lệ Hội Tâm × (Sát Thương Hội Tâm − 1)',
        note: 'Ví dụ: 50% Hội Tâm và 158% (1.58) ST Hội Tâm → 1 + 0.5 × 0.58 = ×1.29 sát thương trung bình.',
      },
      {
        name: 'Sát Thương Hội Tâm hiệu dụng (PVP)',
        formula: 'max(Sát Thương Hội Tâm − Kháng Sát Thương Hội Tâm địch, 135%)',
        note: 'Dù địch kháng cao đến đâu thì bạo kích trong PVP vẫn luôn đạt ít nhất 135%.',
      },
    ],
  },
  {
    title: '4. Sát Thương PVE (Phó Bản)',
    color: '#15803d',
    bg: 'rgba(34,197,94,0.06)',
    border: 'rgba(34,197,94,0.22)',
    items: [
      {
        name: 'Sát thương cơ bản PVE',
        formula: '(Hệ số cấp + Tấn Công + Khắc Chế Thủ Lĩnh + Tăng Cường Kỹ Năng − Kháng Boss) × Tỷ lệ Xuyên Thủ',
      },
      {
        name: 'Sát thương kỳ vọng PVE',
        formula: 'Sát thương cơ bản × Hệ số Bạo kích × Tích các khu (1 + % Tăng ST) × (1 + % Tốc Đánh × 0.5) × (1 + Tỷ trọng đặc biệt)',
        note: 'Các khu nhân riêng biệt gồm: Tăng ST thường, Nội Công, Vô Vận, Trang Bị, Khác, Điều kiện 1 & 2, % Khắc chế thủ lĩnh, Khu kỹ năng cộng dồn, Địch dễ bị thương.',
        tooltip: 'Mỗi khu nhân là một ngoặc riêng nên tăng đều nhiều khu thường hiệu quả hơn dồn hết vào 1 khu.',
      },
      {
        name: 'Boss mẫu: Kỳ Mộng Nguyệt Kiến Lĩnh - Anh Hùng',
        formula: 'Kháng: 1,727  |  Phòng Ngự: 8,815  |  Kháng Hội Tâm: 3,085',
      },
    ],
  },
  {
    title: '5. Sát Thương & Sinh Tồn PVP',
    color: '#854d0e',
    bg: 'rgba(234,179,8,0.08)',
    border: 'rgba(234,179,8,0.26)',
    items: [
      {
        name: '% Khắc chế lưu phái ròng',
        formula: 'Giới hạn trong khoảng [−35%, +30%] của (% Khắc chế lưu phái − % Chống đỡ lưu phái)',
        note: 'Tức là chênh lệch khắc chế tối đa chỉ được cộng +30% hoặc trừ −35% sát thương.',
      },
      {
        name: 'Sát thương cơ bản PVP',
        formula: '(Hệ số cấp + Tấn Công + Khắc chế lưu phái − Chống đỡ lưu phái + Tăng Cường Kỹ Năng) × Tỷ lệ Xuyên Thủ',
      },
      {
        name: 'Giảm sát thương kỹ năng thực tế',
        formula: 'max(0, % Giảm ST kỹ năng của địch − % Bỏ qua giảm ST của mình)',
        note: 'Không xuống dưới 0%.',
      },
      {
        name: '3 mức sát thương kỹ năng',
        formula: 'Thường = D × (Hệ số kỹ năng / 100) × 0.5  |  Đỡ = Thường × (1 − % Tỷ lệ đỡ)  |  Bạo kích = Thường × (ST Hội Tâm − Kháng ST Hội Tâm)',
        note: 'Trong đó D là sát thương sau khi đã tính Xuyên Thủ, % Khắc chế lưu phái ròng và Giảm ST kỹ năng.',
        tooltip: 'D là con số sát thương cơ sở trước khi nhân hệ số riêng của từng chiêu thức và xác suất bạo kích hay bị đỡ đòn.',
      },
      {
        name: 'Điểm sinh tồn (Độ trâu)',
        formula: 'Khí Huyết / (Sát thương kỳ vọng địch đánh vào × 0.5)',
        note: 'Chỉ số càng cao thì nhân vật càng chịu đòn lâu hơn trong PVP.',
      },
    ],
  },
  {
    title: '6. Hiệu Quả Thay Đổi & Công Thức Phụ Trợ',
    color: '#334155',
    bg: 'rgba(100,116,139,0.06)',
    border: 'rgba(100,116,139,0.22)',
    items: [
      {
        name: '% Lợi ích khi đổi trang bị / Nội Công',
        formula: '(Giá trị mới / Giá trị cũ − 1) × 100%',
        note: 'Ví dụ: sát thương tăng từ 1,000 lên 1,050 thì lợi ích là +5%.',
      },
      {
        name: 'Tỷ trọng sát thương gốc (khi chưa có tăng cường)',
        formula: '(Tỷ trọng hiện tại / 100) / (1 + (% Tăng cường / 100) × (1 − Tỷ trọng hiện tại / 100)) × 100%',
        note: 'Tỷ trọng hiện tại = % đóng góp sát thương của nhóm kỹ năng đó sau khi đã buff (ví dụ: 40%). % Tăng cường = mức % buff đang cộng riêng cho nhóm kỹ năng đó (ví dụ: 20%).',
        tooltip: 'Dùng để tính ngược lại xem trước khi đeo đồ/nội công tăng cường cho 1 nhóm kỹ năng, nhóm kỹ năng đó vốn chiếm bao nhiêu % tổng sát thương — giúp tránh tính trùng hiệu ứng.',
      },
      {
        name: 'Độ phủ buff theo thời gian',
        formula: 'Tổng số giây buff đang kích hoạt / Tổng thời gian giao tranh',
        note: 'Ví dụ: đánh 60 giây, buff có hiệu lực tổng cộng 30 giây → độ phủ là 50%.',
      },
    ],
  },
];

function AllFormulasTab() {
  return (
    <div className="space-y-4">
      {/* Quick glossary for common symbols */}
      <div
        className="rounded-2xl border px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] shadow-sm"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <span className="font-black uppercase tracking-wider text-xs" style={{ color: '#dc2626' }}>
          Chú thích ký hiệu:
        </span>
        <span><strong>max(a, b)</strong>: lấy số lớn hơn</span>
        <span><strong>min(a, b)</strong>: lấy số nhỏ hơn</span>
        <span><strong>e ≈ 2.718</strong>: hằng số mũ (hàm exp)</span>
        <span><strong>Giới hạn [a, b]</strong>: kẹp kết quả trong khoảng từ a đến b</span>
      </div>

      {/* Stat Caps & Diminishing Returns Summary (separated PVE / PVP) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* PVE & Chung Caps */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="rounded-2xl border overflow-hidden shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <Flame size={15} style={{ color: '#15803d' }} />
            <h3 className="text-sm font-black uppercase tracking-wider" style={{ color: '#15803d' }}>
              Giới hạn cứng — PVE (Chung)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-sunken)', color: 'var(--text-2)' }}>
                  <th className="text-left px-4 py-2.5 font-bold">Chỉ số</th>
                  <th className="text-center px-3 py-2.5 font-bold whitespace-nowrap">Giới hạn</th>
                  <th className="text-left px-4 py-2.5 font-bold">Ý nghĩa thực chiến</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    stat: 'Giảm ST nhờ Phòng Ngự (của bên chịu đòn)',
                    cap: 'Tối đa 80%',
                    color: '#1e40af',
                    note: 'Áp dụng cho cả Boss lẫn người chơi/Tank khi bị đánh: bên chịu đòn giảm tối đa 80% ST (ít nhất 20% ST vẫn xuyên qua).',
                  },
                  { stat: 'Phòng Ngự sau Phá Phòng', cap: 'Tối thiểu 0', color: '#1e40af', note: 'Phá vượt thủ Boss sẽ dư, không tăng thêm ST.' },
                  { stat: 'Tỷ lệ Hội Tâm', cap: '5% – 100%', color: '#6b21a8', note: 'Vượt 100% không có thêm lợi ích.' },
                ].map(row => (
                  <tr key={row.stat} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-2.5 font-semibold" style={{ color: 'var(--text-1)' }}>{row.stat}</td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <span
                        className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full"
                        style={{ backgroundColor: `${row.color}14`, color: row.color }}
                      >
                        {row.cap}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs leading-relaxed" style={{ color: 'var(--text-2)' }}>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* PVP Caps */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={1}
          className="rounded-2xl border overflow-hidden shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="px-5 py-3.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <Swords size={15} style={{ color: '#dc2626' }} />
            <h3 className="text-sm font-black uppercase tracking-wider" style={{ color: '#dc2626' }}>
              Giới hạn cứng — Riêng PVP
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-sunken)', color: 'var(--text-2)' }}>
                  <th className="text-left px-4 py-2.5 font-bold">Chỉ số</th>
                  <th className="text-center px-3 py-2.5 font-bold whitespace-nowrap">Giới hạn</th>
                  <th className="text-left px-4 py-2.5 font-bold">Ý nghĩa thực chiến</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { stat: 'Khắc chế lưu phái ròng', cap: '−35% đến +30%', color: '#b45309', note: 'Chạm +30% thì thêm khắc chế không còn tác dụng.' },
                  { stat: 'ST Hội Tâm hiệu dụng', cap: 'Tối thiểu 135%', color: '#dc2626', note: 'Địch kháng cao vẫn không xuống dưới 135%.' },
                  { stat: 'Giảm ST kỹ năng thực tế', cap: 'Tối thiểu 0%', color: '#15803d', note: 'Bỏ qua dư không biến thành tăng ST.' },
                ].map(row => (
                  <tr key={row.stat} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-2.5 font-semibold" style={{ color: 'var(--text-1)' }}>{row.stat}</td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <span
                        className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full"
                        style={{ backgroundColor: `${row.color}14`, color: row.color }}
                      >
                        {row.cap}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs leading-relaxed" style={{ color: 'var(--text-2)' }}>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {/* Diminishing Returns Card (full width, 2x2 grid with concrete example) */}
      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={2}
        className="rounded-2xl border p-5 space-y-3 shadow-sm"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: '#b45309' }} />
          <h3 className="text-sm font-black uppercase tracking-wider" style={{ color: '#b45309' }}>
            Hiệu quả giảm dần (Bị loãng khi dồn quá cao)
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              name: 'Tấn Công / Khắc Chế / Tăng Cường Kỹ Năng',
              color: '#b91c1c',
              bg: 'rgba(239,68,68,0.06)',
              border: 'rgba(239,68,68,0.20)',
              desc: 'Càng cao càng khó thấy khác biệt %. Ví dụ: tăng +100 điểm từ 1,000 → 1,100 là mạnh thêm +10%, nhưng từ 5,000 → 5,100 chỉ mạnh thêm +2%.',
            },
            {
              name: 'Hội Tâm',
              color: '#6b21a8',
              bg: 'rgba(168,85,247,0.06)',
              border: 'rgba(168,85,247,0.20)',
              desc: 'Đi theo đường cong chữ S: ở giữa tăng rất nhanh, càng sát 100% càng tăng chậm rồi dừng hẳn tại trần.',
            },
            {
              name: 'Các khu % Tăng Sát Thương cùng nhóm',
              color: '#15803d',
              bg: 'rgba(34,197,94,0.06)',
              border: 'rgba(34,197,94,0.20)',
              desc: 'Cùng nhóm sẽ cộng dồn nhau → chia đều sang nhiều khu nhân riêng biệt sẽ lợi hơn dồn hết vào 1 loại.',
            },
            {
              name: 'Phòng Ngự',
              color: '#1e40af',
              bg: 'rgba(59,130,246,0.06)',
              border: 'rgba(59,130,246,0.20)',
              desc: 'Điểm Phòng Ngự càng cao thì % giảm sát thương cộng thêm càng ít, dừng hẳn ở mốc tối đa 80%.',
            },
          ].map(item => (
            <div
              key={item.name}
              className="rounded-xl p-3.5 border space-y-1"
              style={{ backgroundColor: item.bg, borderColor: item.border }}
            >
              <div className="text-[13px] font-bold" style={{ color: item.color }}>{item.name}</div>
              <div className="text-xs leading-relaxed" style={{ color: 'var(--text-2)' }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {FORMULA_SECTIONS.map((section, idx) => (
          <motion.div
            key={section.title}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={idx}
            className="rounded-2xl border p-5 space-y-3 shadow-sm"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: section.color }}
              />
              <h3 className="text-sm font-black uppercase tracking-wider" style={{ color: section.color }}>
                {section.title}
              </h3>
            </div>

            <div className="space-y-2.5">
              {section.items.map(item => (
                <div
                  key={item.name}
                  className="rounded-xl p-3.5 border space-y-1.5"
                  style={{ backgroundColor: section.bg, borderColor: section.border }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold" style={{ color: 'var(--text-1)' }}>
                      {item.name}
                    </span>
                    {item.tooltip && <HelpTooltip text={item.tooltip} />}
                  </div>
                  <div
                    className="text-[13px] font-semibold break-words leading-relaxed"
                    style={{ color: section.color, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
                  >
                    {item.formula}
                  </div>
                  {item.note && (
                    <div className="text-xs leading-relaxed" style={{ color: 'var(--text-2)' }}>
                      {item.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ── Main Page with Tabs ──────────────────────────────────────────────────────
const TABS = [
  { id: 'basic'    as const, label: 'Quy Đổi Cơ Bản',    icon: <BookOpen size={14} /> },
  { id: 'pve'      as const, label: 'Công Thức PVE',     icon: <Flame size={14} /> },
  { id: 'pvp'      as const, label: 'Công Thức PVP',     icon: <Swords size={14} /> },
  { id: 'formulas' as const, label: 'Tổng Hợp Công Thức', icon: <ListFilter size={14} /> },
];

export default function QuyDoiChiSo() {
  const [activeTab, setActiveTab] = useState<'basic' | 'pve' | 'pvp' | 'formulas'>('basic');

  return (
    <div
      className="min-h-full py-6 md:py-8 2xl:py-10 px-4 md:px-6 2xl:px-10"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-1)' }}
    >
      <div className="max-w-[1280px] xl:max-w-[1440px] 2xl:max-w-[1680px] mx-auto space-y-5 2xl:space-y-6">

        {/* Clean Tab Bar */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="rounded-2xl border p-2 2xl:p-2.5 shadow-sm inline-flex flex-wrap items-center gap-1"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          {TABS.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="relative flex items-center gap-1.5 px-4 py-2 2xl:px-5 2xl:py-2.5 rounded-xl text-sm 2xl:text-[15px] font-bold cursor-pointer transition-colors"
                style={{ color: active ? '#dc2626' : 'var(--text-2)' }}
              >
                {active && (
                  <motion.span
                    layoutId="quydoi-main-tab"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-xl"
                    style={{ backgroundColor: 'var(--bg-sunken)', border: '1px solid var(--border)' }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.icon}
                  {tab.label}
                </span>
              </button>
            );
          })}
        </motion.div>

        {/* Active Tab View */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'basic' && <BasicConverterTab />}
            {activeTab === 'pve' && <PveCalculatorTab />}
            {activeTab === 'pvp' && <PvpCalculatorTab />}
            {activeTab === 'formulas' && <AllFormulasTab />}
          </motion.div>
        </AnimatePresence>

      </div>
    </div>
  );
}
