import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, X, Loader2, Swords } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface ComboVideo {
  id: string;
  title: string;
  description?: string;
}

export interface PhaiConfig {
  id: string;        // route id, e.g. 'combo-huyet-ha'
  label: string;
  icon: string;
  color: string;
  videos: ComboVideo[];
}

// ── Danh sách toàn bộ phái + video ──────────────────────────────────────────
export const allPhai: PhaiConfig[] = [
  {
    id: 'combo-cuu-linh',
    label: 'Cửu Linh',
    icon: '/images/icon-phai/cuu-linh.png',
    color: '#8663aa',
    videos: [],
  },
  {
    id: 'combo-hong-am',
    label: 'Hồng Âm',
    icon: '/images/icon-phai/hong-am.png',
    color: '#f4c70a',
    videos: [],
  },
  {
    id: 'combo-huyet-ha',
    label: 'Huyết Hà',
    icon: '/images/icon-phai/huyet-ha.png',
    color: '#ea6b66',
    videos: [
      { id: 'igZep4Qf2RA', title: 'Hướng Dẫn Combo Tay Huyết Hà' },
    ],
  },
  {
    id: 'combo-huyen-co',
    label: 'Huyền Cơ',
    icon: '/images/icon-phai/huyen-co.png',
    color: '#ece69d',
    videos: [],
  },
  {
    id: 'combo-long-ngam',
    label: 'Long Ngâm',
    icon: '/images/icon-phai/long-ngam.png',
    color: '#52bc9d',
    videos: [],
  },
  {
    id: 'combo-than-tuong',
    label: 'Thần Tương',
    icon: '/images/icon-phai/than-tuong.png',
    color: '#446fb5',
    videos: [],
  },
  {
    id: 'combo-thiet-y',
    label: 'Thiết Y',
    icon: '/images/icon-phai/thiet-y.png',
    color: '#fdd47d',
    videos: [],
  },
  {
    id: 'combo-thuong-lan',
    label: 'Thương Lan',
    icon: '/images/icon-phai/thuong-lang.png',
    color: '#756fb0',
    videos: [
      { id: '9RGJzru1HMc', title: 'Hướng Dẫn Combo Tay Thương Lan' },
    ],
  },
  {
    id: 'combo-toai-mong',
    label: 'Toái Mộng',
    icon: '/images/icon-phai/toai-mong.png',
    color: '#94cbd2',
    videos: [],
  },
  {
    id: 'combo-to-van',
    label: 'Tố Vấn',
    icon: '/images/icon-phai/to-van.png',
    color: '#e5acaa',
    videos: [],
  },
  {
    id: 'combo-trieu-quang',
    label: 'Triều Quang',
    icon: '/images/icon-phai/trieu-quang.png',
    color: '#88b1de',
    videos: [],
  },
];

const getThumb = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

export default function ComboTayPage({ phaiId }: { phaiId: string }) {
  const navigate = useNavigate();
  const phai = allPhai.find(p => p.id === phaiId) ?? allPhai[0];
  const color = phai.color;

  const [selected, setSelected] = useState<ComboVideo | null>(null);
  const [iframeLoading, setIframeLoading] = useState(true);

  // Reset video khi đổi phái
  useEffect(() => { setSelected(null); }, [phaiId]);

  useEffect(() => {
    if (selected) {
      document.body.classList.add('video-modal-open');
    } else {
      document.body.classList.remove('video-modal-open');
      document.body.style.pointerEvents = 'none';
      requestAnimationFrame(() => { document.body.style.pointerEvents = ''; });
    }
    return () => {
      document.body.classList.remove('video-modal-open');
      document.body.style.pointerEvents = '';
    };
  }, [selected]);

  return (
    <motion.div
      key={phaiId}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="px-4 py-6 sm:px-6 sm:py-8 w-full max-w-[1400px] mx-auto"
    >
      {/* ── Thanh chọn phái ── */}
      <div className="mb-6">
        <p className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: 'var(--text-3)' }}>
          Chọn môn phái
        </p>
        <div className="flex flex-wrap gap-2">
          {allPhai.map(p => {
            const isActive = p.id === phaiId;
            return (
              <button
                key={p.id}
                onClick={() => navigate(`/${p.id}`)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer"
                style={{
                  backgroundColor: isActive ? `${p.color}22` : 'var(--bg-card)',
                  borderColor: isActive ? `${p.color}66` : 'var(--border)',
                  color: isActive ? p.color : 'var(--text-2)',
                  boxShadow: isActive ? `0 0 12px ${p.color}30` : 'none',
                  transition: 'transform 0.15s, box-shadow 0.15s, border-color 0.15s, background-color 0.15s, color 0.15s',
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    const el = e.currentTarget;
                    el.style.borderColor = `${p.color}44`;
                    el.style.color = p.color;
                  }
                  e.currentTarget.style.transform = 'scale(1.04)';
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    const el = e.currentTarget;
                    el.style.borderColor = 'var(--border)';
                    el.style.color = 'var(--text-2)';
                  }
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                <img
                  src={p.icon}
                  alt={p.label}
                  style={{
                    width: 20, height: 20, objectFit: 'contain',
                    filter: isActive ? `drop-shadow(0 0 4px ${p.color}99)` : 'brightness(0.75)',
                  }}
                />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Header phái hiện tại ── */}
      <div className="flex items-center gap-3 mb-6 pb-5 border-b" style={{ borderColor: 'var(--border)' }}>
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}20`, border: `1px solid ${color}40` }}
        >
          <img src={phai.icon} alt={phai.label} style={{ width: 28, height: 28, objectFit: 'contain' }} />
        </div>
        <div>
          <h1 className="text-xl font-black" style={{ color }}>{phai.label}</h1>
          <p className="text-xs" style={{ color: 'var(--text-3)' }}>Hướng dẫn combo tay</p>
        </div>
        <div
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
          style={{ backgroundColor: `${color}15`, color, border: `1px solid ${color}30` }}
        >
          <Swords size={13} />
          {phai.videos.length} video
        </div>
      </div>

      {/* ── Video grid ── */}
      <AnimatePresence mode="wait">
        {phai.videos.length > 0 ? (
          <motion.div
            key={phaiId + '-videos'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {phai.videos.map((video, index) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.06, duration: 0.22 }}
                className="group rounded-2xl overflow-hidden border cursor-pointer transition-all duration-200"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${color}55`; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; }}
                onClick={() => { setIframeLoading(true); setSelected(video); }}
              >
                <div className="relative aspect-video overflow-hidden" style={{ backgroundColor: 'var(--bg-sunken)' }}>
                  <img
                    src={getThumb(video.id)}
                    alt={video.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <div
                      className="w-14 h-14 rounded-full flex items-center justify-center shadow-xl scale-75 group-hover:scale-100 transition-transform duration-300"
                      style={{ backgroundColor: color }}
                    >
                      <Play size={24} className="fill-white text-white ml-1" />
                    </div>
                  </div>
                </div>
                <div className="px-4 py-3">
                  <h3
                    className="font-bold text-sm leading-snug text-center line-clamp-2"
                    style={{ color: 'var(--text-1)' }}
                  >
                    {video.title}
                  </h3>
                  {video.description && (
                    <p className="text-xs text-center mt-1 line-clamp-2" style={{ color: 'var(--text-3)' }}>
                      {video.description}
                    </p>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key={phaiId + '-empty'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-24 text-center"
          >
            <div className="text-5xl mb-4" style={{ opacity: 0.15 }}>🎬</div>
            <p className="font-semibold text-sm" style={{ color: 'var(--text-3)' }}>
              Chưa có video cho môn phái này.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Video Modal ── */}
      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="relative w-full max-w-5xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl"
            >
              <button
                onClick={() => setSelected(null)}
                className="absolute top-3 right-3 z-20 p-2 rounded-xl bg-black/50 hover:bg-black/70 text-white transition-all backdrop-blur-sm border border-white/10"
              >
                <X size={20} className="transition-transform hover:rotate-90 duration-200" />
              </button>
              <AnimatePresence>
                {iframeLoading && (
                  <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-gray-950"
                  >
                    <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color }} />
                    <p className="text-gray-500 font-bold text-xs uppercase tracking-widest">Đang tải video...</p>
                  </motion.div>
                )}
              </AnimatePresence>
              <iframe
                src={`https://www.youtube.com/embed/${selected.id}?autoplay=1&rel=0&modestbranding=1`}
                title={selected.title}
                className="w-full h-full relative z-0"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                onLoad={() => setIframeLoading(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
