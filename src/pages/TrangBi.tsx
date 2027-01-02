import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, X, ChevronDown, Check, GitCompareArrows } from 'lucide-react';
import { supabase, TrangBi } from '../lib/supabase';

const SLOTS = [
  'Tất cả',
  'Mũ',
  'Áo',
  'Đai',
  'Bao tay',
  'Hộ uyển',
  'Giày',
  'Trạc',
  'Nhẫn',
  'Dây chuyền',
  'Vũ khí',
];

const LOAI_ORDER = ['PVE', 'PVP', 'Hỗ Trợ', 'Phòng Ngự'];

function parseLoais(loai?: string | null): string[] {
  if (!loai) return [];
  const parts = loai
    .split(/[,/·|+]+/)
    .map(s => s.trim())
    .filter(Boolean);
  return Array.from(new Set(parts)).sort((a, b) => {
    const ia = LOAI_ORDER.indexOf(a);
    const ib = LOAI_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b, 'vi');
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

const loaiAccent = (loai?: string | null) => {
  const t = parseLoais(loai)[0] ?? (loai ?? '').trim();
  if (t === 'PVP') {
    return {
      color: '#dc2626',
      bg: 'rgba(220,38,38,0.1)',
      hoverBg: 'rgba(220,38,38,0.045)',
      border: 'rgba(220,38,38,0.38)',
      glow: 'rgba(220,38,38,0.2)',
    };
  }
  if (t === 'PVE') {
    return {
      color: '#15803d',
      bg: 'rgba(22,163,74,0.1)',
      hoverBg: 'rgba(22,163,74,0.045)',
      border: 'rgba(22,163,74,0.38)',
      glow: 'rgba(22,163,74,0.2)',
    };
  }
  if (t === 'Hỗ Trợ') {
    return {
      color: '#1d4ed8',
      bg: 'rgba(59,130,246,0.1)',
      hoverBg: 'rgba(59,130,246,0.045)',
      border: 'rgba(59,130,246,0.38)',
      glow: 'rgba(59,130,246,0.2)',
    };
  }
  if (t === 'Phòng Ngự') {
    return {
      color: '#b45309',
      bg: 'rgba(217,119,6,0.12)',
      hoverBg: 'rgba(217,119,6,0.05)',
      border: 'rgba(217,119,6,0.38)',
      glow: 'rgba(217,119,6,0.2)',
    };
  }
  return {
    color: 'var(--text-2)',
    bg: 'var(--bg-sunken)',
    hoverBg: 'var(--bg-hover)',
    border: 'var(--border-strong)',
    glow: 'rgba(107,114,128,0.16)',
  };
};

function LoaiPill({ loai, size = 'sm' }: { loai?: string | null; size?: 'sm' | 'md' }) {
  const list = parseLoais(loai);
  if (list.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1 shrink-0">
      {list.map(item => {
        const acc = loaiAccent(item);
        return (
          <span
            key={item}
            className={
              size === 'sm'
                ? 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0'
                : 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0'
            }
            style={{
              backgroundColor: acc.bg,
              color: acc.color,
              border: `1px solid ${acc.border}`,
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: acc.color }}
            />
            {item}
          </span>
        );
      })}
    </span>
  );
}

function highlightText(text: string): React.ReactNode[] {
  if (!text) return [text];
  const parts = text.split(/(\{[^}]+\})/g);
  const result: React.ReactNode[] = [];
  parts.forEach((p, i) => {
    if (p.startsWith('{') && p.endsWith('}')) {
      const content = p.slice(1, -1);
      const [textPart, color] = content.split('|');
      if (color === 'purple') {
        result.push(
          <span key={i} style={{ color: '#7c3aed', fontWeight: 700 }}>
            {textPart}
          </span>
        );
      } else if (color === 'yellow') {
        result.push(
          <span key={i} style={{ color: '#d97706', fontWeight: 700 }}>
            {textPart}
          </span>
        );
      } else if (color === 'blue') {
        result.push(
          <span key={i} style={{ color: '#2563eb', fontWeight: 700 }}>
            {textPart}
          </span>
        );
      } else {
        result.push(
          <span key={i} className="text-red-600 font-bold">
            {textPart}
          </span>
        );
      }
    } else {
      const normalized = p.replace(/([^\n])•/g, '$1\n•');
      normalized.split('\n').forEach((line, li) => {
        if (li > 0) result.push(<br key={`${i}-${li}`} />);
        if (line) result.push(line);
      });
    }
  });
  return result;
}

function parseStatLines(chiTiet?: string | null) {
  if (!chiTiet) return [];
  return chiTiet
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(line => {
      const clean = line.replace(/^•\s*/, '');
      const colonIdx = clean.indexOf(':');
      if (colonIdx < 0) return { label: clean, value: '' };
      return {
        label: clean.slice(0, colonIdx).trim(),
        value: clean.slice(colonIdx + 1).trim(),
      };
    });
}

export default function TrangBiPage() {
  const [items, setItems] = useState<TrangBi[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<TrangBi | null>(null);
  const [activeSlot, setActiveSlot] = useState('Tất cả');
  const [search, setSearch] = useState('');
  const [filterLoai, setFilterLoai] = useState('Tất Cả');
  const [filterCap, setFilterCap] = useState('Tất Cả');
  const [filterName, setFilterName] = useState('Tất Cả');
  const [capOpen, setCapOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | number | null>(null);
  const [compareItems, setCompareItems] = useState<TrangBi[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const capRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('trang_bi')
        .select('*')
        .order('created_at', { ascending: false });
      setItems(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  const loais = useMemo(() => {
    const unique = Array.from(
      new Set(items.flatMap(i => parseLoais(i.loai)))
    ).sort((a, b) => {
      const ia = LOAI_ORDER.indexOf(a);
      const ib = LOAI_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b, 'vi');
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return ['Tất Cả', ...unique];
  }, [items]);

  const caps = useMemo(() => {
    const list = Array.from(
      new Set(items.map(i => i.cap).filter(Boolean) as string[])
    ).sort((a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0));
    return ['Tất Cả', ...list];
  }, [items]);

  const searchSuggestions = useMemo(() => {
    const s = search.trim().toLowerCase();
    return [...items]
      .filter(item => {
        if (!s) return true;
        return (
          item.ten.toLowerCase().includes(s) ||
          (item.ten_zh ?? '').toLowerCase().includes(s) ||
          (item.slot ?? '').toLowerCase().includes(s) ||
          (item.chi_tiet ?? '').toLowerCase().includes(s)
        );
      })
      .sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
  }, [items, search]);

  const groupedByName = useMemo(() => {
    const grouped: Record<string, TrangBi[]> = {};
    [...items]
      .sort((a, b) => a.ten.localeCompare(b.ten, 'vi'))
      .forEach(item => {
        const letter = (item.ten.trim()[0] || '#').toUpperCase();
        (grouped[letter] ??= []).push(item);
      });
    return Object.keys(grouped)
      .sort((a, b) => a.localeCompare(b, 'vi'))
      .map(letter => ({ letter, list: grouped[letter] }));
  }, [items]);

  const filtered = useMemo(
    () =>
      items
        .filter(item => {
          const s = search.trim().toLowerCase();
          const matchSearch =
            !s ||
            item.ten.toLowerCase().includes(s) ||
            (item.ten_zh ?? '').toLowerCase().includes(s) ||
            (item.chi_tiet ?? '').toLowerCase().includes(s) ||
            (item.mo_ta ?? '').toLowerCase().includes(s);
          const matchSlot = activeSlot === 'Tất cả' || item.slot === activeSlot;
          const matchLoai =
            filterLoai === 'Tất Cả' || parseLoais(item.loai).includes(filterLoai);
          const matchCap = filterCap === 'Tất Cả' || item.cap === filterCap;
          const matchName = filterName === 'Tất Cả' || item.ten === filterName;
          return matchSearch && matchSlot && matchLoai && matchCap && matchName;
        })
        .sort((a, b) => {
          const ca = parseInt(a.cap ?? '0', 10) || 0;
          const cb = parseInt(b.cap ?? '0', 10) || 0;
          return cb - ca;
        }),
    [items, search, activeSlot, filterLoai, filterCap, filterName]
  );

  const hasFilter =
    search.trim().length > 0 ||
    filterLoai !== 'Tất Cả' ||
    filterCap !== 'Tất Cả' ||
    filterName !== 'Tất Cả';

  const toggleCompare = (item: TrangBi) => {
    setCompareItems(prev => {
      const exists = prev.some(i => i.id === item.id);
      if (exists) return prev.filter(i => i.id !== item.id);
      if (prev.length >= 3) return prev;
      return [...prev, item];
    });
  };

  useEffect(() => {
    if (!capOpen && !nameOpen && !searchOpen) return;
    const h = (e: MouseEvent) => {
      const target = e.target as Node;
      if (capOpen && capRef.current && !capRef.current.contains(target)) {
        setCapOpen(false);
      }
      if (nameOpen && nameRef.current && !nameRef.current.contains(target)) {
        setNameOpen(false);
      }
      if (searchOpen && searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCapOpen(false);
        setNameOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', onKey);
    };
  }, [capOpen, nameOpen, searchOpen]);

  useEffect(() => {
    if (!selected && !compareOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (compareOpen) setCompareOpen(false);
        else setSelected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, compareOpen]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="p-4 sm:p-6 w-full pb-16"
    >
      {/* Thanh công cụ thống nhất */}
      <div
        className="mb-6 rounded-2xl border p-3.5 sm:p-4 shadow-sm space-y-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        {/* Hàng 1: Tìm kiếm · Loại · Cấp · Xóa lọc · Đếm kết quả */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div ref={searchRef} className="relative z-30 flex-1 min-w-[200px] sm:max-w-[280px]">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-3)' }}
            />
            <input
              type="text"
              placeholder="Tìm tên trang bị, chỉ số..."
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setSearchOpen(true);
              }}
              className="w-full pl-10 pr-9 py-2 rounded-xl text-sm outline-none border transition-all"
              style={{
                backgroundColor: 'var(--bg-sunken)',
                borderColor: searchOpen ? '#dc2626' : 'var(--border)',
                color: 'var(--text-1)',
                boxShadow: searchOpen ? '0 0 0 3px rgba(220,38,38,0.12)' : 'none',
              }}
              onFocus={() => setSearchOpen(true)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Xóa từ khóa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md cursor-pointer"
                style={{ color: 'var(--text-3)' }}
              >
                <X size={14} />
              </button>
            )}

            <AnimatePresence>
              {searchOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 mt-1.5 z-50">
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="w-max min-w-[260px] max-w-[min(360px,88vw)] rounded-2xl border p-1.5 shadow-2xl"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                  >
                    <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-0.5 pr-0.5">
                      {searchSuggestions.length > 0 ? (
                        searchSuggestions.map(opt => {
                          const isSel = search.trim().toLowerCase() === opt.ten.trim().toLowerCase();
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setSearch(opt.ten);
                                setSearchOpen(false);
                              }}
                              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer whitespace-nowrap"
                              style={{
                                backgroundColor: isSel ? 'rgba(220,38,38,0.1)' : 'transparent',
                                color: isSel ? '#dc2626' : 'var(--text-1)',
                              }}
                              onMouseEnter={e => {
                                if (!isSel) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                              }}
                              onMouseLeave={e => {
                                if (!isSel) e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center overflow-hidden" style={{ backgroundColor: 'var(--bg-sunken)' }}>
                                {opt.image_url ? (
                                  <img src={opt.image_url} alt={opt.ten} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-base opacity-35">🛡️</span>
                                )}
                              </div>
                              <div className="flex-1 min-w-0 pr-1">
                                <div className="text-xs font-bold whitespace-nowrap">{opt.ten}</div>
                                {opt.ten_zh && (
                                  <div className="text-[10.5px] font-chinese whitespace-nowrap" style={{ color: isSel ? '#dc2626' : 'var(--text-3)' }}>
                                    {opt.ten_zh}
                                  </div>
                                )}
                              </div>
                              {isSel && <Check size={14} strokeWidth={2.5} className="shrink-0" />}
                            </button>
                          );
                        })
                      ) : (
                        <div className="py-4 px-3 text-center text-xs whitespace-nowrap" style={{ color: 'var(--text-3)' }}>
                          Không tìm thấy trang bị phù hợp
                        </div>
                      )}
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Segmented pill: Loại */}
          {loais.length > 1 && (
            <div
              className="inline-flex flex-wrap items-center p-1 rounded-xl border"
              style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
              role="group"
              aria-label="Loại trang bị"
            >
              {loais.map(opt => {
                const isActive = filterLoai === opt;
                const acc = opt === 'Tất Cả' ? null : loaiAccent(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFilterLoai(opt)}
                    className="relative px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                    style={{
                      color: isActive
                        ? acc
                          ? acc.color
                          : 'var(--text-1)'
                        : 'var(--text-3)',
                    }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="tb-loai-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-lg shadow-sm"
                        style={{
                          backgroundColor: acc ? acc.bg : 'var(--bg-card)',
                          border: acc ? `1px solid ${acc.border}` : '1px solid transparent',
                        }}
                      />
                    )}
                    <span className="relative z-10">{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Dropdown: Cấp */}
          {caps.length > 1 && (
            <div ref={capRef} className="relative">
              <button
                type="button"
                onClick={() => setCapOpen(v => !v)}
                aria-haspopup="listbox"
                aria-expanded={capOpen}
                className="inline-flex items-center justify-between gap-2 min-w-[120px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                style={
                  filterCap !== 'Tất Cả'
                    ? {
                        backgroundColor: 'rgba(220,38,38,0.1)',
                        borderColor: 'rgba(220,38,38,0.4)',
                        color: '#dc2626',
                      }
                    : {
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: capOpen ? 'rgba(220,38,38,0.45)' : 'var(--border)',
                        color: 'var(--text-1)',
                      }
                }
              >
                <span className="truncate">
                  {filterCap === 'Tất Cả' ? 'Tất cả cấp' : `Cấp ${filterCap}`}
                </span>
                <motion.span
                  animate={{ rotate: capOpen ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="shrink-0 flex opacity-65"
                >
                  <ChevronDown size={14} />
                </motion.span>
              </button>

              <AnimatePresence>
                {capOpen && (
                  <motion.div
                    role="listbox"
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 z-50 mt-2 min-w-full w-max rounded-2xl border p-1.5 shadow-2xl"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-0.5">
                      {caps.map(opt => {
                        const isSel = filterCap === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="option"
                            aria-selected={isSel}
                            onClick={() => {
                              setFilterCap(opt);
                              setCapOpen(false);
                            }}
                            className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                            style={{
                              backgroundColor: isSel ? 'rgba(220,38,38,0.1)' : 'transparent',
                              color: isSel ? '#dc2626' : 'var(--text-1)',
                            }}
                            onMouseEnter={e => {
                              if (!isSel) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                            }}
                            onMouseLeave={e => {
                              if (!isSel) e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            <span>{opt === 'Tất Cả' ? 'Tất cả cấp' : `Cấp ${opt}`}</span>
                            {isSel && <Check size={13} strokeWidth={2.5} className="shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Dropdown: Tên trang bị */}
          {items.length > 0 && (
            <div ref={nameRef} className="relative z-20">
              <button
                type="button"
                onClick={() => setNameOpen(v => !v)}
                aria-haspopup="listbox"
                aria-expanded={nameOpen}
                className="inline-flex items-center justify-between gap-2 min-w-[160px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                style={
                  filterName !== 'Tất Cả'
                    ? {
                        backgroundColor: 'rgba(220,38,38,0.1)',
                        borderColor: 'rgba(220,38,38,0.4)',
                        color: '#dc2626',
                      }
                    : {
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: nameOpen ? 'rgba(220,38,38,0.45)' : 'var(--border)',
                        color: 'var(--text-1)',
                      }
                }
              >
                <span className="truncate max-w-[180px]">
                  {filterName === 'Tất Cả' ? 'Tên trang bị' : filterName}
                </span>
                <motion.span
                  animate={{ rotate: nameOpen ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="shrink-0 flex opacity-65"
                >
                  <ChevronDown size={14} />
                </motion.span>
              </button>

              <AnimatePresence>
                {nameOpen && (
                  <div className="absolute left-1/2 -translate-x-1/2 mt-2 z-50">
                    <motion.div
                      role="listbox"
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="w-max min-w-[230px] max-w-[min(360px,88vw)] rounded-2xl border p-1.5 shadow-2xl"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-strong)',
                      }}
                    >
                      <div className="max-h-72 overflow-y-auto custom-scrollbar pr-0.5">
                        <button
                          type="button"
                          role="option"
                          aria-selected={filterName === 'Tất Cả'}
                          onClick={() => {
                            setFilterName('Tất Cả');
                            setNameOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                          style={{
                            backgroundColor: filterName === 'Tất Cả' ? 'rgba(220,38,38,0.1)' : 'transparent',
                            color: filterName === 'Tất Cả' ? '#dc2626' : 'var(--text-1)',
                          }}
                          onMouseEnter={e => {
                            if (filterName !== 'Tất Cả') e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                          }}
                          onMouseLeave={e => {
                            if (filterName !== 'Tất Cả') e.currentTarget.style.backgroundColor = 'transparent';
                          }}
                        >
                          <span>Tất Cả</span>
                          {filterName === 'Tất Cả' && <Check size={13} strokeWidth={2.5} className="shrink-0" />}
                        </button>

                        {groupedByName.map(({ letter, list }) => (
                          <div key={letter}>
                            <div className="my-1 mx-1.5 h-px" style={{ backgroundColor: 'var(--border)' }} />
                            <div
                              className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-black uppercase tracking-wider"
                              style={{ color: '#2563eb' }}
                            >
                              {letter}
                            </div>
                            <div className="space-y-0.5">
                              {list.map(opt => {
                                const isSel = filterName === opt.ten;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    role="option"
                                    aria-selected={isSel}
                                    onClick={() => {
                                      setFilterName(opt.ten);
                                      setNameOpen(false);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer whitespace-nowrap"
                                    style={{
                                      backgroundColor: isSel ? 'rgba(220,38,38,0.1)' : 'transparent',
                                      color: isSel ? '#dc2626' : 'var(--text-1)',
                                    }}
                                    onMouseEnter={e => {
                                      if (!isSel) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                                    }}
                                    onMouseLeave={e => {
                                      if (!isSel) e.currentTarget.style.backgroundColor = 'transparent';
                                    }}
                                  >
                                    <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center overflow-hidden" style={{ backgroundColor: 'var(--bg-sunken)' }}>
                                      {opt.image_url ? (
                                        <img src={opt.image_url} alt={opt.ten} className="w-full h-full object-cover" />
                                      ) : (
                                        <span className="text-base opacity-35">🛡️</span>
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0 pr-1">
                                      <div className="text-xs font-bold whitespace-nowrap">{opt.ten}</div>
                                      <div className="text-[10.5px] whitespace-nowrap" style={{ color: isSel ? '#dc2626' : 'var(--text-3)' }}>
                                        {[opt.slot, opt.cap ? `Cấp ${opt.cap}` : null].filter(Boolean).join(' · ')}
                                      </div>
                                    </div>
                                    {isSel && <Check size={14} strokeWidth={2.5} className="shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}

          <AnimatePresence>
            {hasFilter && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.15 }}
                onClick={() => {
                  setSearch('');
                  setFilterLoai('Tất Cả');
                  setFilterCap('Tất Cả');
                  setFilterName('Tất Cả');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer border transition-colors"
                style={{
                  color: '#dc2626',
                  borderColor: 'rgba(220,38,38,0.28)',
                  backgroundColor: 'rgba(220,38,38,0.06)',
                }}
              >
                <X size={13} /> Xóa lọc
              </motion.button>
            )}
          </AnimatePresence>

          <span
            className="ml-auto text-xs font-semibold px-2.5 py-1.5 rounded-lg border whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-sunken)',
              borderColor: 'var(--border)',
              color: 'var(--text-2)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <strong style={{ color: 'var(--text-1)' }}>{filtered.length}</strong> / {items.length} trang bị
          </span>
        </div>

        <div className="h-px w-full" style={{ backgroundColor: 'var(--border)' }} />

        {/* Hàng 2: Slot chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SLOTS.map(slot => {
            const isActive = activeSlot === slot;
            return (
              <motion.button
                key={slot}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  setActiveSlot(slot);
                  setSelected(null);
                }}
                className="px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all border whitespace-nowrap"
                style={
                  isActive
                    ? {
                        backgroundColor: 'rgba(220,38,38,0.12)',
                        borderColor: 'rgba(220,38,38,0.42)',
                        color: '#dc2626',
                        boxShadow: '0 3px 10px -2px rgba(220,38,38,0.2)',
                      }
                    : {
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: 'var(--border)',
                        color: 'var(--text-2)',
                      }
                }
              >
                {slot}
              </motion.button>
            );
          })}
        </div>

        <div
          className="pt-2 border-t flex items-center gap-1.5 text-[11.5px]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}
        >
          <GitCompareArrows size={12} style={{ color: '#dc2626' }} className="shrink-0" />
          <span>
            Giữ{' '}
            <kbd
              className="px-1.5 py-0.5 rounded border text-[10.5px] font-bold"
              style={{
                backgroundColor: 'var(--bg-sunken)',
                borderColor: 'var(--border)',
                color: 'var(--text-2)',
              }}
            >
              Ctrl
            </kbd>{' '}
            + click vào trang bị để chọn so sánh (tối đa 3).
          </span>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-3">
          {Array.from({ length: 14 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border p-3 h-[230px] animate-pulse"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
            >
              <div
                className="w-[92px] h-[92px] mx-auto rounded-xl mb-2.5"
                style={{ backgroundColor: 'var(--bg-sunken)' }}
              />
              <div
                className="h-4 w-3/4 mx-auto rounded mb-3"
                style={{ backgroundColor: 'var(--bg-sunken)' }}
              />
              <div className="space-y-2">
                <div className="h-3 w-full rounded" style={{ backgroundColor: 'var(--bg-sunken)' }} />
                <div className="h-3 w-5/6 rounded" style={{ backgroundColor: 'var(--bg-sunken)' }} />
                <div className="h-3 w-4/5 rounded" style={{ backgroundColor: 'var(--bg-sunken)' }} />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="rounded-2xl border py-20 text-center flex flex-col items-center gap-2"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <span className="text-4xl opacity-25">🛡️</span>
          <p className="text-sm font-medium" style={{ color: 'var(--text-3)' }}>
            Không tìm thấy trang bị phù hợp
          </p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeSlot}-${filterLoai}-${filterCap}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-3"
          >
            {filtered.map(item => {
              const acc = loaiAccent(item.loai);
              const isHovered = hoveredId === item.id;
              const isCompared = compareItems.some(c => c.id === item.id);
              const statLines = parseStatLines(item.chi_tiet).slice(0, 5);

              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={e => {
                    if (e.ctrlKey || e.metaKey) {
                      e.preventDefault();
                      window.getSelection()?.removeAllRanges();
                      toggleCompare(item);
                      return;
                    }
                    setSelected(item);
                  }}
                  title={
                    isCompared
                      ? 'Ctrl + Click để bỏ chọn so sánh'
                      : 'Ctrl + Click để chọn so sánh'
                  }
                  className="group rounded-2xl border p-3 flex flex-col cursor-pointer transition-all duration-200 select-none"
                  style={{
                    backgroundColor: isCompared
                      ? 'rgba(220,38,38,0.06)'
                      : isHovered
                        ? acc.hoverBg
                        : 'var(--bg-card)',
                    borderColor: isCompared
                      ? '#dc2626'
                      : isHovered
                        ? acc.border
                        : 'var(--border)',
                    boxShadow: isCompared
                      ? '0 8px 22px -10px rgba(220,38,38,0.35)'
                      : isHovered
                        ? `0 10px 24px -12px ${acc.glow}`
                        : '0 1px 2px rgba(0,0,0,0.04)',
                    transform: isHovered ? 'translateY(-2px)' : 'none',
                  }}
                >
                  {/* Ảnh */}
                  <div className="flex justify-center mb-2.5">
                    <div
                      className="w-[92px] h-[92px] rounded-xl overflow-hidden border transition-transform duration-300"
                      style={{
                        borderColor: isCompared ? '#dc2626' : 'var(--border)',
                        backgroundColor: 'var(--bg-sunken)',
                        boxShadow: '0 4px 12px -4px rgba(0,0,0,0.22)',
                        transform: isHovered ? 'scale(1.06)' : 'scale(1)',
                      }}
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.ten}
                          className="w-full h-full object-cover block"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl opacity-25">
                          🛡️
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center justify-center gap-1 mb-2">
                    {item.cap && (
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold border whitespace-nowrap shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-1)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        Cấp {item.cap}
                      </span>
                    )}
                    <LoaiPill loai={item.loai} size="sm" />
                    {item.slot && (
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold border whitespace-nowrap shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {item.slot}
                      </span>
                    )}
                  </div>

                  {/* Chỉ số */}
                  {statLines.length > 0 && (
                    <ul
                      className="pt-2.5 border-t space-y-1 text-[12.5px] leading-snug"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      {statLines.map((st, idx) => (
                        <li
                          key={idx}
                          className="flex items-baseline justify-between gap-2"
                          style={{ color: 'var(--text-2)' }}
                        >
                          <span className="truncate">{st.label}</span>
                          {st.value && (
                            <b
                              className="shrink-0 font-bold"
                              style={{ color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}
                            >
                              {st.value}
                            </b>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Modal chi tiết trang bị */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 8, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl shadow-2xl border w-full max-w-xl overflow-hidden"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className="flex items-start gap-4 p-5 border-b"
                style={{ borderColor: 'var(--border)' }}
              >
                <div
                  className="w-20 h-20 rounded-xl overflow-hidden border shrink-0"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-sunken)',
                    boxShadow: '0 4px 12px -4px rgba(0,0,0,0.22)',
                  }}
                >
                  {selected.image_url ? (
                    <img
                      src={selected.image_url}
                      alt={selected.ten}
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl opacity-25">
                      🛡️
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3
                    className="text-xl leading-tight"
                    style={{
                      color: 'var(--text-1)',
                      fontFamily: 'var(--font-skill)',
                      fontWeight: 100,
                    }}
                  >
                    {selected.ten}
                  </h3>
                  {selected.ten_zh && (
                    <p className="text-sm font-chinese mt-0.5" style={{ color: 'var(--text-3)' }}>
                      {selected.ten_zh}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <LoaiPill loai={selected.loai} size="md" />
                    {selected.cap && (
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold border"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-1)',
                        }}
                      >
                        Cấp {selected.cap}
                      </span>
                    )}
                    {selected.slot && (
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {selected.slot}
                      </span>
                    )}
                    {(selected as any).mua_giai && (
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {(selected as any).mua_giai}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-1.5 rounded-lg cursor-pointer transition-colors shrink-0"
                  style={{ color: '#dc2626' }}
                  aria-label="Đóng"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
                {selected.mo_ta && (
                  <div
                    className="rounded-xl border p-3.5 text-sm leading-relaxed"
                    style={{
                      backgroundColor: 'var(--bg-sunken)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-1)',
                    }}
                  >
                    {highlightText(selected.mo_ta)}
                  </div>
                )}

                {selected.chi_tiet && (
                  <div>
                    <p
                      className="text-xs font-black uppercase tracking-widest mb-2.5"
                      style={{ color: 'var(--text-3)' }}
                    >
                      Chỉ số trang bị
                    </p>
                    <div
                      className="rounded-xl border divide-y overflow-hidden"
                      style={{
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      {parseStatLines(selected.chi_tiet).map((st, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <span style={{ color: 'var(--text-2)' }}>{st.label}</span>
                          {st.value && (
                            <b
                              className="font-bold shrink-0"
                              style={{ color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}
                            >
                              {st.value}
                            </b>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 pb-5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelected(null)}
                  className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-red-600/20 text-sm cursor-pointer"
                >
                  Đóng lại
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thanh so sánh nhanh nổi phía dưới */}
      <AnimatePresence>
        {compareItems.length > 0 && !compareOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[90] flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-2xl max-w-[calc(100vw-32px)]"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-strong)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <div className="flex items-center gap-1.5">
              {compareItems.map(item => (
                <div key={item.id} className="relative">
                  <div
                    className="w-10 h-10 rounded-lg overflow-hidden border flex items-center justify-center"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-sunken)' }}
                    title={item.ten}
                  >
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.ten} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg">🛡️</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCompare(item)}
                    aria-label={`Bỏ ${item.ten}`}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center cursor-pointer shadow"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
            <span className="text-xs font-bold whitespace-nowrap" style={{ color: 'var(--text-2)' }}>
              Đang chọn <strong style={{ color: '#dc2626' }}>{compareItems.length}</strong>/3
            </span>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white cursor-pointer transition-colors"
              style={{ backgroundColor: '#dc2626' }}
            >
              <GitCompareArrows size={14} /> So sánh ngay
            </button>
            <button
              type="button"
              onClick={() => setCompareItems([])}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer border transition-colors"
              style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}
            >
              Xóa
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal so sánh nhanh trang bị */}
      <AnimatePresence>
        {compareOpen && compareItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-sm z-[110] flex items-center justify-center p-4"
            onClick={() => setCompareOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 12, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl shadow-2xl max-w-6xl w-full max-h-[88vh] flex flex-col overflow-hidden border"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
              onClick={e => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between gap-3 px-6 py-4 border-b"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex items-center gap-2.5">
                  <GitCompareArrows size={18} style={{ color: '#dc2626' }} />
                  <h3 className="text-base font-black" style={{ color: 'var(--text-1)' }}>
                    So sánh trang bị ({compareItems.length}/3)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  className="p-1.5 rounded-lg cursor-pointer"
                  style={{ color: '#dc2626' }}
                  aria-label="Đóng so sánh"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="px-5 pb-5 pt-0 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                <div
                  className={`grid grid-cols-1 gap-4 pt-4 ${
                    compareItems.length === 1
                      ? 'max-w-lg mx-auto'
                      : compareItems.length === 2
                        ? 'md:grid-cols-2'
                        : 'md:grid-cols-3'
                  }`}
                >
                  {compareItems.map(item => {
                    const acc = loaiAccent(item.loai);
                    const statLines = parseStatLines(item.chi_tiet);
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border flex flex-col"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: acc.border,
                        }}
                      >
                        <div
                          className="sticky top-0 z-10 flex items-start gap-3 p-3.5 rounded-t-2xl border-b"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: acc.border,
                          }}
                        >
                          <div
                            className="w-12 h-12 rounded-lg overflow-hidden border shrink-0"
                            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-sunken)' }}
                          >
                            {item.image_url ? (
                              <img src={item.image_url} alt={item.ten} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xl opacity-25">
                                🛡️
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4
                              className="text-base leading-tight"
                              style={{
                                color: 'var(--text-1)',
                                fontFamily: 'var(--font-skill)',
                                fontWeight: 100,
                              }}
                            >
                              {item.ten}
                            </h4>
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {item.cap && (
                                <span
                                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold border"
                                  style={{
                                    backgroundColor: 'var(--bg-sunken)',
                                    borderColor: 'var(--border)',
                                    color: 'var(--text-1)',
                                  }}
                                >
                                  Cấp {item.cap}
                                </span>
                              )}
                              <LoaiPill loai={item.loai} size="sm" />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCompare(item)}
                            className="p-1 rounded-lg cursor-pointer"
                            style={{ color: 'var(--text-3)' }}
                            title="Bỏ khỏi so sánh"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        <div className="p-4 space-y-3 flex-1">
                          {item.mo_ta && (
                            <div className="text-[13px] leading-relaxed" style={{ color: 'var(--text-1)' }}>
                              {highlightText(item.mo_ta)}
                            </div>
                          )}
                          {statLines.length > 0 && (
                            <div
                              className="pt-2.5 border-t space-y-1.5 text-[13px]"
                              style={{ borderColor: 'var(--border)' }}
                            >
                              {statLines.map((st, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-baseline justify-between gap-2"
                                  style={{ color: 'var(--text-2)' }}
                                >
                                  <span>{st.label}</span>
                                  {st.value && (
                                    <b style={{ color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
                                      {st.value}
                                    </b>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                className="px-6 py-4 border-t flex items-center justify-end gap-2.5"
                style={{ borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setCompareItems([]);
                    setCompareOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl text-sm font-semibold border cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-2)' }}
                >
                  Xóa danh sách
                </button>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  className="px-5 py-2 rounded-xl text-sm font-bold text-white cursor-pointer"
                  style={{ backgroundColor: '#dc2626' }}
                >
                  Đóng lại
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
