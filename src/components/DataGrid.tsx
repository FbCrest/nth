import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ChevronDown, Check, X, LayoutGrid, List, GitCompareArrows, Flame, Sword, Leaf, Droplets, Mountain, Infinity as InfinityIcon, Star } from 'lucide-react';
import { GameItem } from '../types';

interface DataGridProps { 
  title?: string; 
  items: GameItem[]; 
  isNoiCong?: boolean;
  isTuyetKy?: boolean;
  selectedItem?: GameItem | null;
  setSelectedItem?: (item: GameItem | null) => void;
}

// Element badge colors — softer, works on both light/dark
const elBadge = (el?: string): { bg: string; color: string; rainbow?: boolean } => {
  if (!el) return { bg: 'rgba(107,114,128,0.12)', color: '#374151' };
  if (el === 'Linh Hoạt') return { bg: '', color: '', rainbow: true };
  // Lấy hệ đầu tiên nếu là hệ kép (Kim - Hoả → Kim)
  const primary = el.split(/[-–]/)[0].trim();
  if (primary === 'Hỏa')  return { bg: 'rgba(239,68,68,0.15)',   color: '#b91c1c' };
  if (primary === 'Kim')  return { bg: 'rgba(234,179,8,0.15)',   color: '#854d0e' };
  if (primary === 'Mộc')  return { bg: 'rgba(34,197,94,0.15)',   color: '#15803d' };
  if (primary === 'Thủy') return { bg: 'rgba(59,130,246,0.15)',  color: '#1e40af' };
  if (primary === 'Thổ')  return { bg: 'rgba(180,120,60,0.15)',  color: '#78350f' };
  return { bg: 'rgba(107,114,128,0.12)', color: '#374151' };
};

const rareBadge = (type?: string): { bg: string; color: string } => {
  if (type === 'Hiếm') return { bg: 'rgba(168,85,247,0.15)', color: '#6b21a8' };  // tím
  return { bg: 'rgba(239,68,68,0.1)', color: '#dc2626' };  // đỏ cho Thường, PVE, PVP, etc.
};

const SECT_META: Record<string, { icon?: string; color: string; textColor?: string }> = {
  'Cửu Linh':    { icon: '/images/icon-phai/cuu-linh.png',    color: '#8663aa' },
  'Hồng Âm':     { icon: '/images/icon-phai/hong-am.png',     color: '#f4c70a', textColor: '#a16207' },
  'Huyết Hà':    { icon: '/images/icon-phai/huyet-ha.png',    color: '#ea6b66', textColor: '#c0392b' },
  'Huyền Cơ':    { icon: '/images/icon-phai/huyen-co.png',    color: '#ece69d', textColor: '#854d0e' },
  'Long Ngâm':   { icon: '/images/icon-phai/long-ngam.png',   color: '#52bc9d', textColor: '#0f766e' },
  'Thần Tương':  { icon: '/images/icon-phai/than-tuong.png',  color: '#446fb5' },
  'Thiết Y':     { icon: '/images/icon-phai/thiet-y.png',     color: '#fdd47d', textColor: '#b45309' },
  'Thương Lan':  { icon: '/images/icon-phai/thuong-lang.png', color: '#756fb0' },
  'Toái Mộng':   { icon: '/images/icon-phai/toai-mong.png',   color: '#94cbd2', textColor: '#0e7490' },
  'Tố Vấn':      { icon: '/images/icon-phai/to-van.png',      color: '#e5acaa', textColor: '#be185d' },
  'Triều Quang': { icon: '/images/icon-phai/trieu-quang.png', color: '#88b1de', textColor: '#1d4ed8' },
  'Giang Hồ':    { color: '#dc2626' },
  'Bách Gia':    { color: '#dc2626' },
  'Vô Niệm Môn': { color: '#6d28d9' },
  'Tương Tư Môn': { color: '#b45309' },
  'Bình Thiên Môn': { color: '#0f766e' },
  'Tiêu Dao':    { color: '#1d4ed8' },
  'Phượng Thành': { color: '#be185d' },
  'Quần Hiệp':   { color: '#be185d' },
  'Vô Phong Môn': { color: '#334155' },
  'Long Môn Khách Sạn': { color: '#475569' },
};

const sectAccent = (sect?: string): { border: string; hoverBg: string; glow: string; color: string; bg: string; gradient: string; icon?: string; dotColor: string } => {
  const s = (sect ?? '').trim();
  const meta = SECT_META[s];
  if (meta) {
    const dot = meta.color;
    const text = meta.textColor ?? meta.color;
    return {
      icon: meta.icon,
      dotColor: dot,
      color: text,
      border: `${dot}66`,
      bg: `${dot}22`,
      hoverBg: `${dot}12`,
      glow: `${dot}38`,
      gradient: `linear-gradient(135deg, ${dot}26, ${dot}10)`,
    };
  }
  return {
    dotColor: '#dc2626',
    color: '#dc2626',
    border: 'rgba(220,38,38,0.36)',
    hoverBg: 'rgba(220,38,38,0.05)',
    glow: 'rgba(220,38,38,0.16)',
    bg: 'rgba(220,38,38,0.1)',
    gradient: 'linear-gradient(135deg, rgba(220,38,38,0.14), rgba(239,68,68,0.06))',
  };
};

function SectPill({ sect, size = 'md' }: { sect?: string; size?: 'sm' | 'md' }) {
  const acc = sectAccent(sect);
  const cls = size === 'sm'
    ? 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0'
    : 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap shrink-0';
  return (
    <span
      className={cls}
      style={{
        background: acc.gradient,
        color: acc.color,
        border: `1px solid ${acc.border}`,
        boxShadow: `0 2px 8px -3px ${acc.glow}`,
      }}
    >
      {acc.icon ? (
        <img src={acc.icon} alt="" className={size === 'sm' ? 'w-3.5 h-3.5 object-contain shrink-0' : 'w-4 h-4 object-contain shrink-0'} />
      ) : (
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: acc.dotColor }} />
      )}
      {sect || '—'}
    </span>
  );
}

function ModePill({ type, size = 'md' }: { type?: string; size?: 'sm' | 'md' }) {
  const t = (type ?? '').trim();
  const cls = size === 'sm'
    ? 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0'
    : 'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap shrink-0';
  if (t === 'PVP') {
    return (
      <span
        className={cls}
        style={{
          background: 'linear-gradient(135deg, rgba(220,38,38,0.16), rgba(244,63,94,0.08))',
          color: '#dc2626',
          border: '1px solid rgba(220,38,38,0.38)',
        }}
      >
        PVP
      </span>
    );
  }
  if (t === 'PVE') {
    return (
      <span
        className={cls}
        style={{
          background: 'linear-gradient(135deg, rgba(22,163,74,0.16), rgba(16,185,129,0.08))',
          color: '#15803d',
          border: '1px solid rgba(22,163,74,0.38)',
        }}
      >
        PVE
      </span>
    );
  }
  if (t === 'PVE - PVP') {
    return (
      <span
        className={cls}
        style={{
          background: 'linear-gradient(135deg, rgba(124,58,237,0.16), rgba(59,130,246,0.1))',
          color: '#6d28d9',
          border: '1px solid rgba(124,58,237,0.38)',
        }}
      >
        PVE · PVP
      </span>
    );
  }
  if (t === 'Hỗ Trợ') {
    return (
      <span
        className={cls}
        style={{
          background: 'linear-gradient(135deg, rgba(14,165,233,0.16), rgba(59,130,246,0.08))',
          color: '#0369a1',
          border: '1px solid rgba(14,165,233,0.38)',
        }}
      >
        Hỗ Trợ
      </span>
    );
  }
  return (
    <span
      className={cls}
      style={{
        backgroundColor: 'var(--bg-sunken)',
        color: 'var(--text-2)',
        border: '1px solid var(--border)',
      }}
    >
      {t || '—'}
    </span>
  );
}

const elAccent = (el?: string): { border: string; hoverBg: string; glow: string; color: string; bg: string; gradient: string; rainbow?: boolean } => {
  if (!el) return { border: 'rgba(107,114,128,0.32)', hoverBg: 'rgba(107,114,128,0.05)', glow: 'rgba(107,114,128,0.18)', color: '#374151', bg: 'rgba(107,114,128,0.12)', gradient: 'linear-gradient(135deg, rgba(107,114,128,0.14), rgba(107,114,128,0.06))' };
  if (el === 'Linh Hoạt') return { border: 'rgba(124,58,237,0.5)', hoverBg: 'rgba(124,58,237,0.06)', glow: 'rgba(124,58,237,0.22)', color: '#7c3aed', bg: 'rgba(124,58,237,0.12)', gradient: 'linear-gradient(135deg, #7c3aed, #2563eb)', rainbow: true };
  const primary = el.split(/[-–]/)[0].trim();
  if (primary === 'Hỏa')  return { border: 'rgba(239,68,68,0.42)',  hoverBg: 'rgba(239,68,68,0.06)',  glow: 'rgba(239,68,68,0.22)',  color: '#b91c1c', bg: 'rgba(239,68,68,0.13)',  gradient: 'linear-gradient(135deg, rgba(239,68,68,0.18), rgba(249,115,22,0.08))' };
  if (primary === 'Kim')  return { border: 'rgba(234,179,8,0.5)',   hoverBg: 'rgba(234,179,8,0.07)',  glow: 'rgba(234,179,8,0.24)',  color: '#854d0e', bg: 'rgba(234,179,8,0.14)',  gradient: 'linear-gradient(135deg, rgba(234,179,8,0.2), rgba(245,158,11,0.08))' };
  if (primary === 'Mộc')  return { border: 'rgba(34,197,94,0.44)',  hoverBg: 'rgba(34,197,94,0.06)',  glow: 'rgba(34,197,94,0.22)',  color: '#15803d', bg: 'rgba(34,197,94,0.13)',  gradient: 'linear-gradient(135deg, rgba(34,197,94,0.18), rgba(16,185,129,0.08))' };
  if (primary === 'Thủy') return { border: 'rgba(59,130,246,0.44)', hoverBg: 'rgba(59,130,246,0.06)', glow: 'rgba(59,130,246,0.22)', color: '#1e40af', bg: 'rgba(59,130,246,0.13)', gradient: 'linear-gradient(135deg, rgba(59,130,246,0.18), rgba(14,165,233,0.08))' };
  if (primary === 'Thổ')  return { border: 'rgba(180,120,60,0.48)', hoverBg: 'rgba(180,120,60,0.08)', glow: 'rgba(180,120,60,0.22)', color: '#78350f', bg: 'rgba(180,120,60,0.14)', gradient: 'linear-gradient(135deg, rgba(180,120,60,0.2), rgba(217,119,6,0.08))' };
  return { border: 'rgba(107,114,128,0.32)', hoverBg: 'rgba(107,114,128,0.05)', glow: 'rgba(107,114,128,0.18)', color: '#374151', bg: 'rgba(107,114,128,0.12)', gradient: 'linear-gradient(135deg, rgba(107,114,128,0.14), rgba(107,114,128,0.06))' };
};

function ElementIcon({ element, size = 12 }: { element?: string; size?: number }) {
  if (!element) return null;
  if (element === 'Linh Hoạt') return <InfinityIcon size={size} className="shrink-0" />;
  const primary = element.split(/[-–]/)[0].trim();
  if (primary === 'Hỏa') return <Flame size={size} className="shrink-0" />;
  if (primary === 'Kim') return <Sword size={size} className="shrink-0" />;
  if (primary === 'Mộc') return <Leaf size={size} className="shrink-0" />;
  if (primary === 'Thủy') return <Droplets size={size} className="shrink-0" />;
  if (primary === 'Thổ') return <Mountain size={size} className="shrink-0" />;
  return null;
}

function ElementPill({ element, showPrefix = false, size = 'md' }: { element?: string; showPrefix?: boolean; size?: 'sm' | 'md' }) {
  const acc = elAccent(element);
  const cls = size === 'sm'
    ? 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0'
    : 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap shrink-0';
  if (acc.rainbow) {
    return (
      <span
        className={`${cls} text-white`}
        style={{
          background: acc.gradient,
          boxShadow: `0 2px 10px -2px ${acc.glow}`,
        }}
      >
        <ElementIcon element={element} size={size === 'sm' ? 11 : 12} />
        {element}
      </span>
    );
  }
  return (
    <span
      className={cls}
      style={{
        background: acc.gradient,
        color: acc.color,
        border: `1px solid ${acc.border}`,
        boxShadow: `0 2px 8px -3px ${acc.glow}`,
      }}
    >
      <ElementIcon element={element} size={size === 'sm' ? 11 : 12} />
      {showPrefix && element ? `Hệ ${element}` : element || '—'}
    </span>
  );
}

function RarityPill({ type, hovered = false, size = 'md' }: { type?: string; hovered?: boolean; size?: 'sm' | 'md' }) {
  const isRare = type === 'Hiếm';
  const cls = size === 'sm'
    ? 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0'
    : 'inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0';
  if (isRare) {
    return (
      <span
        className={`dg-rare-badge ${hovered ? 'is-shimmer' : ''} ${cls}`}
        style={{
          background: 'linear-gradient(135deg, rgba(168,85,247,0.22), rgba(217,70,239,0.14))',
          color: '#7e22ce',
          border: '1px solid rgba(168,85,247,0.48)',
          boxShadow: '0 2px 10px -3px rgba(168,85,247,0.38)',
        }}
      >
        <Star size={size === 'sm' ? 10 : 11} fill="currentColor" strokeWidth={2} className="shrink-0" />
        <span className="relative z-10">{type}</span>
      </span>
    );
  }
  return (
    <span
      className={cls}
      style={{
        backgroundColor: 'var(--bg-sunken)',
        color: 'var(--text-2)',
        border: '1px solid var(--border)',
      }}
    >
      {type || '—'}
    </span>
  );
}

const QUICK_ELEMENTS = ['Tất Cả', 'Hỏa', 'Kim', 'Mộc', 'Thủy', 'Thổ', 'Linh Hoạt'];
const QUICK_KEYWORDS: { label: string; match: (item: GameItem) => boolean }[] = [
  {
    label: 'Tăng Sát Thương',
    match: item => {
      const statsText = (item.stats ?? []).join(' ').toLowerCase();
      const detailsText = (item.details ?? '').toLowerCase();
      return (
        statsText.includes('tăng sát thương') ||
        statsText.includes('sát thương kỹ năng') ||
        statsText.includes('sát thương phạm vi') ||
        statsText.includes('gây sát thương') ||
        statsText.includes('cường hóa toàn kỹ năng') ||
        statsText === 'sát thương' ||
        detailsText.includes('sát thương gây ra tăng') ||
        detailsText.includes('sát thương/trị liệu tăng') ||
        detailsText.includes('tăng cường toàn bộ kỹ năng')
      );
    },
  },
  {
    label: 'Chí Mạng',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      const withoutResist = all.replace(/kháng\s+chí\s+mạng/g, '');
      return withoutResist.includes('chí mạng') || withoutResist.includes('hội tâm');
    },
  },
  {
    label: 'Khắc Boss',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('khắc boss') || all.includes('khắc chế boss') || all.includes('thủ lĩnh');
    },
  },
  {
    label: 'Khắc Phái',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('khắc phái') || all.includes('khắc chế môn phái') || all.includes('khắc chế lưu phái') || all.includes('khắc chế toàn lưu phái');
    },
  },
  {
    label: 'Tấn Công',
    match: item => {
      const statsText = (item.stats ?? []).join(' ').toLowerCase();
      const detailsText = (item.details ?? '').toLowerCase();
      return statsText.includes('tấn công') || /tăng\s+[\d.,]+%\s+tấn công|tấn công\s+tăng/.test(detailsText);
    },
  },
  {
    label: 'Giảm Sát Thương',
    match: item => {
      const statsText = (item.stats ?? []).join(' ').toLowerCase();
      const detailsText = (item.details ?? '').toLowerCase();
      return statsText.includes('giảm sát thương') || statsText.includes('kháng chí mạng') || detailsText.includes('giảm sát thương phải chịu');
    },
  },
  {
    label: 'Trị Liệu',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('trị liệu') || all.includes('hồi máu') || all.includes('hồi phục');
    },
  },
  {
    label: 'Khiên',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('khiên') || all.includes('lá chắn');
    },
  },
];

const SKILL_QUICK_KEYWORDS: { label: string; match: (item: GameItem) => boolean }[] = [
  {
    label: 'Bá Thể',
    match: item => `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase().includes('bá thể'),
  },
  {
    label: 'Giảm Sát Thương',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('giảm sát thương') || all.includes('giảm thương');
    },
  },
  {
    label: 'Trị Liệu',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('trị liệu') || all.includes('hồi máu') || all.includes('hồi phục');
    },
  },
  {
    label: 'Khống Chế',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return (all.includes('khống chế') && !all.includes('giải khống') && !all.includes('miễn khống')) || all.includes('đánh ngã') || all.includes('định thân');
    },
  },
  {
    label: 'Vô Địch',
    match: item => `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase().includes('vô địch'),
  },
  {
    label: 'Khiên',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('khiên') || all.includes('lá chắn');
    },
  },
  {
    label: 'Thừa Ảnh',
    match: item => `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase().includes('thừa ảnh'),
  },
  {
    label: 'Dịch Chuyển',
    match: item => `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase().includes('dịch chuyển'),
  },
  {
    label: 'Giải Khống',
    match: item => {
      const all = `${(item.stats ?? []).join(' ')} ${item.details ?? ''}`.toLowerCase();
      return all.includes('giải khống') || all.includes('miễn khống');
    },
  },
];

// Component vùng nội dung có scroll + indicator
function ScrollableContent({ children, label }: { children: React.ReactNode; label: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', checkScroll);
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', checkScroll); ro.disconnect(); };
  }, [children]);

  return (
    <div className="lg:col-span-2">
      <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: 'var(--text-3)' }}>{label}</p>
      <div className="relative rounded-xl border" style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}>
        <div
          ref={scrollRef}
          className="p-4 overflow-y-auto custom-scrollbar"
          style={{ maxHeight: '280px' }}
        >
          {children}
        </div>
        {/* Scroll indicator */}
        <AnimatePresence>
          {canScrollDown && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute bottom-0 left-0 right-0 flex justify-center pb-1 pt-8 rounded-b-xl pointer-events-none"
              style={{ background: 'linear-gradient(to bottom, transparent, var(--bg-sunken))' }}
            >
              <motion.div
                animate={{ y: [0, 4, 0] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
                className="flex flex-col items-center"
                style={{ gap: '-4px' }}
              >
                <ChevronDown size={14} style={{ color: 'var(--text-3)', opacity: 0.35, marginBottom: '-8px' }} />
                <ChevronDown size={16} style={{ color: 'var(--text-3)', opacity: 0.6, marginBottom: '-8px' }} />
                <ChevronDown size={18} style={{ color: 'var(--text-3)', opacity: 1 }} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const SKILL_VARIANT_GROUPS: Record<string, string[]> = {
  // Kỹ Năng Giang Hồ
  'Lãm Tước · Phản Kích': ['Phản Kích · Kiếm', 'Phản Kích · Song Đao', 'Phản Kích · Cung', 'Phản Kích · Ô'],
  'Bất Công': ['Bất Công · Kiếm'],
  'Minh Kiêu Chỉ': ['Minh Kiêu Chỉ · Cung'],
  'Phi Quang Truy Vũ': ['Phi Quang Truy Vũ · Cung'],
  // Tuyệt Kỹ
  'Thanh Kiếm Minh Hoàng · Tài': ['Thanh Kiếm Minh Hoàng · Tế'],
};

const SKILL_CHILD_TO_PARENT: Record<string, string> = Object.entries(SKILL_VARIANT_GROUPS).reduce(
  (acc, [parent, children]) => {
    children.forEach(c => { acc[c] = parent; });
    return acc;
  },
  {} as Record<string, string>
);

function SmoothHeightBox({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const update = () => {
      const next = Math.ceil(el.scrollHeight);
      if (next > 0) setHeight(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <motion.div
      animate={{ height }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      style={{ flex: '0 1 auto' }}
      className="overflow-y-auto overflow-x-auto custom-scrollbar min-h-0"
    >
      <div ref={innerRef} className={className}>{children}</div>
    </motion.div>
  );
}

export default function DataGrid({ title, items, isNoiCong = false, isTuyetKy = false, selectedItem: externalSelectedItem, setSelectedItem: externalSetSelectedItem }: DataGridProps) {
  const [internalSelectedItem, setInternalSelectedItem] = useState<GameItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({ name: 'Tất Cả', element: 'Tất Cả', type: 'Tất Cả', stat: 'Tất Cả', effect: 'Tất Cả' });
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'detail' | 'stats' | 'upgrade'>('detail');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>(() => {
    try {
      const saved = localStorage.getItem('nth_noicong_view_mode');
      return saved === 'grid' ? 'grid' : 'table';
    } catch {
      return 'table';
    }
  });
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [compareItems, setCompareItems] = useState<GameItem[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareTab, setCompareTab] = useState<'content' | 'detail' | 'upgrade'>('content');
  const [compareSearch, setCompareSearch] = useState('');
  const [comparePickerOpen, setComparePickerOpen] = useState<'search' | 'dropdown' | null>(null);
  const [mainSearchOpen, setMainSearchOpen] = useState(false);
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const comparePickerRef = useRef<HTMLDivElement>(null);
  const mainSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mainSearchOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (mainSearchRef.current && !mainSearchRef.current.contains(e.target as Node)) {
        setMainSearchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMainSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [mainSearchOpen]);

  const mainSearchSuggestions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...items]
      .filter(it => {
        if (!q) return true;
        return (
          it.name.toLowerCase().includes(q) ||
          (it.nameZh ?? '').toLowerCase().includes(q) ||
          (it.monPhai ?? '').toLowerCase().includes(q) ||
          (it.element ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [items, searchTerm]);

  const groupedAllItems = useMemo(() => {
    const grouped: Record<string, GameItem[]> = {};
    [...items]
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
      .forEach(opt => {
        const letter = (opt.name.trim()[0] || '#').toUpperCase();
        (grouped[letter] ??= []).push(opt);
      });
    return Object.keys(grouped)
      .sort((a, b) => a.localeCompare(b, 'vi'))
      .map(letter => ({ letter, list: grouped[letter] }));
  }, [items]);

  useEffect(() => {
    if (!compareOpen) {
      setCompareSearch('');
      setComparePickerOpen(null);
    }
  }, [compareOpen]);

  useEffect(() => {
    if (!comparePickerOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (comparePickerRef.current && !comparePickerRef.current.contains(e.target as Node)) {
        setComparePickerOpen(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setComparePickerOpen(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [comparePickerOpen]);

  const compareCandidateItems = useMemo(() => {
    const q = compareSearch.trim().toLowerCase();
    return [...items]
      .filter(it => {
        if (!q) return true;
        return (
          it.name.toLowerCase().includes(q) ||
          (it.nameZh ?? '').toLowerCase().includes(q) ||
          (it.monPhai ?? '').toLowerCase().includes(q) ||
          (it.element ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [items, compareSearch]);

  const toggleExpandParent = (name: string) => {
    setExpandedParents(prev => ({ ...prev, [name]: !prev[name] }));
  };

  useEffect(() => {
    try {
      localStorage.setItem('nth_noicong_view_mode', viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  const toggleCompare = (item: GameItem) => {
    setCompareItems(prev => {
      const key = getItemKey(item);
      const exists = prev.some(i => getItemKey(i) === key);
      if (exists) return prev.filter(i => getItemKey(i) !== key);
      if (prev.length >= 3) return prev;
      return [...prev, item];
    });
  };

  // Use external state if provided, otherwise use internal state
  const selectedItem = externalSelectedItem ?? internalSelectedItem;
  const setSelectedItem = externalSetSelectedItem ?? setInternalSelectedItem;

  // Reset modal tab when item changes
  useEffect(() => {
    setActiveModalTab('detail');
  }, [selectedItem]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpenDropdown(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpenDropdown(null); };
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Determine page type
  const isNoiCongPage = isNoiCong || title === 'Nội công';
  const isGiangHoPage = title === 'Kỹ Năng Giang Hồ';
  const isEnhancedPage = true;
  const sectCount = useMemo(
    () => new Set(items.map(i => i.monPhai).filter(Boolean)).size,
    [items]
  );
  const itemSingularLabel = isNoiCongPage ? 'nội công' : isTuyetKy ? 'tuyệt kỹ' : 'kỹ năng';
  const getItemKey = (item: GameItem) => `${item.name}-${item.element ?? item.monPhai ?? ''}`;
  const getItemAccent = (item: GameItem) => (isNoiCongPage ? elAccent(item.element) : sectAccent(item.monPhai));
  const activeQuickKeywords = useMemo(() => {
    if (isNoiCongPage) return QUICK_KEYWORDS;
    const tagSet = new Set<string>();
    items.forEach(item => {
      (item.tags ?? []).forEach(tag => {
        if (tag && tag.trim()) tagSet.add(tag.trim());
      });
    });
    return Array.from(tagSet)
      .sort((a, b) => a.localeCompare(b, 'vi'))
      .map(tag => ({
        label: tag,
        match: (item: GameItem) =>
          [...(item.tags ?? []), ...(item.stats ?? [])].some(
            v => v.trim().toLowerCase() === tag.toLowerCase()
          ),
      }));
  }, [isNoiCongPage, items]);
  const quickKeywordOptions = useMemo<Record<string, string[]>>(() => {
    const grouped: Record<string, string[]> = {};
    activeQuickKeywords
      .map(kw => kw.label)
      .sort((a, b) => a.localeCompare(b, 'vi'))
      .forEach(label => {
        const letter = label[0]?.toUpperCase() || '#';
        (grouped[letter] ??= []).push(label);
      });
    return grouped;
  }, [activeQuickKeywords]);
  const segmentedTypes = useMemo(() => {
    if (isNoiCongPage) return ['Tất Cả', 'Hiếm', 'Thường'];
    if (isTuyetKy) return ['Tất Cả', 'PVP', 'PVE - PVP', 'Hỗ Trợ'];
    if (isGiangHoPage) return ['Tất Cả', 'PVP', 'PVE', 'PVE - PVP'];
    return ['Tất Cả'];
  }, [isNoiCongPage, isTuyetKy, isGiangHoPage]);

  // Clear compare list when switching between pages
  useEffect(() => {
    setCompareItems([]);
    setCompareOpen(false);
    setActiveFilters({ name: 'Tất Cả', element: 'Tất Cả', type: 'Tất Cả', stat: 'Tất Cả', effect: 'Tất Cả' });
    setSearchTerm('');
  }, [title]);

  // Build stats list dynamically from item data
  const statsList = useMemo(() => {
    const all = new Set<string>();
    items.forEach(item => item.stats?.forEach(s => all.add(s)));
    return Array.from(all).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [items]);

  const highlightText = (text: string, item?: GameItem, statisticsOnly = false) => {
    if (!text) return text;

    if (statisticsOnly) {
      const normalized = text.replace(/([^\n])•/g, '$1\n•');
      const result: React.ReactNode[] = [];
      normalized.split('\n').forEach((line, lineIndex) => {
        if (lineIndex > 0) result.push(<br key={`stats-br-${lineIndex}`} />);
        const colonIndex = line.indexOf(':');
        if (colonIndex < 0) {
          result.push(line.replace(/\{([^}]+)\}/g, '$1'));
          return;
        }

        result.push(line.slice(0, colonIndex + 1));
        const valueText = line.slice(colonIndex + 1);
        const valuePattern = /\{[^}]*\}|[+-]?\d+(?:[.,]\d+)*(?:\s*%|\s*(?:giây|phút|điểm|lần|tầng|người|trượng|HP))?/gi;
        let cursor = 0;
        for (const match of valueText.matchAll(valuePattern)) {
          const token = match[0];
          const start = match.index ?? 0;
          if (start > cursor) result.push(valueText.slice(cursor, start));
          const value = token.startsWith('{') ? token.slice(1, -1) : token;
          if (/\d/.test(value)) {
            result.push(<span key={`stats-value-${lineIndex}-${start}`} className="text-red-600 font-bold">{value}</span>);
          } else {
            result.push(value);
          }
          cursor = start + token.length;
        }
        if (cursor < valueText.length) result.push(valueText.slice(cursor));
      });
      return result;
    }
    
    // Cú pháp: {từ cần highlight} sẽ được highlight màu đỏ
    // \n và • (đầu dòng) sẽ được render thành <br/>
    const highlightTerms: string[] = [];
    const isSectSkill = item?.category === 'Kỹ năng' && !!item.monPhai;
    const isNoiCongSkill = item?.category === 'Nội công';
    if (isSectSkill || isNoiCongSkill) {
      items.forEach(skill => highlightTerms.push(skill.name, ...(skill.stats ?? []), ...(skill.tags ?? [])));
    }
    if (isSectSkill) {
      const headingPattern = /(?:^|\n)•\s*([^:\n]+):/g;
      let headingMatch: RegExpExecArray | null;
      while ((headingMatch = headingPattern.exec(text)) !== null) {
        highlightTerms.push(headingMatch[1].trim());
      }
    }
    const escapedTerms = [...new Set(highlightTerms)]
      .sort((a, b) => b.length - a.length)
      .map(term => term.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&'));
    if (isNoiCongSkill) escapedTerms.push('\\d+(?:[.,]\\d+)?\\s*(?:%|giây|phút|điểm|lần|tầng)');
    const termPattern = escapedTerms.length
      ? new RegExp(`(${escapedTerms.join('|')})`, 'gi')
      : null;
    const pattern = /\{([^}]+)\}/g;
    const parts = text.split(pattern);
    
    const result: React.ReactNode[] = [];
    parts.forEach((p, i) => {
      if (i % 2 === 1) {
        // Phần trong {} → highlight đỏ
        result.push(<span key={i} className="text-red-600 font-bold">{p}</span>);
      } else {
        // Chuẩn hóa: đảm bảo mỗi • đều có \n trước (trừ • ở đầu chuỗi)
        const normalized = p.replace(/([^\n])•/g, '$1\n•');
        const lines = normalized.split('\n');
        lines.forEach((line, li) => {
          if (li > 0) result.push(<br key={`${i}-br-${li}`} />);
          if (line) {
            const lineParts = termPattern ? line.split(termPattern) : [line];
            lineParts.forEach((part, pi) => {
              if (!part) return;
              if (termPattern && pi % 2 === 1) {
                result.push(<span key={`${i}-${li}-${pi}`} className="text-red-600 font-bold">{part}</span>);
              } else {
                result.push(part);
              }
            });
          }
        });
      }
    });
    return result;
  };

  const filteredItems = useMemo(() => items.filter(item => {
    const s = searchTerm.toLowerCase();
    const matchSearch =
      !s ||
      item.name.toLowerCase().includes(s) ||
      item.nameZh?.toLowerCase().includes(s) ||
      item.sect?.toLowerCase().includes(s) ||
      item.monPhai?.toLowerCase().includes(s) ||
      item.element?.toLowerCase().includes(s) ||
      item.itemType?.toLowerCase().includes(s) ||
      item.details?.toLowerCase().includes(s);
    const matchElement =
      activeFilters.element === 'Tất Cả' ||
      (isNoiCongPage
        ? item.element === activeFilters.element ||
          (item.element?.split(/[-–]/)[0].trim() === activeFilters.element)
        : item.monPhai === activeFilters.element);
    const matchType =
      activeFilters.type === 'Tất Cả' ||
      item.itemType === activeFilters.type ||
      (isGiangHoPage && (activeFilters.type === 'PVP' || activeFilters.type === 'PVE')
        ? (item.itemType ?? '').includes(activeFilters.type)
        : false);
    const effect = activeFilters.effect;
    let matchKeyword = true;
    if (effect !== 'Tất Cả') {
      const activeKw = activeQuickKeywords.find(k => k.label === effect);
      if (isNoiCongPage) {
        if (activeKw) {
          matchKeyword = activeKw.match(item);
        } else {
          matchKeyword = [
            ...(item.stats ?? []),
            ...(item.tags ?? []),
          ].some(value => value.toLowerCase() === effect.toLowerCase());
        }
      } else {
        matchKeyword = [...(item.tags ?? []), ...(item.stats ?? [])].some(
          value => value.trim().toLowerCase() === effect.toLowerCase()
        );
      }
    }
    return (
      matchSearch &&
      (activeFilters.name === 'Tất Cả' || item.name === activeFilters.name) &&
      matchElement &&
      matchType &&
      (activeFilters.stat === 'Tất Cả' || item.stats?.includes(activeFilters.stat)) &&
      matchKeyword
    );
  }), [items, searchTerm, activeFilters, isNoiCongPage, isGiangHoPage, activeQuickKeywords]);

  const groupedDisplayRows = useMemo(() => {
    if (!isGiangHoPage && !isTuyetKy) {
      return filteredItems.map(item => ({ item, variants: [] as GameItem[], isVariant: false }));
    }
    const filteredNameSet = new Set(filteredItems.map(i => i.name));
    const filteredByName = new Map(filteredItems.map(i => [i.name, i]));
    const rows: { item: GameItem; variants: GameItem[]; isVariant: boolean }[] = [];

    filteredItems.forEach(item => {
      const parentName = SKILL_CHILD_TO_PARENT[item.name];
      if (parentName && filteredNameSet.has(parentName)) {
        // Sẽ được hiển thị dưới dòng cha
        return;
      }
      const childNames = SKILL_VARIANT_GROUPS[item.name];
      const variants = childNames
        ? childNames.map(name => filteredByName.get(name)).filter((v): v is GameItem => !!v)
        : [];
      rows.push({ item, variants, isVariant: false });
    });

    return rows;
  }, [filteredItems, isGiangHoPage, isTuyetKy]);

  const uniqueValues = useMemo(() => {
    const grp = (list: string[]) => {
      const g: Record<string, string[]> = {};
      list.forEach(v => { if (v === '—') return; const k = v[0].toUpperCase(); (g[k] ??= []).push(v); });
      return g;
    };
    return {
      names: grp(Array.from(new Set(items.map(i => i.name))).sort((a, b) => a.localeCompare(b, 'vi'))),
      elements: grp(Array.from(new Set(items.map(i => isNoiCongPage ? (i.element || '—') : (i.monPhai || '—')))).sort()),
      types: grp(Array.from(new Set(items.map(i => i.itemType || '—'))).sort()),
      stats: grp(statsList),
    };
  }, [items, isNoiCongPage]);

  const hasFilters = Object.values(activeFilters).some(v => v !== 'Tất Cả');

  const renderDetails = (item: GameItem, _compact = false) => highlightText(item.details, item);

  // Tính width các cột dựa trên nội dung thực tế
  const colWidths = useMemo(() => {
    const measure = (text: string, font = '14px NghichThuyHan, sans-serif') => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return text.length * 8;
      ctx.font = font;
      return ctx.measureText(text).width;
    };
    const pad = 40; // px-5 * 2

    // Cột Tên: tên VN dài nhất
    const nameW = Math.max(
      measure('TÊN', 'bold 14px NghichThuyHan, sans-serif'),
      ...filteredItems.map(i => measure(i.name, '22px FzBoldGame, sans-serif')),
      ...filteredItems.map(i => measure(i.nameZh || '', '16px NghichThuyHan, sans-serif')),
    ) + pad;

    // Cột Hệ / Môn Phái
    const elW = Math.max(
      measure(isNoiCongPage ? 'HỆ' : 'MÔN PHÁI', 'bold 14px NghichThuyHan, sans-serif'),
      ...filteredItems.map(i => measure(i.monPhai || i.sect || i.element || '—', 'bold 12px NghichThuyHan, sans-serif')),
    ) + pad + (isEnhancedPage ? 38 : 16); // badge + icon padding

    // Cột Loại
    const typeW = Math.max(
      measure('LOẠI', 'bold 14px NghichThuyHan, sans-serif'),
      ...filteredItems.map(i => measure(i.itemType || i.sect || i.category || '—', 'bold 12px NghichThuyHan, sans-serif')),
    ) + pad + (isEnhancedPage ? 38 : 16);

    return { img: 100, name: Math.ceil(nameW), el: Math.ceil(elW), type: Math.ceil(typeW) };
  }, [filteredItems, isNoiCongPage, isEnhancedPage]);

  const DropdownFilter = ({ label, value, options, onSelect, id, renderIcon }: {
    label: string;
    value: string;
    options: Record<string, string[]> | null;
    onSelect: (v: string) => void;
    id: string;
    renderIcon?: (opt: string) => React.ReactNode;
  }) => {
    const isOpen = openDropdown === id;
    const active = value !== 'Tất Cả';
    const isModern = id === 'effect' || id === 'sect';

    // Tính width vừa đủ với text dài nhất trong options
    const dropdownWidth = useMemo(() => {
      if (!options) return undefined;
      const allItems = ['Tất Cả', ...Object.values(options).flat()];
      const longest = allItems.reduce((a, b) => a.length > b.length ? a : b, '');
      // Đo text bằng canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return undefined;
      ctx.font = '14px NghichThuyHan, sans-serif';
      const textWidth = ctx.measureText(longest).width;
      // + padding left/right (px-4 = 16px * 2) + optional icon + scrollbar (8px) + buffer (8px)
      return Math.ceil(textWidth) + (renderIcon ? 74 : 48);
    }, [options, renderIcon]);
    return (
      <div className="relative inline-block w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setOpenDropdown(isOpen ? null : id)}
          className={`inline-flex items-center justify-between gap-2.5 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer transition-all ${isModern ? 'min-w-[180px]' : 'min-w-[148px]'}`}
          style={{
            backgroundColor: active
              ? isModern ? 'rgba(220,38,38,0.1)' : 'rgba(245,158,11,0.1)'
              : 'var(--bg-sunken)',
            borderColor: active
              ? isModern ? 'rgba(220,38,38,0.4)' : 'rgba(245,158,11,0.4)'
              : isOpen ? 'rgba(220,38,38,0.45)' : 'var(--border)',
            color: active ? isModern ? '#dc2626' : '#b45309' : 'var(--text-1)',
            boxShadow: isOpen ? '0 0 0 3px rgba(220,38,38,0.1)' : 'none',
          }}
        >
          <span className="flex items-center gap-2 min-w-0">
            {active && renderIcon ? renderIcon(value) : null}
            <span className="truncate">{value === 'Tất Cả' ? label : value}</span>
          </span>
          <ChevronDown size={14} className={`opacity-50 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
          {isOpen && options && (
            <motion.div
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="absolute left-0 z-50 mt-1.5 origin-top rounded-2xl shadow-xl border overflow-hidden"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', minWidth: '100%', width: dropdownWidth ? `${dropdownWidth}px` : 'max-content' }}
            >
              <div className="max-h-[360px] overflow-y-auto custom-scrollbar">
                {/* Tất Cả */}
                <button
                  type="button"
                  onClick={() => { onSelect('Tất Cả'); setOpenDropdown(null); }}
                  className="w-full text-left px-4 py-3 text-sm font-medium cursor-pointer transition-colors border-b"
                  style={{
                    backgroundColor: value === 'Tất Cả'
                      ? isModern ? 'rgba(220,38,38,0.1)' : 'rgba(245,158,11,0.1)'
                      : 'transparent',
                    color: value === 'Tất Cả'
                      ? isModern ? '#dc2626' : '#b45309'
                      : 'var(--text-2)',
                    borderColor: 'var(--border)',
                  }}
                  onMouseEnter={e => {
                    if (value !== 'Tất Cả') {
                      (e.currentTarget as HTMLElement).style.backgroundColor = isModern ? 'rgba(220,38,38,0.06)' : 'rgba(245,158,11,0.06)';
                      (e.currentTarget as HTMLElement).style.color = isModern ? '#dc2626' : '#b45309';
                    }
                  }}
                  onMouseLeave={e => {
                    if (value !== 'Tất Cả') {
                      (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                      (e.currentTarget as HTMLElement).style.color = 'var(--text-2)';
                    }
                  }}
                >
                  Tất Cả
                </button>
                {/* Grouped options */}
                {Object.entries(options).map(([letter, opts]) => (
                  <div key={letter} className="border-b" style={{ borderColor: 'var(--border)' }}>
                    {/* Letter header */}
                    <div
                      className="px-4 py-2 text-xs font-black uppercase tracking-wider"
                      style={{ backgroundColor: 'var(--bg-sunken)', color: '#2563eb' }}
                    >
                      {letter}
                    </div>
                    {/* Group items */}
                    {opts.map((opt, idx, arr) => {
                      const sel = value === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => { onSelect(opt); setOpenDropdown(null); }}
                          className="w-full text-left px-4 py-3 text-sm cursor-pointer transition-colors flex items-center gap-2.5"
                          style={{
                            backgroundColor: sel
                              ? isModern ? 'rgba(220,38,38,0.1)' : 'rgba(59,130,246,0.08)'
                              : 'transparent',
                            color: sel
                              ? isModern ? '#dc2626' : '#1d4ed8'
                              : 'var(--text-2)',
                            fontWeight: sel ? 600 : 400,
                            borderBottom: idx < arr.length - 1 ? '1px solid var(--border)' : 'none',
                          }}
                          onMouseEnter={e => {
                            if (!sel) {
                              (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(59,130,246,0.06)';
                              (e.currentTarget as HTMLElement).style.color = '#1d4ed8';
                            }
                          }}
                          onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.backgroundColor = sel
                              ? isModern ? 'rgba(220,38,38,0.1)' : 'rgba(59,130,246,0.08)'
                              : 'transparent';
                            (e.currentTarget as HTMLElement).style.color = sel
                              ? isModern ? '#dc2626' : '#1d4ed8'
                              : 'var(--text-2)';
                          }}
                        >
                          {renderIcon ? renderIcon(opt) : null}
                          <span className="truncate">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="p-4 sm:p-6 w-full">
      <style>{`
        .dg-rare-badge {
          position: relative;
          overflow: hidden;
        }
        .dg-rare-badge::after {
          content: '';
          position: absolute;
          top: 0;
          left: -130%;
          width: 75%;
          height: 100%;
          background: linear-gradient(
            110deg,
            transparent 0%,
            rgba(255, 255, 255, 0.58) 50%,
            transparent 100%
          );
          transform: skewX(-20deg);
          pointer-events: none;
        }
        .dg-rare-badge.is-shimmer::after,
        .dg-rare-badge:hover::after {
          animation: dg-badge-shimmer 0.85s cubic-bezier(0.25, 0.8, 0.25, 1) forwards;
        }
        @keyframes dg-badge-shimmer {
          0% { left: -130%; }
          100% { left: 160%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .dg-rare-badge::after { display: none; }
        }
      `}</style>
      {/* Filters + Search */}
      {isEnhancedPage ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6 rounded-2xl border p-3.5 sm:p-4 shadow-sm space-y-3"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          {/* Hàng 1: Tìm kiếm · Loại · Đếm kết quả · Bảng/Thẻ */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div ref={mainSearchRef} className="relative z-30 flex-1 min-w-[200px] sm:max-w-[280px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-3)' }} />
              <input
                type="text"
                placeholder="Tìm kiếm tên, hiệu ứng..."
                value={searchTerm}
                onChange={e => {
                  setSearchTerm(e.target.value);
                  setMainSearchOpen(true);
                }}
                className="w-full pl-10 pr-9 py-2 rounded-xl text-sm outline-none border transition-all"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: mainSearchOpen ? '#dc2626' : 'var(--border)', color: 'var(--text-1)', boxShadow: mainSearchOpen ? '0 0 0 3px rgba(220,38,38,0.12)' : 'none' }}
                onFocus={() => setMainSearchOpen(true)}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md cursor-pointer transition-colors"
                  style={{ color: 'var(--text-3)' }}
                >
                  <X size={14} />
                </button>
              )}

              <AnimatePresence>
                {mainSearchOpen && (
                  <div className="absolute left-1/2 -translate-x-1/2 mt-1.5 z-50">
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                      className="w-max min-w-[250px] max-w-[min(360px,88vw)] rounded-2xl border p-1.5 shadow-2xl"
                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                    >
                      <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-0.5 pr-0.5">
                        {mainSearchSuggestions.length > 0 ? (
                          mainSearchSuggestions.map(opt => {
                            const isSel = searchTerm.trim().toLowerCase() === opt.name.trim().toLowerCase();
                            return (
                              <button
                                key={getItemKey(opt)}
                                type="button"
                                onClick={() => {
                                  setSearchTerm(opt.name);
                                  setMainSearchOpen(false);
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
                                <div className="w-7 h-7 shrink-0 flex items-center justify-center overflow-hidden">
                                  {opt.imageUrl ? (
                                    <img src={opt.imageUrl} alt={opt.name} className="w-full h-full object-contain" />
                                  ) : (
                                    <span className="text-base">{opt.icon || '📜'}</span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 pr-1">
                                  <div className="text-xs font-bold whitespace-nowrap">{opt.name}</div>
                                  {opt.nameZh && (
                                    <div className="text-[10.5px] font-chinese whitespace-nowrap" style={{ color: isSel ? '#dc2626' : 'var(--text-3)' }}>
                                      {opt.nameZh}
                                    </div>
                                  )}
                                </div>
                                {isSel && <Check size={14} strokeWidth={2.5} className="shrink-0" />}
                              </button>
                            );
                          })
                        ) : (
                          <div className="py-4 px-3 text-center text-xs whitespace-nowrap" style={{ color: 'var(--text-3)' }}>
                            Không tìm thấy {itemSingularLabel} phù hợp
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Segmented pill: Loại (chỉ hiện khi trang có nhiều loại) */}
            {segmentedTypes.length > 1 && (
            <div
              className="inline-flex items-center p-1 rounded-xl border"
              style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
              role="group"
              aria-label="Loại"
            >
              {segmentedTypes.map(typeOpt => {
                const isActive = activeFilters.type === typeOpt;
                const activeBg =
                  typeOpt === 'Hiếm' || typeOpt === 'PVE - PVP'
                    ? 'rgba(168,85,247,0.18)'
                    : typeOpt === 'PVE'
                      ? 'rgba(22,163,74,0.16)'
                      : typeOpt === 'Hỗ Trợ'
                        ? 'rgba(14,165,233,0.16)'
                        : typeOpt === 'Thường' || typeOpt === 'PVP'
                          ? 'rgba(220,38,38,0.14)'
                          : 'var(--bg-card)';
                const activeColor =
                  typeOpt === 'Hiếm' || typeOpt === 'PVE - PVP'
                    ? '#7e22ce'
                    : typeOpt === 'PVE'
                      ? '#15803d'
                      : typeOpt === 'Hỗ Trợ'
                        ? '#0369a1'
                        : typeOpt === 'Thường' || typeOpt === 'PVP'
                          ? '#dc2626'
                          : 'var(--text-1)';
                return (
                  <button
                    key={typeOpt}
                    type="button"
                    onClick={() => setActiveFilters(p => ({ ...p, type: typeOpt }))}
                    className="relative px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                    style={{ color: isActive ? activeColor : 'var(--text-3)' }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`dg-type-pill-${itemSingularLabel}`}
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-lg shadow-sm"
                        style={{ backgroundColor: activeBg }}
                      />
                    )}
                    <span className="relative z-10">{typeOpt}</span>
                  </button>
                );
              })}
            </div>
            )}

            <AnimatePresence>
              {(hasFilters || searchTerm.trim().length > 0) && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => {
                    setActiveFilters({ name: 'Tất Cả', element: 'Tất Cả', type: 'Tất Cả', stat: 'Tất Cả', effect: 'Tất Cả' });
                    setSearchTerm('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer transition-colors border"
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

            <div className="ml-auto flex items-center gap-2">
              <span
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border whitespace-nowrap"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)', fontVariantNumeric: 'tabular-nums' }}
              >
                <strong style={{ color: 'var(--text-1)' }}>{filteredItems.length}</strong> / {items.length} {itemSingularLabel}
              </span>
              <div
                className="inline-flex items-center p-1 rounded-xl border"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                role="group"
                aria-label="Chế độ hiển thị"
              >
                {([
                  { id: 'table' as const, label: 'Bảng', Icon: List },
                  { id: 'grid' as const, label: 'Thẻ', Icon: LayoutGrid },
                ]).map(({ id, label, Icon }) => {
                  const isActive = viewMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setViewMode(id)}
                      className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                      style={{ color: isActive ? '#dc2626' : 'var(--text-3)' }}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={`dg-view-pill-${itemSingularLabel}`}
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-lg shadow-sm"
                          style={{ backgroundColor: 'var(--bg-card)' }}
                        />
                      )}
                      <Icon size={14} className="relative z-10" />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="h-px w-full" style={{ backgroundColor: 'var(--border)' }} />

          {/* Hàng 2: Dropdown Tên, Hệ/Môn Phái và Hiệu ứng */}
          <div ref={dropdownRef} className="relative z-20 flex flex-wrap items-center justify-start gap-2.5">
            {/* Dropmenu Tên (có ảnh + phân nhóm A/B/C giống modal so sánh) */}
            <div className="relative flex items-center gap-2 shrink-0">
              <span className="text-[10.5px] font-black uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                Tên
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(prev => (prev === 'main-name' ? null : 'main-name'))}
                  className="inline-flex items-center justify-between gap-2 min-w-[165px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                  style={
                    activeFilters.name !== 'Tất Cả'
                      ? {
                          backgroundColor: 'rgba(220,38,38,0.08)',
                          borderColor: 'rgba(220,38,38,0.45)',
                          color: '#dc2626',
                        }
                      : {
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: openDropdown === 'main-name' ? 'rgba(220,38,38,0.45)' : 'var(--border)',
                          color: 'var(--text-1)',
                        }
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openDropdown === 'main-name'}
                >
                  <span className="truncate max-w-[180px]">{activeFilters.name}</span>
                  <motion.span
                    animate={{ rotate: openDropdown === 'main-name' ? 180 : 0 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex shrink-0 opacity-65"
                  >
                    <ChevronDown size={14} />
                  </motion.span>
                </button>

                <AnimatePresence>
                  {openDropdown === 'main-name' && (
                    <div className="absolute left-1/2 -translate-x-1/2 mt-1.5 z-50">
                      <motion.div
                        role="listbox"
                        initial={{ opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.97 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="w-max min-w-full max-w-[min(350px,88vw)] rounded-2xl border p-1.5 shadow-2xl"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                      >
                        <div className="max-h-72 overflow-y-auto custom-scrollbar pr-0.5">
                          <button
                            type="button"
                            role="option"
                            aria-selected={activeFilters.name === 'Tất Cả'}
                            onClick={() => {
                              setActiveFilters(p => ({ ...p, name: 'Tất Cả' }));
                              setOpenDropdown(null);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                            style={{
                              backgroundColor: activeFilters.name === 'Tất Cả' ? 'rgba(220,38,38,0.1)' : 'transparent',
                              color: activeFilters.name === 'Tất Cả' ? '#dc2626' : 'var(--text-1)',
                            }}
                            onMouseEnter={e => {
                              if (activeFilters.name !== 'Tất Cả') e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                            }}
                            onMouseLeave={e => {
                              if (activeFilters.name !== 'Tất Cả') e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            <span>Tất Cả</span>
                            {activeFilters.name === 'Tất Cả' && <Check size={14} strokeWidth={2.5} className="shrink-0" />}
                          </button>

                          {groupedAllItems.map(({ letter, list }) => (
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
                                  const isSel = activeFilters.name === opt.name;
                                  return (
                                    <button
                                      key={getItemKey(opt)}
                                      type="button"
                                      role="option"
                                      aria-selected={isSel}
                                      onClick={() => {
                                        setActiveFilters(p => ({ ...p, name: opt.name }));
                                        setOpenDropdown(null);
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
                                      <div className="w-7 h-7 shrink-0 flex items-center justify-center overflow-hidden">
                                        {opt.imageUrl ? (
                                          <img src={opt.imageUrl} alt={opt.name} className="w-full h-full object-contain" />
                                        ) : (
                                          <span className="text-base">{opt.icon || '📜'}</span>
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0 pr-1">
                                        <div className="text-xs font-bold whitespace-nowrap">{opt.name}</div>
                                        {(opt.monPhai || opt.element) && (
                                          <div className="text-[10.5px] whitespace-nowrap" style={{ color: isSel ? '#dc2626' : 'var(--text-3)' }}>
                                            {opt.monPhai || opt.element}
                                          </div>
                                        )}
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
            </div>
            {isNoiCongPage ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] font-black uppercase tracking-wider mr-1" style={{ color: 'var(--text-3)' }}>
                  Hệ
                </span>
                {QUICK_ELEMENTS.map(chip => {
                  const isActive = activeFilters.element === chip;
                  const acc = chip === 'Tất Cả' ? null : elAccent(chip);
                  const isRainbow = chip === 'Linh Hoạt';
                  return (
                    <motion.button
                      key={chip}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setActiveFilters(p => ({ ...p, element: chip }))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all border"
                      style={
                        isActive
                          ? isRainbow
                            ? { background: 'linear-gradient(135deg, #7c3aed, #2563eb)', borderColor: 'transparent', color: '#fff', boxShadow: '0 4px 12px rgba(124,58,237,0.3)' }
                            : acc
                              ? { backgroundColor: acc.bg, borderColor: acc.border, color: acc.color, boxShadow: `0 4px 12px ${acc.glow}` }
                              : { backgroundColor: 'rgba(220,38,38,0.12)', borderColor: 'rgba(220,38,38,0.4)', color: '#dc2626' }
                          : { backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }
                      }
                    >
                      {acc && !isActive && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={
                            isRainbow
                              ? { background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }
                              : { backgroundColor: acc.color }
                          }
                        />
                      )}
                      {chip}
                    </motion.button>
                  );
                })}
              </div>
            ) : sectCount > 1 && uniqueValues ? (
              <div className="relative flex items-center gap-2 shrink-0">
                <span className="text-[10.5px] font-black uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                  Phái
                </span>
                <DropdownFilter
                  id="sect"
                  label="Tất Cả"
                  value={activeFilters.element}
                  options={uniqueValues.elements}
                  onSelect={v => setActiveFilters(p => ({ ...p, element: v }))}
                  renderIcon={opt => {
                    const acc = sectAccent(opt);
                    return acc.icon ? (
                      <img src={acc.icon} alt="" className="w-5 h-5 object-contain shrink-0" />
                    ) : (
                      <span className="w-5 h-5 flex items-center justify-center shrink-0">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: acc.dotColor }} />
                      </span>
                    );
                  }}
                />
              </div>
            ) : null}

            {activeQuickKeywords.length > 0 && (
              <div className="relative flex items-center gap-2 shrink-0">
                <span className="text-[10.5px] font-black uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                  Hiệu ứng
                </span>
                <DropdownFilter
                  id="effect"
                  label="Tất Cả"
                  value={activeFilters.effect}
                  options={quickKeywordOptions}
                  onSelect={v => setActiveFilters(p => ({ ...p, effect: v }))}
                />
              </div>
            )}
          </div>

          <div className="pt-2 border-t flex items-center gap-1.5 text-[11.5px]" style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}>
            <GitCompareArrows size={12} style={{ color: '#dc2626' }} className="shrink-0" />
            <span>
              Giữ <kbd className="px-1.5 py-0.5 rounded border text-[10.5px] font-bold" style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}>Ctrl</kbd> + click vào {itemSingularLabel} để chọn so sánh (tối đa 3).
            </span>
          </div>
        </motion.div>
      ) : (
      <div className="mb-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-3)' }} />
            <input
              type="text" placeholder="Tìm kiếm..." value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-10 pr-9 py-2.5 rounded-xl text-sm outline-none border transition-colors"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-1)', width: '180px' }}
              onFocus={e => (e.currentTarget.style.borderColor = '#f59e0b')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer" style={{ color: 'var(--text-3)' }}>
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filters */}
          {uniqueValues && (
            <div ref={dropdownRef} className="flex flex-wrap items-center gap-2">
              {isTuyetKy ? (
                <>
                  <DropdownFilter id="name" label="Tên Tuyệt Kỹ" value={activeFilters.name} options={uniqueValues.names} onSelect={v => setActiveFilters(p => ({ ...p, name: v }))} />
                  <DropdownFilter id="element" label="Môn Phái" value={activeFilters.element} options={uniqueValues.elements} onSelect={v => setActiveFilters(p => ({ ...p, element: v }))} />
                  <DropdownFilter id="type" label="Loại" value={activeFilters.type} options={uniqueValues.types} onSelect={v => setActiveFilters(p => ({ ...p, type: v }))} />
                  <DropdownFilter id="stat" label="Chỉ Số" value={activeFilters.stat} options={uniqueValues.stats} onSelect={v => setActiveFilters(p => ({ ...p, stat: v }))} />
                </>
              ) : (
                <>
                  <DropdownFilter id="name" label="Tên Kỹ Năng" value={activeFilters.name} options={uniqueValues.names} onSelect={v => setActiveFilters(p => ({ ...p, name: v }))} />
                  <DropdownFilter id="element" label="Môn Phái" value={activeFilters.element} options={uniqueValues.elements} onSelect={v => setActiveFilters(p => ({ ...p, element: v }))} />
                  <DropdownFilter id="stat" label="Chỉ Số" value={activeFilters.stat} options={uniqueValues.stats} onSelect={v => setActiveFilters(p => ({ ...p, stat: v }))} />
                </>
              )}
              <AnimatePresence>
                {hasFilters && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                    onClick={() => {
                      setActiveFilters({ name: 'Tất Cả', element: 'Tất Cả', type: 'Tất Cả', stat: 'Tất Cả', effect: 'Tất Cả' });
                    }}
                    className="flex items-center gap-1.5 text-sm font-semibold px-3 py-2.5 rounded-xl cursor-pointer transition-colors"
                    style={{ color: 'var(--text-3)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239,68,68,0.06)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-3)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                  >
                    <X size={13} /> Xóa bộ lọc
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Table / Card Grid */}
      {isEnhancedPage && viewMode === 'grid' ? (
        filteredItems.length > 0 ? (
          <motion.div
            key={`grid-view-${itemSingularLabel}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          >
            {filteredItems.map(item => {
              const rowKey = getItemKey(item);
              const acc = getItemAccent(item);
              const isHovered = hoveredKey === rowKey;
              const isCompared = compareItems.some(c => getItemKey(c) === rowKey);
              const compareDisabled = !isCompared && compareItems.length >= 3;

              return (
                <motion.div
                  key={rowKey}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  onMouseEnter={() => setHoveredKey(rowKey)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={e => {
                    if (e.ctrlKey || e.metaKey) {
                      e.preventDefault();
                      window.getSelection()?.removeAllRanges();
                      toggleCompare(item);
                      return;
                    }
                    setSelectedItem(item);
                  }}
                  title={isCompared ? 'Ctrl + Click để bỏ chọn so sánh' : compareDisabled ? `Đã chọn tối đa 3 ${itemSingularLabel}` : 'Ctrl + Click để chọn so sánh'}
                  className="group relative rounded-2xl border p-4 flex flex-col gap-3 cursor-pointer transition-all duration-200 select-none"
                  style={{
                    backgroundColor: isCompared
                      ? 'rgba(220, 38, 38, 0.06)'
                      : isHovered
                        ? acc.hoverBg
                        : 'var(--bg-card)',
                    borderColor: isCompared ? '#dc2626' : isHovered ? acc.border : 'var(--border)',
                    boxShadow: isCompared
                      ? '0 8px 24px -10px rgba(220,38,38,0.35)'
                      : isHovered
                        ? `0 10px 24px -12px ${acc.glow}`
                        : '0 1px 2px rgba(0,0,0,0.04)',
                    transform: isHovered ? 'translateY(-2px)' : 'none',
                  }}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-16 h-16 shrink-0 flex items-center justify-center overflow-hidden transition-transform duration-300"
                      style={{
                        transform: isHovered ? 'scale(1.06)' : 'scale(1)',
                      }}
                    >
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                      ) : (
                        <span className="text-2xl">{item.icon || '📜'}</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="min-w-0">
                        <h3
                          className="text-lg leading-tight truncate"
                          style={{ color: 'var(--text-1)', fontFamily: 'var(--font-skill)', fontWeight: 100 }}
                        >
                          {item.name}
                        </h3>
                        {item.nameZh && (
                          <p className="text-xs font-chinese truncate mt-0.5" style={{ color: 'var(--text-3)' }}>
                            {item.nameZh}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {isNoiCongPage ? (
                          <>
                            <ElementPill element={item.element} size="sm" />
                            <RarityPill type={item.itemType} hovered={isHovered} size="sm" />
                          </>
                        ) : isTuyetKy ? (
                          <>
                            <SectPill sect={item.monPhai} size="sm" />
                            {item.itemType && <ModePill type={item.itemType} size="sm" />}
                          </>
                        ) : (
                          <>
                            <SectPill sect={item.monPhai} size="sm" />
                            {item.itemType && !item.itemType.includes('·') && (
                              <ModePill type={item.itemType} size="sm" />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-[13.5px] leading-relaxed font-medium flex-1" style={{ color: 'var(--text-1)' }}>
                    {renderDetails(item, true)}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <div
            className="rounded-2xl border px-6 py-16 text-center"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <div className="flex flex-col items-center gap-2">
              <span className="text-3xl opacity-20">🔍</span>
              <p className="text-sm font-medium" style={{ color: 'var(--text-3)' }}>
                {items.length === 0 ? `Chưa có dữ liệu ${itemSingularLabel}` : 'Không tìm thấy kết quả phù hợp'}
              </p>
            </div>
          </div>
        )
      ) : (
      <div className="overflow-hidden rounded-2xl border shadow-sm" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="border-collapse text-left" style={{ width: '100%', tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: `${colWidths.img}px` }} />
              <col style={{ width: `${colWidths.name}px` }} />
              {isNoiCongPage ? (
                <>
                  <col style={{ width: `${colWidths.el}px` }} />
                  <col style={{ width: `${colWidths.type}px` }} />
                </>
              ) : isTuyetKy ? (
                <>
                  <col style={{ width: `${colWidths.el}px` }} />
                  <col style={{ width: `${colWidths.type}px` }} />
                </>
              ) : (
                <col style={{ width: `${colWidths.el}px` }} />
              )}
              <col /> {/* Chi tiết: chiếm phần còn lại */}
            </colgroup>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-card)', borderBottom: `1px solid var(--border)` }}>
                {['Hình ảnh', 'Tên', ...(isNoiCongPage ? ['Hệ', 'Loại'] : isTuyetKy ? ['Môn Phái', 'Loại'] : ['Môn phái']), 'Chi tiết'].map((h, idx, arr) => (
                  <th
                    key={h}
                    className="px-4 py-3.5 text-sm font-black uppercase tracking-wider text-center whitespace-nowrap"
                    style={{
                      color: 'var(--text-1)',
                      borderRight: idx < arr.length - 1 ? '1px solid var(--border)' : 'none',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groupedDisplayRows.length > 0 ? groupedDisplayRows.flatMap(({ item, variants }) => {
                const isExpanded = variants.length > 0 && (!!expandedParents[item.name] || searchTerm.trim().length > 0);
                const renderRow = (rowItem: GameItem, isChild: boolean, rowVariants: GameItem[]) => {
                  const rowKey = getItemKey(rowItem);
                  const acc = getItemAccent(rowItem);
                  const isHovered = hoveredKey === rowKey;
                  const isCompared = compareItems.some(c => getItemKey(c) === rowKey);
                  const compareDisabled = !isCompared && compareItems.length >= 3;
                  return (
                    <tr
                      key={rowKey}
                      onMouseEnter={() => setHoveredKey(rowKey)}
                      onMouseLeave={() => setHoveredKey(null)}
                      onClick={(e: React.MouseEvent) => {
                        if (!isEnhancedPage) return;
                        if (e.ctrlKey || e.metaKey) {
                          e.preventDefault();
                          window.getSelection()?.removeAllRanges();
                          toggleCompare(rowItem);
                        }
                      }}
                      title={isEnhancedPage ? (isCompared ? 'Ctrl + Click để bỏ chọn so sánh' : compareDisabled ? `Đã chọn tối đa 3 ${itemSingularLabel}` : 'Ctrl + Click để chọn so sánh') : undefined}
                      style={{
                        borderBottom: `1px solid var(--border)`,
                        backgroundColor: isEnhancedPage
                          ? isCompared
                            ? 'rgba(220, 38, 38, 0.08)'
                            : isHovered
                              ? acc.hoverBg
                              : isChild
                                ? 'var(--bg-sunken)'
                                : 'transparent'
                          : 'transparent',
                        boxShadow: isEnhancedPage
                          ? isCompared
                            ? 'inset 4px 0 0 #dc2626'
                            : isHovered
                              ? `inset 3px 0 0 ${acc.border}`
                              : isChild
                                ? `inset 3px 0 0 ${acc.border}`
                                : 'none'
                          : 'none',
                        cursor: isEnhancedPage ? 'pointer' : undefined,
                        transition: 'background-color 0.2s ease, box-shadow 0.2s ease',
                      }}
                    >
                      <td className="text-center py-2.5 px-2" style={{ borderRight: '1px solid var(--border)', overflow: 'hidden' }}>
                        <div
                          onClick={e => {
                            if (isEnhancedPage && (e.ctrlKey || e.metaKey)) return;
                            setSelectedItem(rowItem);
                          }}
                          className="w-20 h-20 mx-auto flex items-center justify-center cursor-pointer overflow-hidden"
                          style={{
                            transform: isHovered ? 'scale(1.06)' : 'scale(1)',
                            transition: 'transform 0.3s cubic-bezier(.25,.8,.25,1)',
                          }}
                        >
                          {rowItem.imageUrl ? <img src={rowItem.imageUrl} alt={rowItem.name} className="w-full h-full object-contain" /> : <span className="text-3xl">{rowItem.icon || '📜'}</span>}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-center" style={{ borderRight: '1px solid var(--border)' }}>
                        <div className="flex flex-col items-center gap-0.5">
                          <span className={`${isChild ? 'text-[19px]' : 'text-[22px]'} tracking-tight`} style={{ color: 'color-mix(in srgb, var(--text-1) 75%, var(--text-2))', fontFamily: 'var(--font-skill)', fontWeight: 100, fontStyle: 'normal' }}>{rowItem.name}</span>
                          {rowItem.nameZh && <span className={`${isChild ? 'text-sm' : 'text-base'} font-chinese`} style={{ color: 'color-mix(in srgb, var(--text-1) 75%, var(--text-2))' }}>{rowItem.nameZh}</span>}
                          {isChild && (
                            <span
                              className="mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border)',
                                color: 'var(--text-3)',
                              }}
                            >
                              Biến thể
                            </span>
                          )}
                          {!isChild && rowVariants.length > 0 && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                toggleExpandParent(rowItem.name);
                              }}
                              className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border cursor-pointer transition-all"
                              style={{
                                backgroundColor: isExpanded ? 'rgba(220,38,38,0.1)' : 'var(--bg-sunken)',
                                borderColor: isExpanded ? 'rgba(220,38,38,0.38)' : 'var(--border-strong)',
                                color: isExpanded ? '#dc2626' : 'var(--text-2)',
                              }}
                              aria-expanded={isExpanded}
                            >
                              <span>{isExpanded ? 'Thu gọn biến thể' : `${rowVariants.length} biến thể`}</span>
                              <motion.span
                                animate={{ rotate: isExpanded ? 180 : 0 }}
                                transition={{ duration: 0.2 }}
                                className="inline-flex"
                              >
                                <ChevronDown size={12} />
                              </motion.span>
                            </button>
                          )}
                        </div>
                      </td>
                      {isNoiCongPage ? (
                        <>
                          <td className="px-4 py-4 text-center" style={{ borderRight: '1px solid var(--border)' }}>
                            <div className="flex items-center justify-center">
                              <ElementPill element={rowItem.element} />
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center" style={{ borderRight: '1px solid var(--border)' }}>
                            <div className="flex items-center justify-center">
                              <RarityPill type={rowItem.itemType} hovered={isHovered} />
                            </div>
                          </td>
                        </>
                      ) : isTuyetKy ? (
                        <>
                          <td className="px-4 py-4 text-center" style={{ borderRight: '1px solid var(--border)' }}>
                            <div className="flex items-center justify-center">
                              <SectPill sect={rowItem.monPhai} />
                            </div>
                          </td>
                          <td className="px-4 py-4 text-center" style={{ borderRight: '1px solid var(--border)' }}>
                            <div className="flex items-center justify-center">
                              <ModePill type={rowItem.itemType} />
                            </div>
                          </td>
                        </>
                      ) : (
                        <td className="px-4 py-4 text-center" style={{ borderRight: '1px solid var(--border)' }}>
                          <div className="flex items-center justify-center">
                            <SectPill sect={rowItem.monPhai} />
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 font-medium leading-relaxed max-w-md" style={{ color: 'var(--text-1)', fontSize: '14px' }}>
                        {renderDetails(rowItem)}
                      </td>
                    </tr>
                  );
                };

                const totalCols = isNoiCongPage || isTuyetKy ? 5 : 4;
                return [
                  renderRow(item, false, variants),
                  ...(variants.length > 0
                    ? [
                        <tr
                          key={`${item.name}-variants-wrap`}
                          aria-hidden={!isExpanded}
                          style={{ borderBottom: 'none' }}
                        >
                          <td colSpan={totalCols} className="p-0" style={{ border: 'none' }}>
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateRows: isExpanded ? '1fr' : '0fr',
                                transition: 'grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
                              }}
                            >
                              <div
                                className="overflow-hidden"
                                style={{
                                  opacity: isExpanded ? 1 : 0,
                                  transform: isExpanded ? 'translateY(0)' : 'translateY(-6px)',
                                  transition: 'opacity 0.28s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                              >
                                <table className="border-collapse text-left" style={{ width: '100%', tableLayout: 'fixed' }}>
                                  <colgroup>
                                    <col style={{ width: `${colWidths.img}px` }} />
                                    <col style={{ width: `${colWidths.name}px` }} />
                                    {isNoiCongPage || isTuyetKy ? (
                                      <>
                                        <col style={{ width: `${colWidths.el}px` }} />
                                        <col style={{ width: `${colWidths.type}px` }} />
                                      </>
                                    ) : (
                                      <col style={{ width: `${colWidths.el}px` }} />
                                    )}
                                    <col />
                                  </colgroup>
                                  <tbody>
                                    {variants.map(v => renderRow(v, true, []))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>,
                      ]
                    : []),
                ];
              }) : (
                <tr>
                  <td colSpan={isNoiCongPage || isTuyetKy ? 5 : 4} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl opacity-20">🔍</span>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-3)' }}>
                        {items.length === 0 ? 'Chưa có dữ liệu kỹ năng' : 'Không tìm thấy kết quả phù hợp'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
            onClick={() => setSelectedItem(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 8, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, y: 8, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="rounded-2xl shadow-2xl max-w-5xl w-full overflow-hidden border"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start gap-5 p-6 border-b" style={{ borderColor: 'var(--border)' }}>
                <div
                  className="w-20 h-20 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                  style={{ transition: 'transform 1s cubic-bezier(.25,.8,.25,1)' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = 'scale(1.06)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = 'scale(1)'}
                >
                  {selectedItem.imageUrl ? <img src={selectedItem.imageUrl} alt={selectedItem.name} className="w-full h-full object-contain" /> : <span className="text-4xl">{selectedItem.icon || '📜'}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl leading-tight" style={{ color: 'var(--text-1)', fontFamily: 'var(--font-skill)', fontWeight: 'normal', fontStyle: 'normal' }}>{selectedItem.name}</h3>
                  {selectedItem.nameZh && <span className="text-base font-chinese" style={{ color: 'var(--text-3)' }}>{selectedItem.nameZh}</span>}
                  <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
                    {isNoiCongPage ? (
                      <>
                        <ElementPill element={selectedItem.element} showPrefix />
                        {selectedItem.itemType && (
                          <RarityPill type={selectedItem.itemType} hovered />
                        )}
                        {selectedItem.stats && selectedItem.stats.length > 0 && (
                          <>
                            <span
                              className="w-px h-4 mx-1 shrink-0"
                              style={{ backgroundColor: 'var(--border-strong)' }}
                              aria-hidden="true"
                            />
                            {selectedItem.stats.map(st => {
                              const acc = elAccent(selectedItem.element);
                              const dotColor = acc.rainbow ? '#7c3aed' : acc.color;
                              return (
                                <span
                                  key={st}
                                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 hover:-translate-y-0.5"
                                  style={{
                                    background: 'linear-gradient(135deg, var(--bg-sunken), var(--bg-card))',
                                    border: `1px solid var(--border-strong)`,
                                    color: 'var(--text-1)',
                                    boxShadow: '0 2px 6px -3px rgba(0,0,0,0.14)',
                                  }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: dotColor, boxShadow: `0 0 6px ${dotColor}` }}
                                  />
                                  {st}
                                </span>
                              );
                            })}
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <SectPill sect={selectedItem.monPhai || selectedItem.category} />
                        {isTuyetKy && selectedItem.itemType && (
                          <ModePill type={selectedItem.itemType} />
                        )}
                        {!isTuyetKy && selectedItem.itemType && !selectedItem.itemType.includes('·') && (
                          <ModePill type={selectedItem.itemType} />
                        )}
                        {selectedItem.stats && selectedItem.stats.length > 0 && (
                          <>
                            <span
                              className="w-px h-4 mx-1 shrink-0"
                              style={{ backgroundColor: 'var(--border-strong)' }}
                              aria-hidden="true"
                            />
                            {selectedItem.stats.filter(st => st.trim() && st.trim() !== ',').map(st => {
                              const acc = sectAccent(selectedItem.monPhai);
                              return (
                                <span
                                  key={st}
                                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 hover:-translate-y-0.5"
                                  style={{
                                    background: 'linear-gradient(135deg, var(--bg-sunken), var(--bg-card))',
                                    border: `1px solid var(--border-strong)`,
                                    color: 'var(--text-1)',
                                    boxShadow: '0 2px 6px -3px rgba(0,0,0,0.14)',
                                  }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: acc.color, boxShadow: `0 0 6px ${acc.color}` }}
                                  />
                                  {st}
                                </span>
                              );
                            })}
                          </>
                        )}
                      </>
                    )}
                    {/* Tags (loại trùng với stats và đồng bộ kiểu pill) */}
                    {selectedItem.tags &&
                      selectedItem.tags.length > 0 &&
                      selectedItem.tags
                        .filter(tag => {
                          if (!isEnhancedPage) return true;
                          const normalized = tag.trim().toLowerCase();
                          if (!normalized || normalized === ',') return false;
                          return !(selectedItem.stats ?? []).some(
                            st => st.trim().toLowerCase() === normalized
                          );
                        })
                        .map((tag, idx) => {
                          const acc = isNoiCongPage
                            ? elAccent(selectedItem.element)
                            : sectAccent(selectedItem.monPhai);
                          const dotColor = 'rainbow' in acc && acc.rainbow ? '#7c3aed' : ('dotColor' in acc ? acc.dotColor : acc.color);
                          return (
                            <span
                              key={`${tag}-${idx}`}
                              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 hover:-translate-y-0.5"
                              style={{
                                background: 'linear-gradient(135deg, var(--bg-sunken), var(--bg-card))',
                                border: '1px solid var(--border-strong)',
                                color: 'var(--text-1)',
                                boxShadow: '0 2px 6px -3px rgba(0,0,0,0.14)',
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: dotColor, boxShadow: `0 0 6px ${dotColor}` }}
                              />
                              {tag}
                            </span>
                          );
                        })}
                  </div>
                </div>
                <button onClick={() => setSelectedItem(null)} className="p-1.5 rounded-lg cursor-pointer transition-colors shrink-0" style={{ color: '#dc2626' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239,68,68,0.1)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 overflow-hidden">
                {/* Tabs */}
                {(selectedItem.detail || selectedItem.upgrade) && (
                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={() => setActiveModalTab('detail')}
                      className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
                      style={{
                        backgroundColor: activeModalTab === 'detail' ? 'var(--bg-sunken)' : 'transparent',
                        color: activeModalTab === 'detail' ? 'var(--text-1)' : 'var(--text-3)',
                        border: activeModalTab === 'detail' ? '1px solid var(--border)' : '1px solid transparent',
                        transition: 'background-color 0.2s, color 0.2s, border-color 0.2s'
                      }}
                      onMouseEnter={e => {
                        if (activeModalTab !== 'detail') {
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)';
                          (e.currentTarget as HTMLElement).style.color = 'var(--text-1)';
                        }
                      }}
                      onMouseLeave={e => {
                        if (activeModalTab !== 'detail') {
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                          (e.currentTarget as HTMLElement).style.color = 'var(--text-3)';
                        }
                      }}
                    >
                      Mô tả
                    </button>
                    {selectedItem.detail && (
                      <button
                        onClick={() => setActiveModalTab('stats')}
                        className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
                        style={{
                          backgroundColor: activeModalTab === 'stats' ? 'var(--bg-sunken)' : 'transparent',
                          color: activeModalTab === 'stats' ? 'var(--text-1)' : 'var(--text-3)',
                          border: activeModalTab === 'stats' ? '1px solid var(--border)' : '1px solid transparent',
                          transition: 'background-color 0.2s, color 0.2s, border-color 0.2s'
                        }}
                        onMouseEnter={e => {
                          if (activeModalTab !== 'stats') {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)';
                            (e.currentTarget as HTMLElement).style.color = 'var(--text-1)';
                          }
                        }}
                        onMouseLeave={e => {
                          if (activeModalTab !== 'stats') {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                            (e.currentTarget as HTMLElement).style.color = 'var(--text-3)';
                          }
                        }}
                      >
                        Chi tiết
                      </button>
                    )}
                    {selectedItem.upgrade && (
                      <button
                        onClick={() => setActiveModalTab('upgrade')}
                        className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
                        style={{
                          backgroundColor: activeModalTab === 'upgrade' ? 'var(--bg-sunken)' : 'transparent',
                          color: activeModalTab === 'upgrade' ? 'var(--text-1)' : 'var(--text-3)',
                          border: activeModalTab === 'upgrade' ? '1px solid var(--border)' : '1px solid transparent',
                          transition: 'background-color 0.2s, color 0.2s, border-color 0.2s'
                        }}
                        onMouseEnter={e => {
                          if (activeModalTab !== 'upgrade') {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)';
                            (e.currentTarget as HTMLElement).style.color = 'var(--text-1)';
                          }
                        }}
                        onMouseLeave={e => {
                          if (activeModalTab !== 'upgrade') {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                            (e.currentTarget as HTMLElement).style.color = 'var(--text-3)';
                          }
                        }}
                      >
                        Nâng cấp
                      </button>
                    )}
                  </div>
                )}
                
                {/* Tab Content */}
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={activeModalTab}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                  >
                  {activeModalTab === 'detail' ? (
                    <>
                      <ScrollableContent label="Mô tả chi tiết">
                        <div className="font-medium leading-relaxed" style={{ color: 'var(--text-1)', fontSize: '14px' }}>{renderDetails(selectedItem)}</div>
                      </ScrollableContent>
                    </>
                  ) : activeModalTab === 'stats' ? (
                    <>
                      <ScrollableContent label="Thông số">
                        <p className="font-medium leading-relaxed" style={{ color: '#3b3b3b', fontSize: '14px' }}>{highlightText(selectedItem.detail || '', selectedItem, true)}</p>
                      </ScrollableContent>
                    </>
                  ) : (
                    <>
                      <ScrollableContent label="Nâng cấp kỹ năng">
                        <p className="font-medium leading-relaxed" style={{ color: '#3b3b3b', fontSize: '14px' }}>{highlightText(selectedItem.upgrade || '', selectedItem)}</p>
                      </ScrollableContent>
                    </>
                  )}
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="px-6 pb-6">
                <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                  className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-red-600/20 text-sm cursor-pointer"
                  onClick={() => setSelectedItem(null)}
                >Đóng lại</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thanh so sánh nhanh nổi phía dưới (tối đa 3 mục) */}
      <AnimatePresence>
        {isEnhancedPage && compareItems.length > 0 && !compareOpen && (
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
              {compareItems.map(item => {
                const key = getItemKey(item);
                return (
                  <div key={key} className="relative group">
                    <div
                      className="w-10 h-10 overflow-hidden flex items-center justify-center"
                      title={item.name}
                    >
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                      ) : (
                        <span className="text-lg">{item.icon || '📜'}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompare(item)}
                      aria-label={`Bỏ ${item.name}`}
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center cursor-pointer shadow"
                    >
                      <X size={10} />
                    </button>
                  </div>
                );
              })}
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

      {/* Modal so sánh nhanh */}
      <AnimatePresence>
        {isEnhancedPage && compareOpen && compareItems.length > 0 && (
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
              className="rounded-2xl shadow-2xl max-w-6xl w-full max-h-[92vh] flex flex-col border"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="relative z-30 flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-b shrink-0 rounded-t-2xl" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
                <div className="flex items-center gap-2 shrink-0">
                  <GitCompareArrows size={18} style={{ color: '#dc2626' }} />
                  <h3 className="text-base font-black whitespace-nowrap" style={{ color: 'var(--text-1)' }}>
                    So sánh {itemSingularLabel} ({compareItems.length}/3)
                  </h3>
                </div>

                {/* Bộ chọn & tìm nhanh gộp trên header */}
                <div
                  ref={comparePickerRef}
                  className="flex flex-wrap items-center gap-2 flex-1 justify-center min-w-[260px]"
                >
                  {/* Dropmenu chọn tên */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setComparePickerOpen(prev => (prev === 'dropdown' ? null : 'dropdown'))}
                      className="inline-flex items-center justify-between gap-1.5 w-[170px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                      style={{
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: comparePickerOpen === 'dropdown' ? 'rgba(220,38,38,0.45)' : 'var(--border)',
                        color: 'var(--text-1)',
                      }}
                      aria-haspopup="listbox"
                      aria-expanded={comparePickerOpen === 'dropdown'}
                    >
                      <span className="truncate">Chọn tên {itemSingularLabel}</span>
                      <motion.span
                        animate={{ rotate: comparePickerOpen === 'dropdown' ? 180 : 0 }}
                        transition={{ duration: 0.18 }}
                        className="inline-flex shrink-0 opacity-65"
                      >
                        <ChevronDown size={14} />
                      </motion.span>
                    </button>

                    <AnimatePresence>
                      {comparePickerOpen === 'dropdown' && (
                        <div className="absolute left-1/2 -translate-x-1/2 mt-1.5 z-50">
                          <motion.div
                            role="listbox"
                            initial={{ opacity: 0, y: -6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                            className="w-max min-w-full max-w-[min(340px,85vw)] rounded-2xl border p-1.5 shadow-2xl"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                          >
                            <div className="max-h-64 overflow-y-auto custom-scrollbar pr-0.5">
                              {(() => {
                                const grouped: Record<string, GameItem[]> = {};
                                [...items]
                                  .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
                                  .forEach(opt => {
                                    const letter = (opt.name.trim()[0] || '#').toUpperCase();
                                    (grouped[letter] ??= []).push(opt);
                                  });
                                return Object.keys(grouped)
                                  .sort((a, b) => a.localeCompare(b, 'vi'))
                                  .map((letter, gi) => (
                                    <div key={letter}>
                                      {gi > 0 && (
                                        <div className="my-1 mx-1.5 h-px" style={{ backgroundColor: 'var(--border)' }} />
                                      )}
                                      <div
                                        className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-black uppercase tracking-wider"
                                        style={{ color: '#2563eb' }}
                                      >
                                        {letter}
                                      </div>
                                      <div className="space-y-0.5">
                                        {grouped[letter].map(opt => {
                                          const optKey = getItemKey(opt);
                                          const isSel = compareItems.some(c => getItemKey(c) === optKey);
                                          const isFull = !isSel && compareItems.length >= 3;
                                          return (
                                            <button
                                              key={optKey}
                                              type="button"
                                              role="option"
                                              aria-selected={isSel}
                                              disabled={isFull}
                                              onClick={() => {
                                                toggleCompare(opt);
                                                if (!isSel && compareItems.length >= 2) {
                                                  setComparePickerOpen(null);
                                                }
                                              }}
                                              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                                              style={{
                                                backgroundColor: isSel ? 'rgba(220,38,38,0.1)' : 'transparent',
                                                color: isSel ? '#dc2626' : 'var(--text-1)',
                                              }}
                                              onMouseEnter={e => {
                                                if (!isSel && !isFull) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                                              }}
                                              onMouseLeave={e => {
                                                if (!isSel) e.currentTarget.style.backgroundColor = 'transparent';
                                              }}
                                            >
                                              <div className="w-7 h-7 shrink-0 flex items-center justify-center overflow-hidden">
                                                {opt.imageUrl ? (
                                                  <img src={opt.imageUrl} alt={opt.name} className="w-full h-full object-contain" />
                                                ) : (
                                                  <span className="text-base">{opt.icon || '📜'}</span>
                                                )}
                                              </div>
                                              <div className="flex-1 min-w-0 pr-1">
                                                <div className="text-xs font-bold whitespace-nowrap">{opt.name}</div>
                                                {(opt.monPhai || opt.element) && (
                                                  <div className="text-[10.5px] whitespace-nowrap" style={{ color: isSel ? '#dc2626' : 'var(--text-3)' }}>
                                                    {opt.monPhai || opt.element}
                                                  </div>
                                                )}
                                              </div>
                                              {isSel && <Check size={14} strokeWidth={2.5} className="shrink-0" />}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ));
                              })()}
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Ô search tìm nhanh */}
                  <div className="relative flex-1 min-w-[160px] max-w-[230px]">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--text-3)' }}
                    />
                    <input
                      type="text"
                      value={compareSearch}
                      onFocus={() => setComparePickerOpen('search')}
                      onChange={e => {
                        setCompareSearch(e.target.value);
                        setComparePickerOpen('search');
                      }}
                      placeholder={`Tìm ${itemSingularLabel} để thêm...`}
                      className="w-full pl-8 pr-7 py-1.5 rounded-xl text-xs font-medium outline-none border transition-all"
                      style={{
                        backgroundColor: 'var(--bg-sunken)',
                        borderColor: comparePickerOpen === 'search' ? 'rgba(220,38,38,0.45)' : 'var(--border)',
                        color: 'var(--text-1)',
                      }}
                    />
                    {compareSearch && (
                      <button
                        type="button"
                        onClick={() => setCompareSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded cursor-pointer"
                        style={{ color: 'var(--text-3)' }}
                        aria-label="Xóa tìm kiếm"
                      >
                        <X size={12} />
                      </button>
                    )}

                    <AnimatePresence>
                      {comparePickerOpen === 'search' && (
                        <div className="absolute left-1/2 -translate-x-1/2 mt-1.5 z-50">
                          <motion.div
                            initial={{ opacity: 0, y: -6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                            className="w-max min-w-[230px] max-w-[min(340px,85vw)] rounded-2xl border p-1.5 shadow-2xl"
                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                          >
                            <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-0.5 pr-0.5">
                              {compareCandidateItems.length > 0 ? (
                                compareCandidateItems.map(opt => {
                                  const optKey = getItemKey(opt);
                                  const isSel = compareItems.some(c => getItemKey(c) === optKey);
                                  const isFull = !isSel && compareItems.length >= 3;
                                  return (
                                    <button
                                      key={optKey}
                                      type="button"
                                      disabled={isFull}
                                      onClick={() => {
                                        toggleCompare(opt);
                                        setCompareSearch('');
                                        setComparePickerOpen(null);
                                      }}
                                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                                      style={{
                                        backgroundColor: isSel ? 'rgba(220,38,38,0.1)' : 'transparent',
                                        color: isSel ? '#dc2626' : 'var(--text-1)',
                                      }}
                                      onMouseEnter={e => {
                                        if (!isSel && !isFull) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                                      }}
                                      onMouseLeave={e => {
                                        if (!isSel) e.currentTarget.style.backgroundColor = 'transparent';
                                      }}
                                    >
                                      <div className="w-7 h-7 shrink-0 flex items-center justify-center overflow-hidden">
                                        {opt.imageUrl ? (
                                          <img src={opt.imageUrl} alt={opt.name} className="w-full h-full object-contain" />
                                        ) : (
                                          <span className="text-base">{opt.icon || '📜'}</span>
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0 pr-1">
                                        <div className="text-xs font-bold whitespace-nowrap">{opt.name}</div>
                                        {opt.nameZh && (
                                          <div className="text-[10.5px] font-chinese whitespace-nowrap" style={{ color: isSel ? '#dc2626' : 'var(--text-3)' }}>
                                            {opt.nameZh}
                                          </div>
                                        )}
                                      </div>
                                      {isSel && <Check size={14} strokeWidth={2.5} className="shrink-0" />}
                                    </button>
                                  );
                                })
                              ) : (
                                <div className="py-4 px-3 text-center text-xs whitespace-nowrap" style={{ color: 'var(--text-3)' }}>
                                  Không tìm thấy {itemSingularLabel} phù hợp
                                </div>
                              )}
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  {compareItems.some(it => it.detail || it.upgrade) && (
                    <div
                      className="inline-flex items-center p-0.5 rounded-xl border shrink-0"
                      style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                      role="tablist"
                      aria-label="Chuyển đổi nội dung so sánh"
                    >
                      {([
                        { key: 'content', label: 'Nội dung', show: true },
                        { key: 'detail', label: 'Chi tiết', show: compareItems.some(it => !!it.detail) },
                        { key: 'upgrade', label: 'Nâng cấp', show: compareItems.some(it => !!it.upgrade) },
                      ] as const)
                        .filter(t => t.show)
                        .map(tab => {
                          const active = compareTab === tab.key;
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setCompareTab(tab.key)}
                              className="relative px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                              style={{ color: active ? '#dc2626' : 'var(--text-3)' }}
                            >
                              {active && (
                                <motion.span
                                  layoutId="datagrid-compare-tab"
                                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                                  className="absolute inset-0 rounded-lg border"
                                  style={{
                                    backgroundColor: 'rgba(220,38,38,0.1)',
                                    borderColor: 'rgba(220,38,38,0.35)',
                                  }}
                                />
                              )}
                              <span className="relative z-10">{tab.label}</span>
                            </button>
                          );
                        })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setCompareOpen(false)}
                    className="p-1.5 rounded-lg cursor-pointer transition-colors"
                    style={{ color: '#dc2626' }}
                    aria-label="Đóng so sánh"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <SmoothHeightBox className="p-5">
                <div
                  className={`grid grid-cols-1 gap-4 ${
                    compareItems.length === 1
                      ? 'max-w-lg mx-auto'
                      : compareItems.length === 2
                        ? 'md:grid-cols-2'
                        : 'md:grid-cols-3'
                  }`}
                >
                  {compareItems.map(item => {
                    const key = getItemKey(item);
                    const acc = getItemAccent(item);
                    return (
                      <div
                        key={key}
                        className="rounded-2xl border p-4 flex flex-col gap-3"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: acc.border,
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-14 h-14 overflow-hidden shrink-0 flex items-center justify-center"
                          >
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-2xl">{item.icon || '📜'}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-lg leading-tight" style={{ color: 'var(--text-1)', fontFamily: 'var(--font-skill)', fontWeight: 100 }}>
                              {item.name}
                            </h4>
                            {item.nameZh && (
                              <p className="text-xs font-chinese" style={{ color: 'var(--text-3)' }}>
                                {item.nameZh}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {isNoiCongPage ? (
                                <>
                                  <ElementPill element={item.element} size="sm" />
                                  <RarityPill type={item.itemType} size="sm" hovered />
                                </>
                              ) : (
                                <>
                                  <SectPill sect={item.monPhai} size="sm" />
                                  {item.itemType && !item.itemType.includes('·') && (
                                    <ModePill type={item.itemType} size="sm" />
                                  )}
                                </>
                              )}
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

                        {item.stats && item.stats.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {item.stats.map(st => (
                              <span
                                key={st}
                                className="px-2 py-0.5 rounded-md text-[11px] font-semibold border"
                                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-2)' }}
                              >
                                {st}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="overflow-hidden">
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                              key={compareTab}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                              className="text-[13.5px] leading-relaxed font-medium"
                              style={{ color: 'var(--text-1)' }}
                            >
                              {compareTab === 'content' ? (
                                renderDetails(item, true)
                              ) : compareTab === 'detail' ? (
                                item.detail ? (
                                  highlightText(item.detail, item, true)
                                ) : (
                                  <span className="text-xs italic" style={{ color: 'var(--text-3)' }}>
                                    Không có chỉ số chi tiết.
                                  </span>
                                )
                              ) : item.upgrade ? (
                                highlightText(item.upgrade, item, false)
                              ) : (
                                <span className="text-xs italic" style={{ color: 'var(--text-3)' }}>
                                  Không có thông tin nâng cấp.
                                </span>
                              )}
                            </motion.div>
                          </AnimatePresence>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </SmoothHeightBox>

              <div className="px-6 py-4 border-t flex items-center justify-end gap-2.5 shrink-0 rounded-b-2xl" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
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



