import { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, Trash2, ArrowLeftRight, BookOpen, Swords, Shield,
  ChevronDown, Check, Flame, RotateCcw, ListFilter, HelpCircle,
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

// ── Reusable Number Input ────────────────────────────────────────────────────
function NumField({
  label, value, onChange, step = 1, suffix, accent, bonusText,
}: {
  label: string; value: number; onChange: (n: number) => void;
  step?: number; suffix?: string; accent?: string; bonusText?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold" style={{ color: 'var(--text-2)' }}>
      <span className="flex items-center justify-between gap-1">
        <span className="truncate">{label}</span>
        {bonusText && (
          <span
            className="shrink-0 text-[10.5px] font-extrabold px-1.5 py-0.5 rounded-md leading-none"
            style={{ backgroundColor: 'rgba(22,163,74,0.12)', color: '#15803d' }}
          >
            {bonusText}
          </span>
        )}
      </span>
      <div className="relative flex items-center">
        <SmartNumberInput
          step={step}
          value={value}
          onChange={onChange}
          className="w-full px-3 py-2 rounded-xl text-[15px] font-bold border outline-none transition-colors"
          style={{
            backgroundColor: 'var(--bg-sunken)',
            borderColor: bonusText ? 'rgba(22,163,74,0.45)' : 'var(--border)',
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

// ── Tab 1: Quy Đổi Cơ Bản ────────────────────────────────────────────────────
let _rowUid = 10;

function BasicConverterTab() {
  const [sideA, setSideA] = useState<StatRow[]>([{ id: 1, key: 'khi_hai', value: 45 }]);
  const [sideB, setSideB] = useState<StatRow[]>([{ id: 2, key: 'than_phap', value: 45 }]);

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

function SchoolSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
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
      <div className="text-xs font-semibold mb-1" style={{ color: 'var(--text-2)' }}>
        Môn phái (tự cộng buff cơ bản)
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
          <span className="font-bold truncate" style={{ color: current.id === 'none' ? 'var(--text-1)' : current.color }}>
            {current.label}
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

      {current.id !== 'none' && (
        <div className="text-xs font-medium mt-1.5 px-3 py-1.5 rounded-lg border" style={{ backgroundColor: `${current.color}10`, borderColor: `${current.color}30`, color: current.color }}>
          Buff tự áp dụng: <strong>{current.summary}</strong>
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

function PveCalculatorTab() {
  const [p, setP] = useState(DEFAULT_PVE);
  const [selectedBossId, setSelectedBossId] = useState(BOSS_PRESETS[0].id);
  const [selectedSchoolId, setSelectedSchoolId] = useState('none');
  const set = <K extends keyof typeof DEFAULT_PVE>(k: K, v: number) =>
    setP(prev => ({ ...prev, [k]: v }));

  const schoolBuff = SCHOOL_PRESETS.find(s => s.id === selectedSchoolId) ?? SCHOOL_PRESETS[0];

  const activeBoss = BOSS_PRESETS.find(b => b.id === selectedBossId);
  const isCustomBoss =
    !activeBoss ||
    p.bossDefense !== activeBoss.defense ||
    p.bossResist !== activeBoss.resist ||
    p.bossCritResist !== activeBoss.critResist;

  const result = useMemo(() => {
    const gradeCoeff = 8 * (p.level - 75) - 2;
    const effAttack = p.attack * (1 + (schoolBuff.attackPct ?? 0) / 100);
    const effCrit = p.criticalStrike * (1 + (schoolBuff.critPct ?? 0) / 100);
    const effIgnoreDefObjPct = p.ignoreDefenseObjPct + (schoolBuff.ignoreDefObjPct ?? 0);
    const effBonusDmgPct = p.bonusDmgPct + (schoolBuff.bonusDmgPct ?? 0);
    const effSpeedPct = p.attackSpeedPct + (schoolBuff.attackSpeedPct ?? 0);

    const realDef = p.bossDefense * (1 - effIgnoreDefObjPct / 100);
    const remainDef = Math.max(0, realDef - p.ignoreDefense);
    const defenseReduction = Math.min(0.8, remainDef / (remainDef + PVE_DEF_COEFF));
    const defensePenetrateRate = 1 - defenseReduction;

    const critRate = clamp(
      1 / (1 + Math.exp(1 - (effCrit - p.bossCritResist) / PVE_CRIT_COEFF)) +
        p.criticalStrikeRatePct / 100,
      0.05,
      1
    );

    const baseAttackDamage =
      (gradeCoeff + effAttack + p.leaderRestrained + p.skillEnhancement - p.bossResist) *
      defensePenetrateRate;

    const critMultiplier = 1 + critRate * (p.criticalStrikeHarmPct / 100 - 1);
    const finalDamage =
      Math.max(0, baseAttackDamage) *
      critMultiplier *
      (1 + p.leaderRestrainedPct / 100) *
      (1 + effBonusDmgPct / 100) *
      (1 + (effSpeedPct / 100) * 0.5);

    return {
      gradeCoeff,
      realDef,
      remainDef,
      defenseReduction,
      defensePenetrateRate,
      critRate,
      baseAttackDamage,
      critMultiplier,
      finalDamage,
    };
  }, [p, schoolBuff]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Nhân vật */}
        <div
          className="rounded-2xl border p-5 space-y-4 shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame size={15} style={{ color: '#dc2626' }} />
              <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
                Chỉ số nhân vật (PVE)
              </span>
            </div>
            <button
              type="button"
              onClick={() => { setP(DEFAULT_PVE); setSelectedSchoolId('none'); }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
              style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
            >
              <RotateCcw size={11} /> Mặc định
            </button>
          </div>
          <SchoolSelect value={selectedSchoolId} onChange={setSelectedSchoolId} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumField label="Cấp độ" value={p.level} onChange={v => set('level', v)} />
            <NumField label="Tấn Công" value={p.attack} onChange={v => set('attack', v)} accent="#dc2626" bonusText={schoolBuff.attackPct ? `+${schoolBuff.attackPct}%` : undefined} />
            <NumField label="Phá Phòng" value={p.ignoreDefense} onChange={v => set('ignoreDefense', v)} accent="#1e40af" />
            <NumField label="Hội Tâm" value={p.criticalStrike} onChange={v => set('criticalStrike', v)} accent="#6b21a8" bonusText={schoolBuff.critPct ? `+${schoolBuff.critPct}%` : undefined} />
            <NumField label="Tỷ lệ Hội Tâm thêm" value={p.criticalStrikeRatePct} onChange={v => set('criticalStrikeRatePct', v)} suffix="%" />
            <NumField label="Sát Thương Hội Tâm" value={p.criticalStrikeHarmPct} onChange={v => set('criticalStrikeHarmPct', v)} suffix="%" />
            <NumField label="Khắc Chế Thủ Lĩnh" value={p.leaderRestrained} onChange={v => set('leaderRestrained', v)} />
            <NumField label="Khắc Chế Thủ Lĩnh %" value={p.leaderRestrainedPct} onChange={v => set('leaderRestrainedPct', v)} suffix="%" />
            <NumField label="Tăng Cường Kỹ Năng" value={p.skillEnhancement} onChange={v => set('skillEnhancement', v)} />
            <NumField label="Bỏ Qua Phòng Ngự %" value={p.ignoreDefenseObjPct} onChange={v => set('ignoreDefenseObjPct', v)} suffix="%" bonusText={schoolBuff.ignoreDefObjPct ? `+${schoolBuff.ignoreDefObjPct}%` : undefined} />
            <NumField label="Tăng Sát Thương %" value={p.bonusDmgPct} onChange={v => set('bonusDmgPct', v)} suffix="%" bonusText={schoolBuff.bonusDmgPct ? `+${schoolBuff.bonusDmgPct}%` : undefined} />
            <NumField label="Tốc Đánh %" value={p.attackSpeedPct} onChange={v => set('attackSpeedPct', v)} suffix="%" bonusText={schoolBuff.attackSpeedPct ? `+${schoolBuff.attackSpeedPct}%` : undefined} />
          </div>
        </div>

        {/* Mục tiêu Boss */}
        <div
          className="rounded-2xl border p-5 space-y-4 shadow-sm flex flex-col justify-between"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Shield size={15} style={{ color: '#1e40af' }} />
              <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
                Chỉ số Boss mục tiêu
              </span>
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
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <NumField label="Phòng Ngự Boss" value={p.bossDefense} onChange={v => set('bossDefense', v)} accent="#1e40af" />
              <NumField label="Chống Đỡ / Kháng" value={p.bossResist} onChange={v => set('bossResist', v)} />
              <NumField label="Kháng Hội Tâm" value={p.bossCritResist} onChange={v => set('bossCritResist', v)} />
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
                { label: 'Xuyên thủ', val: fmtPct(result.defensePenetrateRate), color: '#1e40af' },
                { label: 'Tỷ lệ Hội Tâm', val: fmtPct(result.critRate), color: '#6b21a8' },
                { label: 'Hệ số Bạo kích', val: `×${result.critMultiplier.toFixed(3)}`, color: '#b45309' },
                { label: 'Hệ số cấp', val: fmtNum(result.gradeCoeff, 0), color: '#15803d' },
              ].map(m => (
                <div
                  key={m.label}
                  className="rounded-lg p-2 border text-center"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
                >
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-3)' }}>{m.label}</div>
                  <div className="text-base font-extrabold mt-0.5" style={{ color: m.color, fontVariantNumeric: 'tabular-nums' }}>
                    {m.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Formula Reference Card */}
      <div
        className="rounded-2xl border p-5 space-y-2.5 shadow-sm text-[13px] leading-relaxed"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'var(--text-3)' }}>
          Công thức PVE áp dụng
        </p>
        <div>• <strong>Hệ số cấp</strong> = <code>8 × (Cấp − 75) − 2</code></div>
        <div>• <strong>Phòng Ngự còn lại</strong> = <code>max(0, Phòng Ngự Boss × (1 − % Bỏ Qua) − Phá Phòng)</code> <em>(nếu âm thì tính là 0)</em></div>
        <div>• <strong>Tỷ lệ Xuyên Thủ</strong> = <code>1 − min(0.8, Phòng Ngự còn lại / (Phòng Ngự còn lại + 1.5 × 72^1.8))</code> <em>(giảm sát thương tối đa 80%)</em></div>
        <div>• <strong>Tỷ lệ Hội Tâm</strong> = <code>Giới hạn 5%–100% của [1 / (1 + e^(1 − (Hội Tâm − Kháng Hội Tâm) / (0.6 × 72^1.8))) + % Hội Tâm thêm]</code></div>
        <div>• <strong>Sát thương cơ bản</strong> = <code>(Hệ số cấp + Tấn Công + Khắc Chế Thủ Lĩnh + Tăng Cường Kỹ Năng − Kháng Boss) × Tỷ lệ Xuyên Thủ</code></div>
        <div>• <strong>Sát thương kỳ vọng</strong> = <code>Sát thương cơ bản × (1 + Tỷ lệ Hội Tâm × (Sát Thương Hội Tâm − 1)) × (1 + % Khắc Chế) × (1 + % Tăng Sát Thương) × (1 + % Tốc Đánh × 0.5)</code></div>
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
  const [p, setP] = useState(DEFAULT_PVP);
  const [selectedSchoolId, setSelectedSchoolId] = useState('none');
  const set = <K extends keyof typeof DEFAULT_PVP>(k: K, v: number) =>
    setP(prev => ({ ...prev, [k]: v }));

  const schoolBuff = SCHOOL_PRESETS.find(s => s.id === selectedSchoolId) ?? SCHOOL_PRESETS[0];

  const result = useMemo(() => {
    const gradeCoeff = 8 * (p.level - 75) - 2;
    const effAttack = p.attack * (1 + (schoolBuff.attackPct ?? 0) / 100);
    const effCrit = p.criticalStrike * (1 + (schoolBuff.critPct ?? 0) / 100);
    const effIgnoreDefObjPct = p.ignoreDefenseObjPct + (schoolBuff.ignoreDefObjPct ?? 0);
    const effBonusDmgPct = schoolBuff.bonusDmgPct ?? 0;
    const effSpeedPct = schoolBuff.attackSpeedPct ?? 0;

    const realDef = p.targetDefense * (1 - effIgnoreDefObjPct / 100);
    const remainDef = Math.max(0, realDef - p.ignoreDefense);
    const defenseReduction = Math.min(0.8, remainDef / (remainDef + PVP_DEF_COEFF));
    const defensePenetrateRate = 1 - defenseReduction;

    const critRate = clamp(
      1 / (1 + Math.exp(1 - (effCrit - p.targetCritResist) / PVP_CRIT_COEFF)) +
        p.criticalStrikeRatePct / 100,
      0.05,
      1
    );

    const schoolPct = clamp((p.schoolRestrainedPct - p.targetSchoolResistPct) / 100, -0.35, 0.30);
    const effectiveCritMult = Math.max(
      (p.criticalStrikeHarmPct - p.targetCritDmgResistPct) / 100,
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
    const critHit = normalHit * ((p.criticalStrikeHarmPct - p.targetCritDmgResistPct) / 100);
    const survivability = expectation > 0 ? p.targetHealth / (expectation * 0.5) : 0;

    return {
      gradeCoeff,
      defensePenetrateRate,
      critRate,
      schoolPct,
      effectiveCritMult,
      expectation,
      blockHit,
      normalHit,
      critHit,
      survivability,
    };
  }, [p, schoolBuff]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bên công */}
        <div
          className="rounded-2xl border p-5 space-y-4 shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords size={15} style={{ color: '#dc2626' }} />
              <span className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
                Chỉ số bên tấn công (PVP)
              </span>
            </div>
            <button
              type="button"
              onClick={() => { setP(DEFAULT_PVP); setSelectedSchoolId('none'); }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border"
              style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
            >
              <RotateCcw size={11} /> Mặc định
            </button>
          </div>
          <SchoolSelect value={selectedSchoolId} onChange={setSelectedSchoolId} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumField label="Cấp độ" value={p.level} onChange={v => set('level', v)} />
            <NumField label="Tấn Công" value={p.attack} onChange={v => set('attack', v)} accent="#dc2626" bonusText={schoolBuff.attackPct ? `+${schoolBuff.attackPct}%` : undefined} />
            <NumField label="Phá Phòng" value={p.ignoreDefense} onChange={v => set('ignoreDefense', v)} accent="#1e40af" />
            <NumField label="Hội Tâm" value={p.criticalStrike} onChange={v => set('criticalStrike', v)} accent="#6b21a8" bonusText={schoolBuff.critPct ? `+${schoolBuff.critPct}%` : undefined} />
            <NumField label="Tỷ lệ Hội Tâm thêm" value={p.criticalStrikeRatePct} onChange={v => set('criticalStrikeRatePct', v)} suffix="%" />
            <NumField label="Sát Thương Hội Tâm" value={p.criticalStrikeHarmPct} onChange={v => set('criticalStrikeHarmPct', v)} suffix="%" />
            <NumField label="Khắc Chế Lưu Phái" value={p.schoolRestrained} onChange={v => set('schoolRestrained', v)} />
            <NumField label="Khắc Chế Lưu Phái %" value={p.schoolRestrainedPct} onChange={v => set('schoolRestrainedPct', v)} suffix="%" />
            <NumField label="Bỏ Qua Phòng Ngự %" value={p.ignoreDefenseObjPct} onChange={v => set('ignoreDefenseObjPct', v)} suffix="%" bonusText={schoolBuff.ignoreDefObjPct ? `+${schoolBuff.ignoreDefObjPct}%` : undefined} />
            <NumField label="Hệ số kỹ năng %" value={p.skillMagnificationPct} onChange={v => set('skillMagnificationPct', v)} suffix="%" />
            <NumField label="Tỷ lệ Đỡ kỹ năng %" value={p.skillBlockRatioPct} onChange={v => set('skillBlockRatioPct', v)} suffix="%" />
          </div>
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
                Tỷ lệ HT: <strong style={{ color: '#6b21a8' }}>{fmtPct(result.critRate)}</strong>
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
          </div>
        </div>
      </div>

      {/* Formula Reference Card */}
      <div
        className="rounded-2xl border p-5 space-y-2.5 shadow-sm text-[13px] leading-relaxed"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
      >
        <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'var(--text-3)' }}>
          Công thức PVP áp dụng
        </p>
        <div>• <strong>Tỷ lệ Xuyên Thủ PVP</strong> = <code>1 − min(0.8, Phòng Ngự còn lại / (Phòng Ngự còn lại + 1.5 × 66^1.8))</code> <em>(giảm sát thương tối đa 80%)</em></div>
        <div>• <strong>Tỷ lệ Hội Tâm PVP</strong> = <code>Giới hạn 5%–100% của [1 / (1 + e^(1 − (Hội Tâm − Kháng Hội Tâm) / (0.6 × 66^1.8))) + % Hội Tâm thêm]</code></div>
        <div>• <strong>% Khắc chế lưu phái ròng</strong> = <code>Giới hạn −35% đến +30% của (% Khắc chế lưu phái − % Chống đỡ lưu phái)</code></div>
        <div>• <strong>Hệ số Sát Thương Hội Tâm hiệu dụng</strong> = <code>max(Sát Thương Hội Tâm − Kháng Sát Thương Hội Tâm, 135%)</code> <em>(sàn tối thiểu 135%)</em></div>
        <div>• <strong>3 mức sát thương kỹ năng</strong> (gọi <em>D</em> là sát thương sau xuyên thủ, khắc chế và giảm sát thương địch): Đòn thường = <code>D × (Hệ số kỹ năng / 100) × 0.5</code>; Đòn bị Đỡ = <code>Đòn thường × (1 − % Tỷ lệ đỡ)</code>; Đòn Bạo kích = <code>Đòn thường × (Sát Thương Hội Tâm − Kháng Sát Thương Hội Tâm)</code></div>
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
      className="min-h-full py-6 md:py-8 px-4 md:px-6"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-1)' }}
    >
      <div className="max-w-[1280px] mx-auto space-y-5">

        {/* Clean Tab Bar */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="rounded-2xl border p-2 shadow-sm inline-flex flex-wrap items-center gap-1"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          {TABS.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition-colors"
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
