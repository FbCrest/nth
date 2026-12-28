import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, ArrowLeftRight, BookOpen, Swords, ChevronDown, Check } from 'lucide-react';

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

const NGU_DUY_INFO = [
  {
    name: 'Sức Mạnh',
    color: '#b91c1c', bg: 'rgba(239,68,68,0.10)', border: 'rgba(239,68,68,0.28)',
    effect: '1 điểm = +2.5 Tấn Công, +1 Phá Phòng.',
  },
  {
    name: 'Khí Hải',
    color: '#1e40af', bg: 'rgba(59,130,246,0.10)', border: 'rgba(59,130,246,0.28)',
    effect: '1 điểm = +2.5 Tấn Công, +1 Phá Phòng.',
  },
  {
    name: 'Căn Cốt',
    color: '#15803d', bg: 'rgba(34,197,94,0.10)', border: 'rgba(34,197,94,0.28)',
    effect: '1 điểm = +115 Khí Huyết tối đa, +1.0 Tấn Công, +0.25 Hồi Khí Huyết.',
  },
  {
    name: 'Thân Pháp',
    color: '#6b21a8', bg: 'rgba(168,85,247,0.10)', border: 'rgba(168,85,247,0.28)',
    effect: '1 điểm = +6 Hội Tâm, +2 Kháng Hội Tâm.',
  },
  {
    name: 'Sức Bền',
    color: '#854d0e', bg: 'rgba(234,179,8,0.12)', border: 'rgba(234,179,8,0.32)',
    effect: '1 điểm = +2.75 Phòng Ngự, +1.0 Tấn Công.',
  },
];

function StatSelect({
  value,
  onChange,
}: {
  value: StatKey;
  onChange: (key: StatKey) => void;
}) {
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
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: current.color }}
          />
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
                  onClick={() => {
                    onChange(opt.key);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? opt.bg : 'transparent',
                    color: active ? opt.color : 'var(--text-1)',
                    fontWeight: active ? 700 : 500,
                  }}
                  onMouseEnter={e => {
                    if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                  }}
                  onMouseLeave={e => {
                    if (!active) e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: opt.color }}
                    />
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

function calcDerived(rows: StatRow[]): DerivedTotals {
  const d: DerivedTotals = {
    tanCong: 0,
    phaPhong: 0,
    hoiTam: 0,
    khangHoiTam: 0,
    phongNgu: 0,
    khiHuyet: 0,
    hoiMau: 0,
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

function fmtNum(n: number): string {
  if (!isFinite(n)) return '0';
  return n.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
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

let _rowUid = 10;

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.24, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

export default function QuyDoiChiSo() {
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
    <div
      className="min-h-full py-6 md:py-8 px-4 md:px-6"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-1)' }}
    >
      <div className="max-w-[1140px] mx-auto space-y-5">

        {/* 1. Phương án A ⇄ Phương án B */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-start"
        >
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
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border)',
                }}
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

                {/* Stat Rows */}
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
                        <StatSelect
                          value={row.key}
                          onChange={key => updateRow(side, row.id, { key })}
                        />

                        <input
                          type="number"
                          value={row.value}
                          onChange={e => updateRow(side, row.id, { value: Number(e.target.value) })}
                          className="w-24 px-3 py-2 rounded-xl text-sm font-bold text-right border outline-none"
                          style={{
                            backgroundColor: 'var(--bg-sunken)',
                            borderColor: 'var(--border)',
                            color: accent,
                          }}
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

                {/* Converted badges */}
                <div
                  className="rounded-xl p-3.5 border space-y-2"
                  style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Chỉ số nhận được sau quy đổi
                  </div>
                  {badges.length === 0 ? (
                    <div className="text-xs" style={{ color: 'var(--text-3)' }}>
                      Nhập số điểm để xem kết quả quy đổi.
                    </div>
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
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-strong)',
                      color: '#dc2626',
                    }}
                  >
                    <ArrowLeftRight size={16} />
                  </motion.button>
                </div>,
              ];
            }
            return card;
          })}
        </motion.div>

        {/* 2. Chi tiết so sánh sau quy đổi */}
        {summaryRows.length > 0 && (
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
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
          </motion.div>
        )}

        {/* 3. Thuộc Tính Cơ Bản */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={2}
          className="rounded-2xl border p-5 space-y-3 shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <BookOpen size={15} style={{ color: '#dc2626' }} />
            <p className="text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
              Thuộc Tính Cơ Bản
            </p>
          </div>
          <div className="space-y-2.5">
            {NGU_DUY_INFO.map(item => (
              <div
                key={item.name}
                className="rounded-xl p-3 border"
                style={{ backgroundColor: item.bg, borderColor: item.border }}
              >
                <div className="font-bold text-sm" style={{ color: item.color }}>{item.name}</div>
                <p className="text-xs font-semibold mt-1" style={{ color: 'var(--text-1)' }}>{item.effect}</p>
              </div>
            ))}
          </div>
        </motion.div>

      </div>
    </div>
  );
}
