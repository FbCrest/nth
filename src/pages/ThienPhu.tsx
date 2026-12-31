import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Search, Shield, Sparkles, Swords, X } from 'lucide-react';
import { thienPhuAll, ThienPhuItem, ThienPhuTab } from '../data/thien-phu';

const TAB_META: Record<
  ThienPhuTab,
  { color: string; bg: string; border: string; glow: string; gradient: string; Icon: typeof Swords }
> = {
  DPS: {
    color: '#dc2626',
    bg: 'rgba(220,38,38,0.12)',
    border: 'rgba(220,38,38,0.42)',
    glow: 'rgba(220,38,38,0.22)',
    gradient: 'linear-gradient(135deg, rgba(220,38,38,0.12), rgba(249,115,22,0.04))',
    Icon: Swords,
  },
  Tank: {
    color: '#b45309',
    bg: 'rgba(217,119,6,0.14)',
    border: 'rgba(217,119,6,0.44)',
    glow: 'rgba(217,119,6,0.22)',
    gradient: 'linear-gradient(135deg, rgba(217,119,6,0.14), rgba(245,158,11,0.04))',
    Icon: Shield,
  },
  Buff: {
    color: '#15803d',
    bg: 'rgba(22,163,74,0.13)',
    border: 'rgba(22,163,74,0.42)',
    glow: 'rgba(22,163,74,0.22)',
    gradient: 'linear-gradient(135deg, rgba(22,163,74,0.13), rgba(16,185,129,0.04))',
    Icon: Sparkles,
  },
};

// Highlight {text|color} → hỗ trợ nhiều màu: red, purple, yellow
function HighlightText({ text }: { text: string }) {
  const parts = text.split(/(\{[^}]+\})/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('{') && part.endsWith('}')) {
          const content = part.slice(1, -1);
          const [textPart, color] = content.split('|');
          const colorClass =
            color === 'purple'
              ? 'text-purple-600'
              : color === 'yellow'
                ? 'text-amber-500'
                : 'text-red-600';
          return (
            <span key={i} className={`${colorClass} font-bold`}>
              {textPart}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

// Badge tag đồng bộ kiểu pill chấm màu phát sáng
function Tag({ label, accentColor }: { label: string; accentColor: string }) {
  return (
    <span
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
        style={{ backgroundColor: accentColor, boxShadow: `0 0 6px ${accentColor}` }}
      />
      {label}
    </span>
  );
}

// Square avatar icon (giữ ảnh vuông không bo góc)
function TalentTile({
  item,
  selected,
  onClick,
}: {
  item: ThienPhuItem;
  selected: boolean;
  onClick: () => void;
}) {
  const GOLD = '#c9a84c';
  const GLOW = 'rgba(201,168,76,0.48)';

  return (
    <button
      type="button"
      onClick={onClick}
      title={item.name}
      className="group flex flex-col items-center gap-2 cursor-pointer bg-transparent border-0 p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
    >
      <div
        className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] xl:w-[78px] xl:h-[78px] overflow-hidden shrink-0 transition-all duration-200 group-hover:-translate-y-1"
        style={{
          borderRadius: 0,
          border: selected ? `2px solid ${GOLD}` : '2px solid var(--border)',
          background: 'var(--bg-sunken)',
          transform: selected ? 'scale(1.06)' : undefined,
          boxShadow: selected ? `0 6px 18px -4px ${GLOW}` : '0 2px 6px -3px rgba(0,0,0,0.15)',
        }}
      >
        <img
          src={item.imageUrl}
          alt={item.name}
          className="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-105"
          onError={e => {
            (e.target as HTMLImageElement).style.opacity = '0.3';
          }}
        />
      </div>
      <div
        className="text-xs xl:text-[13px] text-center leading-snug max-w-[116px] xl:max-w-[128px] transition-colors duration-150"
        style={{
          fontWeight: selected ? 700 : 500,
          color: selected ? 'var(--text-1)' : 'var(--text-2)',
        }}
      >
        {item.name}
      </div>
    </button>
  );
}

const TABS: ThienPhuTab[] = ['DPS', 'Tank', 'Buff'];

export default function ThienPhu() {
  const [activeTab, setActiveTab] = useState<ThienPhuTab>('DPS');
  const [selected, setSelected] = useState<ThienPhuItem>(thienPhuAll['DPS'][0]);
  const [searchTerm, setSearchTerm] = useState('');

  const meta = TAB_META[activeTab];

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = thienPhuAll[activeTab];
    if (!q) return list;
    return list.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.nameZh?.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some(t => t.toLowerCase().includes(q))
    );
  }, [activeTab, searchTerm]);

  const handleTabChange = (tab: ThienPhuTab) => {
    setActiveTab(tab);
    setSearchTerm('');
    setSelected(thienPhuAll[tab][0]);
  };

  // Khi lọc tìm kiếm làm mất item đang chọn thì tự chọn item đầu tiên
  useEffect(() => {
    if (filteredItems.length > 0 && !filteredItems.some(i => i.id === selected.id)) {
      setSelected(filteredItems[0]);
    }
  }, [filteredItems, selected.id]);

  const currentIndex = filteredItems.findIndex(i => i.id === selected.id);

  const goPrev = () => {
    if (filteredItems.length <= 1) return;
    const prevIdx = (currentIndex - 1 + filteredItems.length) % filteredItems.length;
    setSelected(filteredItems[prevIdx]);
  };

  const goNext = () => {
    if (filteredItems.length <= 1) return;
    const nextIdx = (currentIndex + 1) % filteredItems.length;
    setSelected(filteredItems[nextIdx]);
  };

  // Hỗ trợ phím mũi tên trái / phải để lướt nhanh
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[1160px] 2xl:max-w-[1280px] mx-auto px-4 sm:px-6 py-5 pb-14 space-y-4"
    >
      {/* ── Thanh công cụ: Tabs DPS / Tank / Buff + Tìm kiếm ── */}
      <div
        className="rounded-2xl border p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div
          className="inline-flex items-center p-1 rounded-xl border"
          style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
          role="tablist"
          aria-label="Vai trò thiên phú"
        >
          {TABS.map(tab => {
            const active = tab === activeTab;
            const tMeta = TAB_META[tab];
            const Icon = tMeta.Icon;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(tab)}
                className="relative inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
                style={{ color: active ? tMeta.color : 'var(--text-3)' }}
              >
                {active && (
                  <motion.span
                    layoutId="tp-role-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg shadow-sm"
                    style={{ backgroundColor: tMeta.bg, border: `1px solid ${tMeta.border}` }}
                  />
                )}
                <Icon size={15} className="relative z-10" />
                <span className="relative z-10">{tab}</span>
                <span
                  className="relative z-10 text-[11px] font-bold px-1.5 py-0.5 rounded-md"
                  style={{
                    backgroundColor: active ? 'rgba(255,255,255,0.45)' : 'var(--bg-card)',
                    color: active ? tMeta.color : 'var(--text-3)',
                  }}
                >
                  {thienPhuAll[tab].length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 sm:w-[260px] xl:w-[300px]">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-3)' }}
            />
            <input
              type="text"
              placeholder="Tìm thiên phú, hiệu ứng..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2 rounded-xl text-sm outline-none border transition-all"
              style={{
                backgroundColor: 'var(--bg-sunken)',
                borderColor: 'var(--border)',
                color: 'var(--text-1)',
              }}
              onFocus={e => {
                e.currentTarget.style.borderColor = meta.color;
                e.currentTarget.style.boxShadow = `0 0 0 3px ${meta.glow}`;
              }}
              onBlur={e => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Xóa từ khóa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md cursor-pointer"
                style={{ color: 'var(--text-3)' }}
              >
                <X size={14} />
              </button>
            )}
          </div>
          <span
            className="hidden sm:inline-flex text-xs font-semibold px-2.5 py-2 rounded-xl border whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-sunken)',
              borderColor: 'var(--border)',
              color: 'var(--text-2)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <strong className="mr-1" style={{ color: 'var(--text-1)' }}>
              {filteredItems.length}
            </strong>
            / {thienPhuAll[activeTab].length}
          </span>
        </div>
      </div>

      {/* ── Main 2-column layout (cân đối trên cả laptop & Full HD+) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_440px] gap-5 items-start">
        {/* LEFT — Lưới thiên phú */}
        <div
          className="rounded-2xl border p-4 sm:p-5 shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-3 mb-4">
            <span
              className="h-px flex-1"
              style={{ background: 'linear-gradient(to right, transparent, var(--border))' }}
            />
            <span
              className="text-xs font-black uppercase tracking-[0.14em]"
              style={{ color: meta.color }}
            >
              {activeTab} · {filteredItems.length} thiên phú
            </span>
            <span
              className="h-px flex-1"
              style={{ background: 'linear-gradient(to left, transparent, var(--border))' }}
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${searchTerm}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {filteredItems.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5 gap-x-2.5 gap-y-4 justify-items-center">
                  {filteredItems.map(item => (
                    <TalentTile
                      key={item.id}
                      item={item}
                      selected={selected.id === item.id}
                      onClick={() => setSelected(item)}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center">
                  <p className="text-sm font-medium" style={{ color: 'var(--text-3)' }}>
                    Không tìm thấy thiên phú phù hợp
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT — Khung chi tiết (sticky khi cuộn) */}
        <div className="lg:sticky lg:top-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.985 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border overflow-hidden shadow-md"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
            >
              {/* Header */}
              <div
                className="flex items-start gap-3.5 p-4 sm:p-5 border-b"
                style={{ background: meta.gradient, borderColor: 'var(--border)' }}
              >
                <div
                  className="w-[62px] h-[62px] xl:w-[68px] xl:h-[68px] shrink-0 overflow-hidden"
                  style={{
                    borderRadius: 0,
                    border: '2px solid #c9a84c',
                    background: 'var(--bg-sunken)',
                    boxShadow: '0 6px 18px -6px rgba(201,168,76,0.45)',
                  }}
                >
                  <img
                    src={selected.imageUrl}
                    alt={selected.name}
                    className="w-full h-full object-cover block"
                    onError={e => {
                      (e.target as HTMLImageElement).style.opacity = '0';
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h2
                    className="text-lg xl:text-xl leading-tight"
                    style={{
                      color: 'var(--text-1)',
                      fontFamily: 'var(--font-skill)',
                      fontWeight: 100,
                    }}
                  >
                    {selected.name}
                  </h2>
                  <p
                    className="text-sm xl:text-base font-chinese mt-0.5 mb-2.5"
                    style={{ color: 'var(--text-2)' }}
                  >
                    {selected.nameZh}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.tags.map(tag => (
                      <Tag key={tag} label={tag} accentColor={meta.color} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="p-4 sm:p-5 space-y-3.5">
                <p
                  className="text-[14px] leading-[1.8] font-medium"
                  style={{ color: 'var(--text-1)' }}
                >
                  <HighlightText text={selected.description} />
                </p>

                {/* Chú thích 3 bậc màu */}
                <div
                  className="pt-3.5 border-t flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-600" />
                    Bậc 1 (Thấp)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-purple-600" />
                    Bậc 2 (Trung)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Bậc 3 (Cao)
                  </span>
                </div>
              </div>

              {/* Điều hướng trước / sau */}
              {filteredItems.length > 1 && (
                <div
                  className="px-5 py-3 border-t flex items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={goPrev}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-2)',
                    }}
                  >
                    <ChevronLeft size={14} /> Trước
                  </button>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {currentIndex >= 0 ? currentIndex + 1 : 1} / {filteredItems.length} · phím ← →
                  </span>
                  <button
                    type="button"
                    onClick={goNext}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-2)',
                    }}
                  >
                    Sau <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
