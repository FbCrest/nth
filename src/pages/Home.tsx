import AnnouncementPanel from '../components/AnnouncementPanel';
import MusicPlayer from '../components/MusicPlayer';

export default function Home() {
  return (
    <div className="w-full h-full relative">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="w-full h-full object-cover block"
      >
        <source src="https://h.v.netease.com/2026/1123/723460358359de7eecf15d99f6d111f4.mp4" />
      </video>

      {/* Hai component fixed độc lập, giống dự án Web */}
      <AnnouncementPanel />
      <MusicPlayer />
    </div>
  );
}
