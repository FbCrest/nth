import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  LogOut,
  Eye,
  EyeOff,
  ChevronDown,
  Check,
  Search,
  Copy,
  Shield,
  Swords,
  Sparkles,
  Layers,
} from 'lucide-react';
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
const SLOT_LIST = SLOTS.slice(1);
const LOAI_LIST = ['PVE', 'PVP', 'Hỗ Trợ', 'Phòng Ngự'];

function parseLoais(loai?: string | null): string[] {
  if (!loai) return [];
  const parts = loai
    .split(/[,/·|+]+/)
    .map(s => s.trim())
    .filter(Boolean);
  return Array.from(new Set(parts)).sort((a, b) => {
    const ia = LOAI_LIST.indexOf(a);
    const ib = LOAI_LIST.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b, 'vi');
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

function toggleLoaiValue(current: string, target: string): string {
  const list = parseLoais(current);
  const next = list.includes(target)
    ? list.filter(x => x !== target)
    : [...list, target];
  return parseLoais(next.join(', ')).join(', ');
}

const loaiAccent = (loai?: string | null) => {
  const t = parseLoais(loai)[0] ?? (loai ?? '').trim();
  if (t === 'PVP') {
    return {
      color: '#dc2626',
      bg: 'rgba(220,38,38,0.1)',
      hoverBg: 'rgba(220,38,38,0.045)',
      border: 'rgba(220,38,38,0.36)',
    };
  }
  if (t === 'PVE') {
    return {
      color: '#15803d',
      bg: 'rgba(22,163,74,0.1)',
      hoverBg: 'rgba(22,163,74,0.045)',
      border: 'rgba(22,163,74,0.36)',
    };
  }
  if (t === 'Hỗ Trợ') {
    return {
      color: '#1d4ed8',
      bg: 'rgba(59,130,246,0.1)',
      hoverBg: 'rgba(59,130,246,0.045)',
      border: 'rgba(59,130,246,0.36)',
    };
  }
  if (t === 'Phòng Ngự') {
    return {
      color: '#b45309',
      bg: 'rgba(217,119,6,0.12)',
      hoverBg: 'rgba(217,119,6,0.05)',
      border: 'rgba(217,119,6,0.38)',
    };
  }
  return {
    color: 'var(--text-2)',
    bg: 'var(--bg-sunken)',
    hoverBg: 'var(--bg-hover)',
    border: 'var(--border)',
  };
};

function LoaiPill({ loai }: { loai?: string | null }) {
  const list = parseLoais(loai);
  if (list.length === 0) return <span style={{ color: 'var(--text-3)' }}>—</span>;
  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-1">
      {list.map(item => {
        const acc = loaiAccent(item);
        return (
          <span
            key={item}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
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
    </div>
  );
}

// ── Login form ──
function LoginForm({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Lookup email từ username qua Supabase function
    const { data: emailData, error: lookupErr } = await supabase.rpc(
      'get_email_by_username',
      { p_username: email.trim() }
    );

    if (lookupErr || !emailData) {
      setError('Tên đăng nhập không tồn tại');
      setLoading(false);
      return;
    }

    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: emailData,
      password,
    });

    setLoading(false);
    if (signInErr) setError('Mật khẩu không đúng');
    else onLogin();
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg-page)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-sm rounded-2xl border p-8 shadow-xl"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2.5 mb-6">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'rgba(220,38,38,0.12)', color: '#dc2626' }}
          >
            <Shield size={18} />
          </div>
          <div>
            <h1 className="text-lg font-black leading-tight" style={{ color: 'var(--text-1)' }}>
              Đăng nhập Admin
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-3)' }}>
              Quản lý dữ liệu Nghịch Thủy Hàn
            </p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="text-xs font-bold uppercase tracking-wider mb-1.5 block"
              style={{ color: 'var(--text-3)' }}
            >
              Tên đăng nhập
            </label>
            <input
              type="text"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="Tên đăng nhập"
              className="w-full rounded-xl px-4 py-2.5 text-sm border outline-none transition-all"
              style={{
                backgroundColor: 'var(--bg-sunken)',
                borderColor: 'var(--border)',
                color: 'var(--text-1)',
              }}
            />
          </div>
          <div>
            <label
              className="text-xs font-bold uppercase tracking-wider mb-1.5 block"
              style={{ color: 'var(--text-3)' }}
            >
              Mật khẩu
            </label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                className="w-full rounded-xl px-4 py-2.5 pr-10 text-sm border outline-none transition-all"
                style={{
                  backgroundColor: 'var(--bg-sunken)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-1)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--text-3)' }}
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          {error && <p className="text-xs font-medium text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-2.5 text-sm font-bold cursor-pointer transition-colors bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/20 disabled:opacity-70"
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ── Reusable filter dropdown ──
function FilterDropdown({
  label,
  value,
  options,
  onChange,
  formatLabel,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  formatLabel?: (v: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = value !== 'Tất Cả';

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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center justify-between gap-2 min-w-[130px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all"
        style={
          active
            ? {
                backgroundColor: 'rgba(220,38,38,0.1)',
                borderColor: 'rgba(220,38,38,0.4)',
                color: '#dc2626',
              }
            : {
                backgroundColor: 'var(--bg-sunken)',
                borderColor: open ? 'rgba(220,38,38,0.45)' : 'var(--border)',
                color: 'var(--text-1)',
              }
        }
      >
        <span className="truncate">
          {value === 'Tất Cả' ? label : formatLabel ? formatLabel(value) : value}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="shrink-0 flex opacity-65"
        >
          <ChevronDown size={14} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 z-50 mt-2 min-w-full w-max max-w-[260px] rounded-2xl border p-1.5 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-0.5">
              {options.map(opt => {
                const isSel = value === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={isSel}
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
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
                    <span className="truncate">
                      {opt === 'Tất Cả' ? label : formatLabel ? formatLabel(opt) : opt}
                    </span>
                    {isSel && <Check size={13} strokeWidth={2.5} className="shrink-0" />}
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

// ── Item form modal ──
type FormData = {
  ten: string;
  ten_zh: string;
  mo_ta: string;
  chi_tiet: string;
  slot: string;
  loai: string;
  cap: string;
  mua_giai: string;
};
const EMPTY_FORM: FormData = {
  ten: '',
  ten_zh: '',
  mo_ta: '',
  chi_tiet: '',
  slot: '',
  loai: '',
  cap: '',
  mua_giai: '',
};

function ItemModal({
  item,
  isDuplicate = false,
  onClose,
  onSaved,
  seasons,
  caps,
}: {
  item: TrangBi | null;
  isDuplicate?: boolean;
  onClose: () => void;
  onSaved: () => void;
  seasons: string[];
  caps: string[];
}) {
  const isEdit = !!item && !isDuplicate;
  const [form, setForm] = useState<FormData>(
    item
      ? {
          ten: isDuplicate ? `${item.ten} (Bản sao)` : item.ten,
          ten_zh: item.ten_zh ?? '',
          mo_ta: item.mo_ta ?? '',
          chi_tiet: item.chi_tiet ?? '',
          slot: item.slot ?? '',
          loai: item.loai ?? '',
          cap: (item as any).cap ?? '',
          mua_giai: (item as any).mua_giai ?? '',
        }
      : EMPTY_FORM
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(item?.image_url ?? '');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const applyFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyFile(e.target.files?.[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ten.trim()) {
      setError('Tên trang bị không được trống');
      return;
    }
    setUploading(true);
    setError('');

    let image_url = item?.image_url ?? null;

    if (imageFile) {
      const ext = imageFile.name.split('.').pop();
      const path = `${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('trang-bi-images')
        .upload(path, imageFile, { upsert: true });
      if (upErr) {
        setError('Lỗi upload ảnh: ' + upErr.message);
        setUploading(false);
        return;
      }
      const { data: urlData } = supabase.storage
        .from('trang-bi-images')
        .getPublicUrl(path);
      image_url = urlData.publicUrl;
    }

    const payload = {
      ten: form.ten.trim(),
      ten_zh: form.ten_zh.trim() || null,
      mo_ta: form.mo_ta.trim() || null,
      chi_tiet: form.chi_tiet.trim() || null,
      slot: form.slot.trim() || null,
      loai: form.loai.trim() || null,
      cap: form.cap.trim() || null,
      mua_giai: form.mua_giai.trim() || null,
      tags: [],
      image_url,
    };

    if (isEdit) {
      const { error: dbErr } = await supabase
        .from('trang_bi')
        .update(payload)
        .eq('id', item!.id);
      if (dbErr) {
        setError(dbErr.message);
        setUploading(false);
        return;
      }
    } else {
      const { error: dbErr } = await supabase.from('trang_bi').insert(payload);
      if (dbErr) {
        setError(dbErr.message);
        setUploading(false);
        return;
      }
    }

    setUploading(false);
    onSaved();
    onClose();
  };

  const inputClass =
    'w-full rounded-xl px-3.5 py-2.5 text-sm outline-none border transition-all';
  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-sunken)',
    borderColor: 'var(--border)',
    color: 'var(--text-1)',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, y: 10, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, y: 10, opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-2xl border shadow-2xl w-full max-w-[1220px] max-h-[90vh] flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h2 className="font-black text-base" style={{ color: 'var(--text-1)' }}>
              {isEdit
                ? 'Sửa trang bị'
                : isDuplicate
                  ? 'Nhân bản trang bị mới'
                  : 'Thêm trang bị mới'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
              Điền thông tin bên dưới · Nhấn Esc để đóng
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg cursor-pointer transition-colors"
            style={{ color: '#dc2626' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          {/* 3 cột tối ưu Full HD+ */}
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar grid grid-cols-1 lg:grid-cols-[240px_1fr_1.15fr] divide-y lg:divide-y-0 lg:divide-x" style={{ borderColor: 'var(--border)' }}>
            {/* Cột 1: Ảnh + gợi ý nhanh */}
            <div className="p-5 space-y-4" style={{ borderColor: 'var(--border)' }}>
              <div>
                <label className="text-xs font-black uppercase tracking-wider mb-2 block" style={{ color: 'var(--text-3)' }}>
                  Hình ảnh
                </label>
                <div
                  onDragOver={e => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setDragging(false);
                    applyFile(e.dataTransfer.files?.[0]);
                  }}
                  className="w-full aspect-square rounded-xl overflow-hidden border-2 border-dashed flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: dragging ? 'rgba(220,38,38,0.06)' : 'var(--bg-sunken)',
                    borderColor: dragging ? '#dc2626' : 'var(--border)',
                  }}
                >
                  {imagePreview ? (
                    <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center px-3">
                      <div className="text-4xl opacity-20 mb-1">🛡️</div>
                      <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                        Kéo thả ảnh vào đây
                      </p>
                    </div>
                  )}
                </div>
                <label
                  className="mt-2.5 flex items-center justify-center gap-2 px-3 py-2 rounded-xl border cursor-pointer text-xs font-bold transition-colors"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-1)',
                    backgroundColor: 'var(--bg-sunken)',
                  }}
                >
                  <Upload size={13} /> Chọn ảnh từ máy
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </label>
              </div>

              {/* Gợi ý mùa giải */}
              {seasons.length > 0 && (
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-3)' }}>
                    Mùa giải nhanh
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {seasons.map(s => {
                      const active = form.mua_giai === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setForm(p => ({ ...p, mua_giai: s }))}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors border"
                          style={{
                            backgroundColor: active ? 'rgba(220,38,38,0.1)' : 'var(--bg-sunken)',
                            color: active ? '#dc2626' : 'var(--text-2)',
                            borderColor: active ? 'rgba(220,38,38,0.35)' : 'var(--border)',
                          }}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Gợi ý cấp */}
              {caps.length > 0 && (
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-3)' }}>
                    Cấp nhanh
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {caps.map(c => {
                      const active = form.cap === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setForm(p => ({ ...p, cap: c }))}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors border"
                          style={{
                            backgroundColor: active ? 'rgba(220,38,38,0.1)' : 'var(--bg-sunken)',
                            color: active ? '#dc2626' : 'var(--text-2)',
                            borderColor: active ? 'rgba(220,38,38,0.35)' : 'var(--border)',
                          }}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Cột 2: Thông tin chính */}
            <div className="p-5 space-y-4" style={{ borderColor: 'var(--border)' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="text-xs font-black uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-3)' }}>
                    Tên trang bị *
                  </label>
                  <input
                    value={form.ten}
                    onChange={e => setForm(p => ({ ...p, ten: e.target.value }))}
                    placeholder="Ví dụ: Thiên Hà Kiếm Giáp"
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-black uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-3)' }}>
                    Tên chữ Hán
                  </label>
                  <input
                    value={form.ten_zh}
                    onChange={e => setForm(p => ({ ...p, ten_zh: e.target.value }))}
                    placeholder="天河剑甲"
                    className={`${inputClass} font-chinese`}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-3)' }}>
                    Cấp trang bị
                  </label>
                  <input
                    value={form.cap}
                    onChange={e => setForm(p => ({ ...p, cap: e.target.value }))}
                    placeholder="Ví dụ: 181"
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-3)' }}>
                    Mùa giải
                  </label>
                  <input
                    value={form.mua_giai}
                    onChange={e => setForm(p => ({ ...p, mua_giai: e.target.value }))}
                    placeholder="Ví dụ: Kỳ Mộng Nguyệt Kiến Lĩnh"
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
              </div>

              {/* Chọn nhanh Vị trí */}
              <div>
                <label className="text-xs font-black uppercase tracking-wider mb-2 block" style={{ color: 'var(--text-3)' }}>
                  Vị trí
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SLOT_LIST.map(s => {
                    const active = form.slot === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, slot: s }))}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                        style={{
                          backgroundColor: active ? 'rgba(220,38,38,0.12)' : 'var(--bg-sunken)',
                          borderColor: active ? 'rgba(220,38,38,0.42)' : 'var(--border)',
                          color: active ? '#dc2626' : 'var(--text-2)',
                        }}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chọn nhanh Loại (chọn được nhiều) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                    Loại
                  </label>
                  <span className="text-[11px]" style={{ color: 'var(--text-3)' }}>
                    Có thể chọn nhiều
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LOAI_LIST.map(l => {
                    const active = parseLoais(form.loai).includes(l);
                    const acc = loaiAccent(l);
                    return (
                      <button
                        key={l}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setForm(p => ({ ...p, loai: toggleLoaiValue(p.loai, l) }))}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                        style={{
                          backgroundColor: active ? acc.bg : 'var(--bg-sunken)',
                          borderColor: active ? acc.border : 'var(--border)',
                          color: active ? acc.color : 'var(--text-2)',
                        }}
                      >
                        {active && <Check size={13} strokeWidth={2.5} className="shrink-0" />}
                        {l}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cột 3: Mô tả & Chỉ số */}
            <div className="p-5 flex flex-col gap-4">
              <div className="flex flex-col flex-1 min-h-[140px]">
                <label className="text-xs font-black uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-3)' }}>
                  Mô tả hiệu ứng
                </label>
                <textarea
                  value={form.mo_ta}
                  onChange={e => setForm(p => ({ ...p, mo_ta: e.target.value }))}
                  placeholder="Mô tả hiệu quả trang bị... (dùng {chữ} để tô đỏ)"
                  className={`${inputClass} flex-1 resize-none leading-relaxed`}
                  style={inputStyle}
                />
              </div>
              <div className="flex flex-col flex-1 min-h-[160px]">
                <label className="text-xs font-black uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-3)' }}>
                  Chi tiết chỉ số (mỗi dòng 1 chỉ số)
                </label>
                <textarea
                  value={form.chi_tiet}
                  onChange={e => setForm(p => ({ ...p, chi_tiet: e.target.value }))}
                  placeholder={'• Khí huyết tối đa: +3661\n• Công kích: +122'}
                  className={`${inputClass} flex-1 resize-none leading-relaxed`}
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div
            className="px-6 py-4 border-t flex flex-wrap items-center justify-between gap-3 shrink-0"
            style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
          >
            <div className="text-xs font-semibold text-red-500 min-h-[16px]">
              {error}
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer transition-colors"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-2)',
                  backgroundColor: 'var(--bg-card)',
                }}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/20 disabled:opacity-70"
              >
                {uploading ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm trang bị'}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ── Main Admin page ──
export default function AdminTrangBi() {
  const [session, setSession] = useState<any>(null);
  const [checking, setChecking] = useState(true);
  const [items, setItems] = useState<TrangBi[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeSlot, setActiveSlot] = useState('Tất cả');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLoai, setFilterLoai] = useState('Tất Cả');
  const [filterCap, setFilterCap] = useState('Tất Cả');
  const [filterSeason, setFilterSeason] = useState('Tất Cả');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TrangBi | null>(null);
  const [isDuplicateMode, setIsDuplicateMode] = useState(false);
  const [deleteItem, setDeleteItem] = useState<TrangBi | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('trang_bi')
      .select('*')
      .order('created_at', { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  };

  const hasFetchedRef = useRef(false);
  useEffect(() => {
    if (session && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchItems();
    }
  }, [session]);

  useEffect(() => {
    if (!deleteItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteItem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteItem]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('trang_bi').delete().eq('id', id);
    setDeleteItem(null);
    fetchItems();
  };

  const seasons = useMemo(
    () =>
      Array.from(new Set(items.map(i => (i as any).mua_giai).filter(Boolean))).sort() as string[],
    [items]
  );

  const caps = useMemo(
    () =>
      (Array.from(new Set(items.map(i => (i as any).cap).filter(Boolean))) as string[]).sort(
        (a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0)
      ),
    [items]
  );

  const statsSummary = useMemo(() => {
    const pvp = items.filter(i => parseLoais(i.loai).includes('PVP')).length;
    const pve = items.filter(i => parseLoais(i.loai).includes('PVE')).length;
    const other = items.filter(i => {
      const ls = parseLoais(i.loai);
      return !ls.includes('PVP') && !ls.includes('PVE');
    }).length;
    return { total: items.length, pvp, pve, other, seasons: seasons.length };
  }, [items, seasons]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items
      .filter(item => {
        const matchSlot = activeSlot === 'Tất cả' || item.slot === activeSlot;
        const matchLoai =
          filterLoai === 'Tất Cả' || parseLoais(item.loai).includes(filterLoai);
        const matchCap = filterCap === 'Tất Cả' || (item as any).cap === filterCap;
        const matchSeason =
          filterSeason === 'Tất Cả' || (item as any).mua_giai === filterSeason;
        const matchSearch =
          !q ||
          item.ten.toLowerCase().includes(q) ||
          (item.ten_zh ?? '').toLowerCase().includes(q) ||
          (item.chi_tiet ?? '').toLowerCase().includes(q) ||
          (item.mo_ta ?? '').toLowerCase().includes(q) ||
          ((item as any).mua_giai ?? '').toLowerCase().includes(q);
        return matchSlot && matchLoai && matchCap && matchSeason && matchSearch;
      })
      .sort((a, b) => {
        const ca = parseInt((a as any).cap ?? '0', 10) || 0;
        const cb = parseInt((b as any).cap ?? '0', 10) || 0;
        return cb - ca;
      });
  }, [items, activeSlot, filterLoai, filterCap, filterSeason, searchTerm]);

  const hasFilters =
    searchTerm.trim().length > 0 ||
    filterLoai !== 'Tất Cả' ||
    filterCap !== 'Tất Cả' ||
    filterSeason !== 'Tất Cả' ||
    activeSlot !== 'Tất cả';

  if (checking) {
    return (
      <div
        className="flex items-center justify-center h-screen"
        style={{ backgroundColor: 'var(--bg-page)' }}
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-6 h-6 rounded-full border-2"
          style={{ borderColor: 'var(--border)', borderTopColor: '#dc2626' }}
        />
      </div>
    );
  }

  if (!session) {
    return (
      <LoginForm
        onLogin={() =>
          supabase.auth.getSession().then(({ data }) => setSession(data.session))
        }
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[1680px] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 xl:px-8 py-5 pb-16"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl xl:text-2xl font-black tracking-tight" style={{ color: 'var(--text-1)' }}>
            Quản lý Trang Bị
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
            {session.user.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setEditItem(null);
              setIsDuplicateMode(false);
              setModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/20"
          >
            <Plus size={16} /> Thêm mới
          </motion.button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer transition-colors"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text-2)',
              backgroundColor: 'var(--bg-card)',
            }}
          >
            <LogOut size={15} /> Đăng xuất
          </button>
        </div>
      </div>

      {/* KPI summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Tổng trang bị', value: statsSummary.total, color: 'var(--text-1)', Icon: Layers },
          { label: 'Trang bị PVP', value: statsSummary.pvp, color: '#dc2626', Icon: Swords },
          { label: 'Trang bị PVE', value: statsSummary.pve, color: '#15803d', Icon: Shield },
          { label: 'Mùa giải', value: statsSummary.seasons, color: '#b45309', Icon: Sparkles },
        ].map(({ label, value, color, Icon }) => (
          <div
            key={label}
            className="rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-3 shadow-sm"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                {label}
              </div>
              <div
                className="text-xl xl:text-2xl font-black mt-0.5"
                style={{ color, fontVariantNumeric: 'tabular-nums' }}
              >
                {value}
              </div>
            </div>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--bg-sunken)', color }}
            >
              <Icon size={18} />
            </div>
          </div>
        ))}
      </div>

      {/* Unified Toolbar */}
      <div
        className="mb-5 rounded-2xl border p-3.5 sm:p-4 shadow-sm space-y-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        {/* Row 1: Search · Loại · Cấp · Mùa giải · Counter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] sm:max-w-[300px]">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-3)' }}
            />
            <input
              type="text"
              placeholder="Tìm tên, chỉ số, mùa giải..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2 rounded-xl text-sm outline-none border transition-all"
              style={{
                backgroundColor: 'var(--bg-sunken)',
                borderColor: 'var(--border)',
                color: 'var(--text-1)',
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md cursor-pointer"
                style={{ color: 'var(--text-3)' }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div
            className="inline-flex flex-wrap items-center p-1 rounded-xl border"
            style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
          >
            {(['Tất Cả', ...LOAI_LIST] as const).map(opt => {
              const isActive = filterLoai === opt;
              const acc = opt === 'Tất Cả' ? null : loaiAccent(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFilterLoai(opt)}
                  className="relative px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                  style={{
                    color: isActive ? (acc ? acc.color : 'var(--text-1)') : 'var(--text-3)',
                  }}
                >
                  {isActive && (
                    <motion.span
                      layoutId="admin-tb-loai"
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

          {caps.length > 0 && (
            <FilterDropdown
              label="Tất cả cấp"
              value={filterCap}
              options={['Tất Cả', ...caps]}
              onChange={setFilterCap}
              formatLabel={v => `Cấp ${v}`}
            />
          )}

          {seasons.length > 0 && (
            <FilterDropdown
              label="Tất cả mùa giải"
              value={filterSeason}
              options={['Tất Cả', ...seasons]}
              onChange={setFilterSeason}
            />
          )}

          <AnimatePresence>
            {hasFilters && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => {
                  setSearchTerm('');
                  setFilterLoai('Tất Cả');
                  setFilterCap('Tất Cả');
                  setFilterSeason('Tất Cả');
                  setActiveSlot('Tất cả');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer border"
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
            <strong style={{ color: 'var(--text-1)' }}>{filteredItems.length}</strong> / {items.length} trang bị
          </span>
        </div>

        <div className="h-px w-full" style={{ backgroundColor: 'var(--border)' }} />

        {/* Row 2: Slot chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SLOTS.map(slot => {
            const isActive = activeSlot === slot;
            return (
              <motion.button
                key={slot}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveSlot(slot)}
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
      </div>

      {/* Table */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeSlot}-${filterLoai}-${filterCap}-${filterSeason}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
          className="overflow-hidden rounded-2xl border shadow-sm"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                className="w-6 h-6 rounded-full border-2"
                style={{ borderColor: 'var(--border)', borderTopColor: '#dc2626' }}
              />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-20">
              <span className="text-4xl opacity-20">🛡️</span>
              <p className="text-sm font-medium" style={{ color: 'var(--text-3)' }}>
                Không tìm thấy trang bị phù hợp.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto custom-scrollbar">
              <table className="border-collapse text-left w-full">
                <thead>
                  <tr
                    style={{
                      backgroundColor: 'var(--bg-sunken)',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <th className="px-3 py-3.5 text-xs font-black uppercase tracking-wider text-center w-[92px]" style={{ color: 'var(--text-2)' }}>
                      Hình ảnh
                    </th>
                    <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-left min-w-[210px]" style={{ color: 'var(--text-2)' }}>
                      Tên trang bị
                    </th>
                    <th className="px-3 py-3.5 text-xs font-black uppercase tracking-wider text-center w-[90px]" style={{ color: 'var(--text-2)' }}>
                      Cấp
                    </th>
                    <th className="px-3 py-3.5 text-xs font-black uppercase tracking-wider text-center w-[120px]" style={{ color: 'var(--text-2)' }}>
                      Vị trí
                    </th>
                    <th className="px-3 py-3.5 text-xs font-black uppercase tracking-wider text-center w-[120px]" style={{ color: 'var(--text-2)' }}>
                      Loại
                    </th>
                    <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-left min-w-[180px]" style={{ color: 'var(--text-2)' }}>
                      Mùa giải
                    </th>
                    <th className="hidden xl:table-cell px-4 py-3.5 text-xs font-black uppercase tracking-wider text-left min-w-[260px]" style={{ color: 'var(--text-2)' }}>
                      Chỉ số
                    </th>
                    <th className="px-4 py-3.5 text-xs font-black uppercase tracking-wider text-center w-[120px]" style={{ color: 'var(--text-2)' }}>
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => {
                    const acc = loaiAccent(item.loai);
                    const allStats = (item.chi_tiet ?? '')
                      .split('\n')
                      .map(l => l.replace(/^•\s*/, '').trim())
                      .filter(Boolean);

                    return (
                      <tr
                        key={item.id}
                        className="transition-colors"
                        style={{ borderBottom: '1px solid var(--border)' }}
                        onMouseEnter={e => {
                          e.currentTarget.style.backgroundColor = acc.hoverBg;
                          e.currentTarget.style.boxShadow = `inset 3px 0 0 ${acc.border}`;
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <div
                            onClick={() => {
                              setEditItem(item);
                              setIsDuplicateMode(false);
                              setModalOpen(true);
                            }}
                            className="w-16 h-16 mx-auto rounded-xl overflow-hidden border cursor-pointer"
                            style={{
                              borderColor: 'var(--border)',
                              backgroundColor: 'var(--bg-sunken)',
                            }}
                          >
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.ten}
                                className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-2xl opacity-25">
                                🛡️
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            <span
                              className="text-base leading-snug"
                              style={{
                                color: 'var(--text-1)',
                                fontFamily: 'var(--font-skill)',
                                fontWeight: 100,
                              }}
                            >
                              {item.ten}
                            </span>
                            {item.ten_zh && (
                              <span
                                className="text-xs font-chinese"
                                style={{ color: 'var(--text-3)' }}
                              >
                                {item.ten_zh}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3 text-center">
                          {(item as any).cap ? (
                            <span
                              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border"
                              style={{
                                backgroundColor: 'var(--bg-sunken)',
                                borderColor: 'var(--border)',
                                color: 'var(--text-1)',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {(item as any).cap}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-3)' }}>—</span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center">
                          {item.slot ? (
                            <span
                              className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border whitespace-nowrap"
                              style={{
                                backgroundColor: 'var(--bg-sunken)',
                                color: 'var(--text-1)',
                                borderColor: 'var(--border-strong)',
                              }}
                            >
                              {item.slot}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-3)' }}>—</span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center">
                          <LoaiPill loai={item.loai} />
                        </td>

                        <td
                          className="px-4 py-3 text-sm"
                          style={{ color: 'var(--text-2)' }}
                        >
                          {(item as any).mua_giai || '—'}
                        </td>

                        <td className="hidden xl:table-cell px-4 py-3">
                          {allStats.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {allStats.map((st, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-md text-[11.5px] font-medium border whitespace-nowrap"
                                  style={{
                                    backgroundColor: 'var(--bg-sunken)',
                                    borderColor: 'var(--border)',
                                    color: 'var(--text-2)',
                                  }}
                                >
                                  {st}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs" style={{ color: 'var(--text-3)' }}>
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditItem(item);
                                setIsDuplicateMode(true);
                                setModalOpen(true);
                              }}
                              title="Nhân bản trang bị"
                              className="p-2 rounded-lg cursor-pointer transition-colors"
                              style={{ color: 'var(--text-2)' }}
                              onMouseEnter={e => {
                                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                              }}
                              onMouseLeave={e => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              <Copy size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditItem(item);
                                setIsDuplicateMode(false);
                                setModalOpen(true);
                              }}
                              title="Chỉnh sửa"
                              className="p-2 rounded-lg cursor-pointer transition-colors"
                              style={{ color: '#1d4ed8' }}
                              onMouseEnter={e => {
                                e.currentTarget.style.backgroundColor = 'rgba(29,78,216,0.1)';
                              }}
                              onMouseLeave={e => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteItem(item)}
                              title="Xóa"
                              className="p-2 rounded-lg cursor-pointer transition-colors"
                              style={{ color: '#dc2626' }}
                              onMouseEnter={e => {
                                e.currentTarget.style.backgroundColor = 'rgba(220,38,38,0.1)';
                              }}
                              onMouseLeave={e => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Add / Edit / Duplicate modal */}
      <AnimatePresence>
        {modalOpen && (
          <ItemModal
            item={editItem}
            isDuplicate={isDuplicateMode}
            onClose={() => {
              setModalOpen(false);
              setEditItem(null);
              setIsDuplicateMode(false);
            }}
            onSaved={fetchItems}
            seasons={seasons}
            caps={caps}
          />
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {deleteItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
            onClick={() => setDeleteItem(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="rounded-2xl border p-6 w-full max-w-sm shadow-2xl"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
              onClick={e => e.stopPropagation()}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                style={{ backgroundColor: 'rgba(220,38,38,0.12)', color: '#dc2626' }}
              >
                <Trash2 size={18} />
              </div>
              <h3 className="font-black text-base mb-1.5" style={{ color: 'var(--text-1)' }}>
                Xóa trang bị?
              </h3>
              <p className="text-sm mb-5 leading-relaxed" style={{ color: 'var(--text-3)' }}>
                Bạn sắp xóa{' '}
                <strong style={{ color: 'var(--text-1)' }}>{deleteItem.ten}</strong>. Hành động
                này không thể hoàn tác.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteItem(null)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-2)',
                    backgroundColor: 'var(--bg-sunken)',
                  }}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(deleteItem.id)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold cursor-pointer bg-red-600 hover:bg-red-700 text-white"
                >
                  Xóa
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
