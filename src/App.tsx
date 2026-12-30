/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FontPreloader from './components/FontPreloader';
import BackToTop from './components/BackToTop';
import Home from './pages/Home';
import DataGrid from './components/DataGrid';
import ClassChangeCommand from './components/cau-lenh-doi-phai';
import CauLenhDoiGioi from './components/cau-lenh-doi-gioi';
import ChuThien from './pages/ChuThien';
import CoNghichThuyHan from './pages/CoNghichThuyHan';
import VuKhiThuaAnh from './pages/VuKhiThuaAnh';
import ThienPhu from './pages/ThienPhu';
import TrangBiPage from './pages/TrangBi';
import QuyDoiChiSo from './pages/QuyDoiChiSo';
import AdminTrangBi from './pages/AdminTrangBi';
import AdminCoNghich from './pages/AdminCoNghich';
import ComboTayPage from './pages/ComboTayPage';
import { allPhai } from './pages/ComboTayPage';
import AdminCoNghichIcons from './pages/AdminCoNghichIcons';
import { GameItem } from './types';
import { noiCongData } from './data/noi-cong';
import { tuyetKyData } from './data/tuyet-ky';
import { kyNangCuuLinhData } from './data/ky-nang-cuu-linh';
import { kyNangHuyetHaData } from './data/ky-nang-huyet-ha';
import { kyNangGiangHoData } from './data/ky-nang-giang-ho';
import { kyNangHongAmData } from './data/ky-nang-hong-am';
import { kyNangLongNgamData } from './data/ky-nang-long-ngam';
import { kyNangThanTuongData } from './data/ky-nang-than-tuong';
import { kyNangThuongLanData } from './data/ky-nang-thuong-lan';
import { kyNangToaiMongData } from './data/ky-nang-toai-mong';
import { kyNangHuyenCoData } from './data/ky-nang-huyen-co';
import { kyNangTrieuQuangData } from './data/ky-nang-trieu-quang';

const mockData: Record<string, GameItem[]> = {
  'noi-cong': noiCongData,
  'tuyet-ky': tuyetKyData,
  'ky-nang-cuu-linh': kyNangCuuLinhData,
  'ky-nang-huyet-ha': kyNangHuyetHaData,
  'ky-nang-hong-am': kyNangHongAmData,
  'ky-nang-long-ngam': kyNangLongNgamData,
  'ky-nang-than-tuong': kyNangThanTuongData,
  'ky-nang-thuong-lan': kyNangThuongLanData,
  'ky-nang-toai-mong': kyNangToaiMongData,
  'ky-nang-huyen-co': kyNangHuyenCoData,
  'ky-nang-trieu-quang': kyNangTrieuQuangData,
  'ky-nang-bach-gia': kyNangGiangHoData,
};

const categoryTitles: Record<string, string> = {
  'noi-cong': 'Nội công',
  'tuyet-ky': 'Tuyệt kỹ',
  'ky-nang-cuu-linh': 'Kỹ năng Cửu Linh',
  'ky-nang-huyet-ha': 'Kỹ năng Huyết Hà',
  'ky-nang-hong-am': 'Kỹ năng Hồng Âm',
  'ky-nang-long-ngam': 'Kỹ năng Long Ngâm',
  'ky-nang-than-tuong': 'Kỹ năng Thần Tương',
  'ky-nang-thuong-lan': 'Kỹ năng Thương Lan',
  'ky-nang-toai-mong': 'Kỹ năng Toái Mộng',
  'ky-nang-huyen-co': 'Kỹ năng Huyền Cơ',
  'ky-nang-trieu-quang': 'Kỹ năng Triều Quang',
  'ky-nang-bach-gia': 'Kỹ Năng Giang Hồ',
};

function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const mainScrollRef = useRef<HTMLElement>(null);
  const currentPage = location.pathname === '/' ? 'home' : location.pathname.slice(1);
  const isHome = currentPage === 'home';

  const handleNavigate = (page: string) => {
    navigate(page === 'home' ? '/' : `/${page}`);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ backgroundColor: '#333333' }}>
      <Navbar onNavigate={handleNavigate} currentPage={currentPage} />
      {isHome ? (
        <>
          <main className="flex-1 overflow-hidden" style={{ backgroundColor: 'transparent' }}>
            <Home />
          </main>
          <Footer />
        </>
      ) : (
        <main ref={mainScrollRef} className="flex-1 overflow-y-auto" style={{ backgroundColor: 'var(--bg-page)', height: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
            <div style={{ flex: 1 }}>
              <Routes>
                <Route path="/cau-lenh-doi-phai" element={<ClassChangeCommand />} />
                <Route path="/cau-lenh-doi-gioi" element={<CauLenhDoiGioi />} />
                <Route path="/chu-thien" element={<ChuThien />} />
                <Route path="/co-nghich-thuy-han" element={<CoNghichThuyHan />} />
                <Route path="/vu-khi-thua-anh" element={<VuKhiThuaAnh />} />
                <Route path="/thien-phu" element={<ThienPhu />} />
                <Route path="/trang-bi" element={<TrangBiPage />} />
                <Route path="/quy-doi-chi-so" element={<QuyDoiChiSo />} />
                <Route path="/admin" element={<AdminTrangBi />} />
                <Route path="/admin-co-nghich" element={<AdminCoNghich />} />
                {allPhai.map(p => (
                  <Route key={p.id} path={`/${p.id}`} element={<ComboTayPage phaiId={p.id} />} />
                ))}
                {Object.keys(mockData).map(key => (
                  <Route
                    key={key}
                    path={`/${key}`}
                    element={
                      <DataGrid
                        key={key}
                        title={categoryTitles[key] || 'Kỹ năng'}
                        items={mockData[key] as GameItem[]}
                        isNoiCong={key === 'noi-cong'}
                        isTuyetKy={key === 'tuyet-ky'}
                      />
                    }
                  />
                ))}
              </Routes>
            </div>
            <Footer />
          </div>
          <BackToTop scrollContainerRef={mainScrollRef} resetKey={location.pathname} />
        </main>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <FontPreloader />
      <Routes>
        <Route path="/*" element={<AppLayout />} />
      </Routes>
    </BrowserRouter>
  );
}
