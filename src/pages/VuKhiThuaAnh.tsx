import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, GitCompareArrows, LayoutGrid, List, Search, X } from 'lucide-react';
import { GameItem } from '../types';

const WEAPON_TABS = [
  { key: 'cung',     label: 'Thừa Ảnh Cung',     color: '#b45309', colorLight: 'rgba(180,83,9,0.10)',  colorBorder: 'rgba(180,83,9,0.40)'  },
  { key: 'song-dao', label: 'Thừa Ảnh Song Đao',  color: '#dc2626', colorLight: 'rgba(220,38,38,0.10)', colorBorder: 'rgba(220,38,38,0.40)' },
  { key: 'kiem',     label: 'Thừa Ảnh Kiếm',      color: '#1d4ed8', colorLight: 'rgba(29,78,216,0.10)', colorBorder: 'rgba(29,78,216,0.40)' },
  { key: 'o',        label: 'Thừa Ảnh Ô',          color: '#7c3aed', colorLight: 'rgba(124,58,237,0.10)', colorBorder: 'rgba(124,58,237,0.40)' },
] as const;
type WeaponKey = typeof WEAPON_TABS[number]['key'];

// ── Data kỹ năng vũ khí ──
const vuKhiData: GameItem[] = [
  {
    name: 'Thừa Ảnh Cung',
    nameZh: '共鸣·弓',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Cung'],
    tags: ['Thừa Ảnh Cung'],
    details: `Sau khi trang bị, kích hoạt kỹ năng độc quyền {Truy Kích Thừa Ảnh Cung}. Kích hoạt 3 năng lực phó bản của trạng thái Cung
• {Đặc tính kỹ năng}:  Sát thương phạm vi, Tốc độ di chuyển cao.
• {Đặc tính bổ sung trong PvP}:  Phá Khiên
• Kỹ năng Đỡ Đòn có 2 nhánh để lựa chọn. Mỗi lần Đỡ Đòn thành công hoặc Né Hoàn Hảo sẽ bắn thêm một mũi tên tấn công mục tiêu.
• {Kích hoạt Cộng Hưởng · Cung}: Triệu hồi Thừa Ảnh Cung hỗ trợ tấn công.
• Sau khi mở khóa và trang bị Thừa Ảnh Cung, ngoại trang hình thái Cung và khinh công Thừa Ảnh được trang bị trong giao diện Ngoại Quan sẽ đồng thời có hiệu lực.`,
    detail: `Trang bị Thừa Ảnh Cung để kích hoạt năng lực độc quyền.`,
    imageUrl: '/images/vu-khi-thua-anh/thua-anh-cung.png',
  },
  {
    name: 'Truy Kích Thừa Ảnh · Cung',
    nameZh: '承影追击·弓',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Cung'],
    tags: ['Thừa Ảnh Cung', 'Dùng chung'],
    details: `Nhanh chóng bắn vào mục tiêu hiện tại, gây hiệu ứng {Phá Khiên}, sau đó xoay người phóng ra vô số mũi tên gây sát thương phạm vi, đồng thời nhận trạng thái {Đỡ Đòn}. Khi sát thương phạm vi đánh trúng cùng 1 mục tiêu nhiều lần, sát thương sẽ giảm mạnh. Sau khi thi triển bất kỳ võ học Thừa Ảnh nào và kỹ năng đó bước vào hồi chiêu, hoặc sau khi Né Hoàn Hảo trong phó bản, kỹ năng Truy Kích Thừa Ảnh · Cung sẽ được kích hoạt tại ô Kỹ năng Giang Hồ.
• {Quần chiến}: Sát thương gây lên người chơi tăng lên {830%}. Hiệu quả Phá Khiên tăng lên {12%}, nhận {4%} Khắc chế Công trình trong {5 giây}. Trong phó bản, tăng sát thương gây lên Boss.`,
    detail: `• Sát thương phạm vi của Thừa Ảnh Cung: {6331} sát thương Nội Công.
• Sát thương mũi tên tốc độ cao của Thừa Ảnh Cung: {7556} sát thương Nội Công.
• Sát thương lên quái vật tăng: {252%}
• Đỡ Đòn: {1 giây}
• Phá Khiên: {5%}`,
    imageUrl: '/images/vu-khi-thua-anh/truy-kich-thua-anh-cung.png',
  },
  {
    name: 'Cộng Hưởng · Cung',
    nameZh: '共鸣·弓',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Cung'],
    tags: ['Thừa Ảnh Cung', 'Dùng chung'],
    details: `Khi thi triển kỹ năng, Cung Thừa Ảnh sẽ phối hợp tấn công, gây sát thương lên mục tiêu. Hiệu ứng này tối đa chỉ kích hoạt {1 lần} mỗi {12 giây}.`,
    detail: `• Sát thương Cung Thừa Ảnh: Gây {3.970} sát thương Nội Công.
• Sát thương lên quái: Tăng {185%}.
• Hồi chiêu: {12 giây}`,
    imageUrl: '/images/vu-khi-thua-anh/cong-huong-cung.png',
  },
  {
    name: 'Đỡ Đòn · Cung',
    nameZh: '格挡·弓',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Cung'],
    tags: ['Thừa Ảnh Cung', 'Phó bản'],
    details: `Sau khi trang bị Cung Thừa Ảnh, khi đối đầu với Boss, có thể giương cung tụ lực về phía trước. Trong thời gian tụ lực, liên tục đỡ đòn các đòn tấn công của kẻ địch. Khi kết thúc tụ lực, sẽ bắn mũi tên về phía mục tiêu.
• {Đỡ thành công đòn đánh thường}: Bỏ qua giai đoạn tụ lực, lập tức bắn tên phản kích và nhận trạng thái {Tàng Phong}, tăng sức tấn công.
• {Đỡ thành công đòn đánh mạnh}: Bỏ qua giai đoạn tụ lực và kích hoạt Phản Kích Đỡ Đòn, bắn thêm nhiều mũi tên, gây lượng lớn sát thương.
• {Trấn Ảnh}: Trong thời gian phản kích, nhận giảm sát thương và Bá Thể.`,
    detail: `• Tổng sát thương khi phản kích đỡ đòn đòn đánh mạnh: {106.619} sát thương Nội Công.
• Sát thương mũi tên sau khi kết thúc tụ lực: {1.382} sát thương Nội Công.
• Giảm sát thương: {40%}.
• Tăng công kích mỗi tầng Tàng Phong: {1%}.
• Thời gian duy trì Tàng Phong: {30 giây}.
• Số tầng Tàng Phong tối đa: {3 tầng}.
• Khi sử dụng Liên Chiêu Tự Động, nếu hệ thống tự động đỡ đòn thì Tàng Phong chỉ có thể cộng dồn tối đa {1 tầng}.
• Hồi chiêu: {0 giây}.`,
    imageUrl: '/images/vu-khi-thua-anh/do-don-cung.png',
  },
  {
    name: 'Đỡ Đòn · Chấn Vũ Thức',
    nameZh: '格挡·震羽式',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Cung'],
    tags: ['Thừa Ảnh Cung', 'Phó bản', 'Đỡ đòn'],
    details: `Tự động đỡ đòn, dễ dàng ứng phó. Sau khi trang bị Cung Thừa Ảnh, khi đối đầu mục tiêu Boss có thể triệu hồi Linh Điểu. Trong thời gian Linh Điểu hộ thể sẽ tự động đỡ đòn các đòn tấn công của kẻ địch. Nếu đỡ đòn thành công sẽ hoàn trả toàn bộ thời gian hồi chiêu. Khi đỡ thành công chiêu thức sẽ bắn tên phản kích tấn công kẻ địch, nhận trạng thái {Tàng Phong}, tăng Công Kích. Khi đỡ thành công chiêu thức cường lực sẽ kích hoạt phản kích đỡ đòn, bắn thêm nhiều mũi tên gây lượng lớn sát thương.
• {Ảnh Thích}: Có thể sử dụng khi đang thi triển kỹ năng khác.
• {Trấn Ảnh}: Trong thời gian phản kích nhận hiệu ứng giảm sát thương và Bá Thể.`,
    detail: `• Tổng sát thương khi đỡ chiêu thường: Gây {1.377} sát thương Nội Công.
• Tổng sát thương khi đỡ chiêu cường lực: Gây {95.601} sát thương Nội Công.
• Thời gian Linh Điểu hộ thể: {6 giây}.
• Giảm sát thương khi phản kích: {40%}.
• Tăng Công Kích mỗi tầng Tàng Phong: {1%}.
• Thời gian duy trì Tàng Phong: {30 giây}.
• Số tầng Tàng Phong tối đa: {2}.
• Khi dùng chế độ một phím tự động đỡ đòn, Tàng Phong chỉ cộng dồn tối đa {1 tầng}.
• Hồi chiêu: {5.5 giây}.`,
    imageUrl: '/images/vu-khi-thua-anh/do-don-chau-vu-thuc.png',
  },
  {
    name: 'Né Hoàn Hảo · Cung',
    nameZh: '精准闪避·弓',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Cung'],
    tags: ['Thừa Ảnh Cung', 'Phó bản', 'Né tránh'],
    details: `Sau khi trang bị Thừa Ảnh Cung, trong phó bản, nếu thi triển {Yến Hồi Phong} ngay vào khoảnh khắc sắp trúng đòn sẽ kích hoạt {Né Tránh Chuẩn Xác}, bắn một mũi tên về phía mục tiêu, đồng thời nhận hiệu ứng {vô địch} trong thời gian ngắn và {tăng tấn công}.`,
    detail: `• Sát thương: Gây {4145} sát thương nội công.
• Tăng tấn công: {2%}.
• Số tầng tăng tấn công tối đa: 1.
• Thời gian vô địch: {0,8 giây}.`,
    imageUrl: '/images/vu-khi-thua-anh/ne-hoan-hao-cung.png',
  },
  {
    name: 'Truy Kích Liên Kích · Cung',
    nameZh: '精准闪避·弓',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Cung'],
    tags: ['Thừa Ảnh Cung', 'Phó bản'],
    details: `Trong trận chiến với Boss, khi đỡ đòn thành công hoặc xử lý thành công cơ chế đặc biệt, sẽ tích lũy điểm Liên Kích. Khi điểm Liên Kích đạt tối đa, Boss sẽ rơi vào trạng thái suy yếu. Lúc này, có thể cùng đồng đội phát động Truy Kích Liên Kích, gây lượng lớn sát thương. Mỗi người chơi tham gia Truy Kích Liên Kích sẽ tăng {10%} tổng sát thương của đòn liên kích, tối đa {80%}.`,
    detail: `• Sát thương cơ bản: Bằng {3,5%} máu tối đa của Boss.
• Sát thương cộng thêm: Bằng {30%} tổng sát thương mà Boss phải chịu trong trạng thái suy yếu.
• Mức tăng tổng sát thương mỗi người tham gia: {10%}.
• Số người tối đa được tính tăng sát thương: {8}.`,
    imageUrl: '/images/vu-khi-thua-anh/truy-kich-lien-kich-cung.png',
  },
  // ── Thừa Ảnh Song Đao ──
{
  name: 'Thừa Ảnh Song Đao',
  nameZh: '承影双刀',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Song Đao'],
  tags: ['Thừa Ảnh Song Đao'],
  details: `Sau khi trang bị, mở khóa kỹ năng độc quyền: {Thừa Ảnh Truy Kích · Song Đao}.
• Đặc tính kỹ năng: {Đơn Thể}, {Làm Mới Truy Kích}.
• Đặc tính bổ sung trong Đấu Trường: {Dịch Chuyển}, {Không Thể Đỡ Đòn}.
• Kích hoạt {3} năng lực Phó Bản của hình thái {Song Đao}: Khi thi triển kỹ năng có thể {Đỡ Đòn}, tuy nhiên thời gian Đỡ Đòn khá ngắn. Liên tục {Né Chính Xác} sẽ nhận thêm hiệu ứng tăng sát thương.
• Kích hoạt {Cộng Hưởng · Song Đao}: Triệu hồi {Thừa Ảnh Song Đao} hỗ trợ tấn công.
• Sau khi mở khóa và trang bị {Thừa Ảnh Song Đao}, ngoại trang hình thái Song Đao và khinh công Thừa Ảnh được trang bị trong giao diện ngoại trang sẽ đồng thời có hiệu lực.`,
  detail: `• Sau khi trang bị Thừa Ảnh Song Đao sẽ kích hoạt năng lực độc quyền.`,
  upgrade: ``,
  imageUrl: '/images/vu-khi-thua-anh/thua-anh-song-dao.png',
},
{
  name: 'Truy Kích Thừa Ảnh · Song Đao',
  nameZh: '承影追击·双刀',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Song Đao'],
  tags: ['Thừa Ảnh Song Đao', 'Dùng chung'],
  details: `Lao nhanh về phía trước, nhận trạng thái {Bá Thể} và {Giảm Sát Thương} trong thời gian ngắn, gây sát thương {Không Thể Đỡ Đòn} lên kẻ địch trên đường lướt. Trong thời gian này, nếu chặn được hiệu ứng khống chế hoặc đánh bại kẻ địch, kỹ năng sẽ được làm mới (có thể dùng cần điều khiển để lập tức thi triển). Sau khi thi triển bất kỳ võ học Thừa Ảnh nào và kỹ năng đó bước vào hồi chiêu, hoặc sau khi Né Hoàn Hảo trong phó bản, kỹ năng Truy Kích Thừa Ảnh · Song Đao sẽ được kích hoạt tại ô Kỹ năng Giang Hồ.
• {Quần chiến}: Hiệu quả Giảm Sát Thương tăng lên {60%}, tổng hệ số sát thương gây lên người chơi tăng lên {900%}.
• Trong phó bản, tăng sát thương gây lên Boss, nhưng sẽ không phát động hiệu ứng lướt, đồng thời chỉ được làm mới kỹ năng khi đánh bại kẻ địch.`,
  detail: `• Sát thương của Thừa Ảnh Song Đao: {14897} sát thương Ngoại Công.
• Sát thương lên quái vật tăng: {248%}
• Thời gian Bá Thể: {0.6 giây}
• Giảm Sát Thương: {30%}, duy trì {0.6 giây}`,
  imageUrl: '/images/vu-khi-thua-anh/truy-kich-thua-anh-song-dao.png',
},
{
  name: 'Cộng Hưởng · Song Đao',
  nameZh: '共鸣·双刀',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Song Đao'],
  tags: ['Thừa Ảnh Song Đao', 'Dùng chung'],
  details: `Khi thi triển kỹ năng, Thừa Ảnh Song Đao sẽ phối hợp tấn công, gây sát thương lên mục tiêu. Mỗi {12 giây} tối đa kích hoạt {1 lần}.`,
  detail: `• Sát thương của Thừa Ảnh Song Đao: {5643} sát thương Ngoại Công.
• Sát thương lên quái vật tăng: {185%}
• Hồi chiêu: {12 giây}`,
  imageUrl: '/images/vu-khi-thua-anh/cong-huong-song-dao.png',
},
{
  name: 'Đỡ Đòn · Song Đao',
  nameZh: '格挡·双刀',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Song Đao'],
  tags: ['Thừa Ảnh Song Đao', 'Phó bản'],
  details: `Sau khi trang bị Thừa Ảnh Song Đao, khi đối đầu Boss sẽ tạo ra tàn ảnh cầm song đao, trong thời gian ngắn có thể {Đỡ Đòn} đòn tấn công của kẻ địch. Kỹ năng có thể tích trữ tối đa {3} lần. Khi Đỡ Đòn thành công sẽ hoàn trả toàn bộ số lần tích trữ. Khi Đỡ Đòn thành công một chiêu thức, nhận trạng thái {Tàng Phong}, tăng Công. Khi Đỡ Đòn thành công chiêu thức cường lực, kích hoạt {Phản Kích Đỡ Đòn}, gây sát thương lên mục tiêu. Mỗi tầng {Né Hoàn Hảo} sẽ tăng sát thương phản kích.
• {Ảnh Thích}: Có thể sử dụng khi đang thi triển các kỹ năng khác.
• {Trấn Ảnh}: Trong thời gian phản kích, nhận {Giảm Sát Thương} và {Bá Thể}.`,
  detail: `• Sát thương Phản Kích: {118493} sát thương Ngoại Công.
• Mỗi tầng Né Hoàn Hảo tăng sát thương Phản Kích: {25%}
• Giảm Sát Thương: {40%}
• Tàng Phong tăng Công: {1%}
• Thời gian duy trì Tàng Phong: {30 giây}
• Tàng Phong tối đa: {3 tầng}
• Khi dùng Combo 1 nút tự động Đỡ Đòn, Tàng Phong tối đa chỉ cộng dồn {1 tầng}`,
  imageUrl: '/images/vu-khi-thua-anh/do-don-song-dao.png',
},
{
  name: 'Né Hoàn Hảo · Song Đao',
  nameZh: '精准闪避·双刀',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Song Đao'],
  tags: ['Thừa Ảnh Song Đao', 'Phó bản'],
  details: `Sau khi trang bị Thừa Ảnh Song Đao, trong phó bản, khi thi triển {Yến Hồi Phong} ngay trước thời điểm sắp trúng đòn sẽ kích hoạt {Né Hoàn Hảo}, đồng thời nhận {Vô Địch} trong thời gian ngắn và tăng Công. Hiệu ứng này có thể cộng dồn tối đa {2 tầng}.`,
  detail: `• Tăng Công tối đa: {2 tầng}
• Mỗi tầng tăng Công: {2%/3%}
• Thời gian Vô Địch: {0.8 giây}`,
  imageUrl: '/images/vu-khi-thua-anh/ne-hoan-hao-cung.png',
},
{
  name: 'Truy Kích Liên Kích · Song Đao',
  nameZh: '连携追击·双刀',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Song Đao'],
  tags: ['Thừa Ảnh Song Đao', 'Phó bản'],
  details: `Trong trận chiến với Boss, khi Đỡ Đòn thành công hoặc xử lý thành công cơ chế đặc biệt sẽ tích lũy {Điểm Liên Kích}. Khi Điểm Liên Kích đầy, Boss sẽ rơi vào trạng thái {Suy Yếu}. Lúc này có thể cùng đồng đội phát động {Truy Kích Liên Kích}, gây lượng lớn sát thương. Mỗi người chơi tham gia Truy Kích Liên Kích sẽ tăng {10%} tổng sát thương, tối đa tăng {80%}.`,
  detail: `• Sát thương cơ bản: {3.5%} Máu tối đa của Boss.
• Sát thương cộng thêm: {30%} tổng sát thương Boss phải chịu trong trạng thái Suy Yếu.
• Mỗi người chơi tham gia tăng tổng sát thương: {10%}
• Số người tối đa nhận tăng sát thương: {8}`,
  imageUrl: '/images/vu-khi-thua-anh/truy-kich-lien-kich-song-dao.png',
},
  // ── Thừa Ảnh Kiếm ──
{
  name: 'Thừa Ảnh Kiếm',
  nameZh: '承影剑',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Kiếm'],
  tags: ['Thừa Ảnh Kiếm', 'Dùng chung'],
  details: `Sau khi trang bị, kích hoạt kỹ năng độc quyền: {Truy Kích Thừa Ảnh · Kiếm}.
• Đặc tính kỹ năng: {Sát thương đơn mục tiêu}.
• {Quần chiến}: Có thêm đặc tính {Lao Tới} và {Bỏ Qua Giảm Sát Thương}.
• Kích hoạt {3} năng lực phó bản của hình thái Kiếm. Đặc tính: Khi hoàn thành thành công {Phản Kích Đỡ Đòn}, sát thương cơ bản gây ra sẽ cao hơn.
• Kích hoạt {Cộng Hưởng · Kiếm}: Triệu hồi Thừa Ảnh Kiếm hỗ trợ tấn công.
• Sau khi mở khóa và trang bị Thừa Ảnh Kiếm, ngoại hình hình thái Kiếm và khinh công Thừa Ảnh được trang bị trong giao diện Ngoại Trang sẽ đồng bộ có hiệu lực.`,
  detail: `• Sau khi trang bị Thừa Ảnh Kiếm sẽ kích hoạt các năng lực độc quyền.`,
  imageUrl: '/images/vu-khi-thua-anh/thua-anh-kiem.png',
},
{
  name: 'Truy Kích Thừa Ảnh · Kiếm',
  nameZh: '承影追击·剑',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Kiếm'],
  tags: ['Thừa Ảnh Kiếm', 'Dùng chung'],
  details: `Nhận trạng thái {Bá Thể} và {Giảm Sát Thương} trong thời gian ngắn, sau đó dịch chuyển lên không trung phóng Thừa Ảnh Kiếm. Khi đánh trúng mục tiêu sẽ lập tức dịch chuyển đến vị trí của mục tiêu, gây thêm sát thương {Bỏ Qua Giảm Sát Thương}. Sau khi gây sát thương sẽ tiếp tục nhận {Bá Thể} và {Giảm Sát Thương} (sẽ kết thúc sớm nếu thi triển kỹ năng khác).
Sau khi thi triển bất kỳ võ học Thừa Ảnh nào và kỹ năng đó bước vào hồi chiêu, hoặc sau khi Né Hoàn Hảo trong phó bản, kỹ năng Truy Kích Thừa Ảnh · Kiếm sẽ được kích hoạt tại ô Kỹ năng Giang Hồ.
• {Quần chiến}: Hiệu quả Giảm Sát Thương tăng lên {60%}, tổng hệ số sát thương gây lên người chơi tăng lên {800%}. Sau khi kết thúc kỹ năng, nhận {6%} Khắc chế Công trình trong {5 giây}.
• Trong phó bản, kỹ năng sẽ không phát động hiệu ứng dịch chuyển và tăng sát thương gây lên Boss.`,
  detail: `• Sát thương của Thừa Ảnh Kiếm: {15010} sát thương Ngoại Công.
• Sát thương lên quái vật tăng: {245%}
• Bá Thể & Giảm Sát Thương ban đầu: {30%}, duy trì {0.6 giây}
• Sau khi đáp đất và gây sát thương, nhận Bá Thể & Giảm Sát Thương: {30%}, duy trì {1 giây}
• Bá Thể & Giảm Sát Thương sau khi đáp đất sẽ bị hủy khi thi triển kỹ năng khác.
• Bỏ Qua Giảm Sát Thương: {15%}
• Hồi {24 giây} tích lũy {1} lần, tối đa tích trữ {2} lần`,
  imageUrl: '/images/vu-khi-thua-anh/truy-kich-thua-anh-kiem.png',
},
{
  name: 'Cộng Hưởng · Kiếm',
  nameZh: '共鸣·剑',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Kiếm'],
  tags: ['Thừa Ảnh Kiếm', 'Dùng chung'],
  details: `Khi thi triển kỹ năng, Thừa Ảnh Kiếm sẽ phối hợp tấn công, gây sát thương lên mục tiêu.
Mỗi {12 giây} tối đa kích hoạt {1 lần}.`,
  detail: `• Sát thương của Thừa Ảnh Kiếm: {5643} sát thương Ngoại Công.
• Sát thương lên quái vật tăng: {185%}
• Hồi chiêu: {12 giây}`,
  imageUrl: '/images/vu-khi-thua-anh/cong-huong-kiem.png',
},
{
  name: 'Đỡ Đòn · Kiếm',
  nameZh: '格挡·剑',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Kiếm'],
  tags: ['Thừa Ảnh Kiếm', 'Phó bản'],
  details: `Sau khi trang bị Thừa Ảnh Kiếm, khi đối đầu Boss có thể giơ kiếm liên tục {Đỡ Đòn} các đòn tấn công của kẻ địch.
Khi Đỡ Đòn thành công một chiêu thức, nhận trạng thái {Tàng Phong}, tăng Công.
Khi Đỡ Đòn thành công chiêu thức cường lực, kích hoạt {Phản Kích Đỡ Đòn}, gây sát thương diện rộng về phía trước.
• {Trấn Ảnh}: Trong thời gian phản kích, nhận {Giảm Sát Thương} và {Bá Thể}.`,
  detail: `• Sát thương Phản Kích: {163452} sát thương Ngoại Công.
• Giảm Sát Thương: {40%}
• Tàng Phong tăng Công: {1%}
• Thời gian duy trì Tàng Phong: {30 giây}
• Tàng Phong tối đa: {3 tầng}
• Khi dùng Combo 1 nút tự động Đỡ Đòn, Tàng Phong tối đa chỉ cộng dồn {1 tầng}`,
  imageUrl: '/images/vu-khi-thua-anh/do-don-kiem.png',
},
{
  name: 'Né Hoàn Hảo · Kiếm',
  nameZh: '精准闪避·剑',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Kiếm'],
  tags: ['Thừa Ảnh Kiếm', 'Phó bản'],
  details: `Sau khi trang bị Thừa Ảnh Kiếm, trong phó bản, khi thi triển {Yến Hồi Phong} ngay trước thời điểm sắp trúng đòn sẽ kích hoạt {Né Hoàn Hảo}, đồng thời nhận {Vô Địch} trong thời gian ngắn và tăng Công.`,
  detail: `• Tăng Công tối đa: {1 tầng}
• Mỗi tầng tăng Công: {2%}
• Thời gian Vô Địch: {0.8 giây}`,
  imageUrl: '/images/vu-khi-thua-anh/ne-hoan-hao-kiem.png',
},
{
  name: 'Truy Kích Liên Kích · Kiếm',
  nameZh: '连携追击·剑',
  category: '',
  monPhai: '',
  itemType: '',
  stats: ['Thừa Ảnh Kiếm'],
  tags: ['Thừa Ảnh Kiếm', 'Phó bản'],
  details: `Trong trận chiến với Boss, khi Đỡ Đòn thành công hoặc xử lý thành công cơ chế đặc biệt sẽ tích lũy {Điểm Liên Kích}. Khi Điểm Liên Kích đầy, Boss sẽ rơi vào trạng thái {Suy Yếu}. Lúc này có thể cùng đồng đội phát động {Truy Kích Liên Kích}, gây lượng lớn sát thương.
Mỗi người chơi tham gia Truy Kích Liên Kích sẽ tăng {10%} tổng sát thương, tối đa tăng {80%}.`,
  detail: `• Sát thương cơ bản: {3.5%} Máu tối đa của Boss.
• Sát thương cộng thêm: {30%} tổng sát thương Boss phải chịu trong trạng thái Suy Yếu.
• Mỗi người chơi tham gia tăng tổng sát thương: {10%}
• Số người tối đa nhận tăng sát thương: {8}`,
  imageUrl: '/images/vu-khi-thua-anh/truy-kich-lien-kich-kiem.png',
},
  // ── Thừa Ảnh Ô ──
  {
    name: 'Thừa Ảnh Ô',
    nameZh: '承影伞',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Ô'],
    tags: ['Thừa Ảnh Ô'],
    details: `Sau khi trang bị, kích hoạt kỹ năng độc quyền: {Thừa Ảnh Truy Kích}.
• Đặc tính kỹ năng ô: {Cường hóa sát thương}, {Khiên}.
• Kích hoạt 3 năng lực phó bản của dạng ô.
• Đặc tính: Có thể sử dụng khi thi triển các kỹ năng khác, tự động đỡ đòn trong thời gian ô xoay quanh.
• Kích hoạt {Cộng Minh · Ô}: Triệu hồi Thừa Ảnh Ô hỗ trợ tấn công.`,
    detail: `Sau khi trang bị Thừa Ảnh Ô, kích hoạt năng lực độc quyền.`,
    imageUrl: '/images/vu-khi-thua-anh/thừa ảnh ô.png',
  },
  {
    name: 'Thừa Ảnh Truy Kích · Ô',
    nameZh: '承影追击·伞',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Ô'],
    tags: ['Thông dụng', 'Thừa Ảnh Ô'],
    details: `Ném Thừa Ảnh Ô về phía trước rồi thu hồi, trong thời gian này nhận hiệu quả {Bá Thể} giảm sát thương trong thời gian ngắn. Khi thu hồi nhận {Khiên}, gây sát thương lên kẻ địch trên đường bay.
• Sau khi thi triển bất kỳ võ học Thừa Ảnh nào và tiến vào thời gian hồi chiêu, hoặc sau khi né tránh chuẩn xác trong chế độ phó bản, sẽ kích hoạt Thừa Ảnh Truy Kích · Ô tại vị trí kỹ năng Giang Hồ.
• Trong chế độ phó bản, tăng sát thương gây ra cho {Thủ Lĩnh}.`,
    detail: `• Sát thương đòn 1: {21084} sát thương Ngoại Công.
• Sát thương đòn 2: {21084} sát thương Ngoại Công.
• Tăng sát thương gây ra cho quái: {200%}.
• Lượng Khiên nhận được: {8%} Khí Huyết tối đa.
• Bá Thể giảm sát thương: {60%} / {0,8 giây}.`,
    imageUrl: '/images/vu-khi-thua-anh/Thừa Ảnh Truy Kích Ô.png',
  },
  {
    name: 'Cộng Minh · Ô',
    nameZh: '共鸣·伞',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Ô'],
    tags: ['15 giây', 'Thông dụng', 'Thừa Ảnh Ô'],
    details: `Khi thi triển kỹ năng, Thừa Ảnh Ô sẽ phối hợp tấn công, gây sát thương. Tối đa kích hoạt {1 lần} trong mỗi {15 giây}.
• Trong phó bản, khi đỡ đòn thành công chiêu thức thông thường hoặc kích hoạt {Né Tránh Chuẩn Xác}, sẽ thực hiện thêm 1 lần phối hợp tấn công. Hiệu quả này tối đa kích hoạt {1 lần mỗi giây}.`,
    detail: `• Sát thương Thừa Ảnh Ô: {16472} sát thương Ngoại Công.
• Tăng {185%} sát thương gây ra cho quái.
• Sát thương Cộng Minh bổ sung: {5217} sát thương Ngoại Công.`,
    imageUrl: '/images/vu-khi-thua-anh/cộng minh ô.png',
  },
  {
    name: 'Đỡ Đòn · Ô',
    nameZh: '格挡·伞',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Ô'],
    tags: ['4 giây', 'Phó bản', 'Thừa Ảnh Ô'],
    details: `Sau khi trang bị Thừa Ảnh Ô, khi chiến đấu với mục tiêu {Thủ Lĩnh}, có thể triệu hồi ô xoay quanh nhân vật. Trong thời gian ô xoay quanh, tự động đỡ đòn tấn công của kẻ địch.
• Khi đỡ đòn chiêu thức thành công, nhận trạng thái {Tàng Phong}, tăng lực tấn công và nhận điểm Khinh Công. Khi đỡ đòn chiêu thức cường lực thành công, kích hoạt {Phản Kích Đỡ Đòn}, ném ô về phía trước, gây sát thương lên mục tiêu.
• {Thích}: Có thể sử dụng khi thi triển các kỹ năng khác.
• {Trấn Ảnh}: Trong quá trình phản kích, nhận hiệu quả giảm sát thương và {Bá Thể}.`,
    detail: `• Sát thương phản kích: {343564} sát thương Ngoại Công.
• Giảm sát thương: {40%}.
• Tăng lực tấn công từ Tàng Phong: {1,5%}.
• Thời gian duy trì Tàng Phong: {30 giây}.
• Số tầng Tàng Phong tối đa: {2}.
• Khi đỡ đòn thành công, nhận {25} điểm Khinh Công.
• Khi sử dụng combo tự động, hiệu quả Tàng Phong chỉ có thể cộng dồn tối đa {1 tầng}.`,
    imageUrl: '/images/vu-khi-thua-anh/đỡ đòn ô.png',
  },
  {
    name: 'Né Hoàn Hảo · Ô',
    nameZh: '精准闪避·伞',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Ô'],
    tags: ['Phó bản', 'Thừa Ảnh Ô'],
    details: `Sau khi trang bị Thừa Ảnh Ô, trong phó bản, khi thi triển {Yến Hồi Phong} ngay trước thời điểm sắp bị tấn công, có thể kích hoạt {Né Tránh Chuẩn Xác}, đồng thời nhận hiệu quả {Vô Địch} trong thời gian ngắn và tăng lực tấn công.`,
    detail: `• Số tầng tăng lực tấn công tối đa: {1}.
• Tăng lực tấn công: {3%}.
• Thời gian Vô Địch: {0,8 giây}.`,
    imageUrl: '/images/vu-khi-thua-anh/né hoàn hảo ô.png',
  },
  {
    name: 'Liên Hiệp Truy Kích · Ô',
    nameZh: '连携追击·伞',
    category: '',
    monPhai: '',
    itemType: '',
    stats: ['Thừa Ảnh Ô'],
    tags: ['Phó bản', 'Thừa Ảnh Ô'],
    details: `Trong trận chiến với {Thủ Lĩnh}, khi đỡ đòn thành công hoặc xử lý cơ chế đặc biệt, có thể tích lũy {điểm Liên Hiệp}. Khi điểm Liên Hiệp tích đầy, Thủ Lĩnh sẽ bước vào trạng thái {Suy Yếu}. Lúc này, có thể cùng đồng đội thực hiện {Liên Hiệp Truy Kích}, gây lượng lớn sát thương.
• Mỗi người chơi tham gia Liên Hiệp Truy Kích sẽ tăng tổng sát thương của đòn liên hiệp thêm {10%}, tối đa tăng {80%}.`,
    detail: `• Sát thương cơ bản: {3,5%} Khí Huyết tối đa của Thủ Lĩnh.
• Sát thương bổ sung: {30%} tổng sát thương Thủ Lĩnh phải chịu trong trạng thái Suy Yếu.
• Mỗi người chơi tham gia tăng tổng sát thương: {10%}.
• Số người chơi tối đa được tính tăng sát thương: {8 người}.`,
    imageUrl: '/images/vu-khi-thua-anh/liên hiệp truy kích ô.png',
  },
];

const rareBadge = (type?: string): { bg: string; color: string } => {
  if (type === 'Hiếm') return { bg: 'rgba(168,85,247,0.15)', color: '#6b21a8' };
  return { bg: 'rgba(239,68,68,0.1)', color: '#dc2626' };
};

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
        <div ref={scrollRef} className="p-4 overflow-y-auto custom-scrollbar" style={{ maxHeight: '280px' }}>
          {children}
        </div>
        <AnimatePresence>
          {canScrollDown && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              className="absolute bottom-0 left-0 right-0 flex justify-center pb-1 pt-8 rounded-b-xl pointer-events-none"
              style={{ background: 'linear-gradient(to bottom, transparent, var(--bg-sunken))' }}
            >
              <motion.div animate={{ y: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }} className="flex flex-col items-center">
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

export default function VuKhiThuaAnh() {
  const items: GameItem[] = vuKhiData;
  const [activeWeapon, setActiveWeapon] = useState<WeaponKey>('cung');
  const [selectedItem, setSelectedItem] = useState<GameItem | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'detail' | 'stats' | 'upgrade'>('detail');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>(() => {
    try {
      const saved = localStorage.getItem('nth_vukhi_view_mode');
      return saved === 'grid' ? 'grid' : 'table';
    } catch {
      return 'table';
    }
  });
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [compareItems, setCompareItems] = useState<GameItem[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareWeapons, setCompareWeapons] = useState<WeaponKey[]>(['cung', 'song-dao', 'kiem', 'o']);
  const [compareTab, setCompareTab] = useState<'content' | 'detail'>('content');

  const getWeaponMeta = (item: GameItem) => {
    const stat = item.stats?.[0] ?? '';
    if (stat.includes('Song Đao')) return WEAPON_TABS[1];
    if (stat.includes('Kiếm')) return WEAPON_TABS[2];
    if (stat.includes('Thừa Ảnh Ô') || stat.includes('Ô')) return WEAPON_TABS[3];
    return WEAPON_TABS[0];
  };

  const toggleCompare = (item: GameItem) => {
    setCompareItems(prev => {
      const exists = prev.some(i => i.name === item.name);
      if (exists) return prev.filter(i => i.name !== item.name);
      if (prev.length >= 5) return prev;
      return [...prev, item];
    });
    const metaKey = getWeaponMeta(item).key;
    setCompareWeapons(prev => (prev.includes(metaKey) ? prev : [...prev, metaKey]));
  };

  const toggleCompareWeapon = (key: WeaponKey) => {
    setCompareWeapons(prev =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter(k => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const CROSS_COMPARE_GROUPS: { label: string; match: (item: GameItem) => boolean }[] = [
    { label: 'Đỡ Đòn', match: it => it.name.startsWith('Đỡ Đòn') },
    { label: 'Né Hoàn Hảo', match: it => it.name.startsWith('Né Hoàn Hảo') },
    { label: 'Truy Kích Thừa Ảnh', match: it => it.name.includes('Truy Kích') && it.name.includes('Thừa Ảnh') },
    { label: 'Cộng Hưởng', match: it => it.name.startsWith('Cộng Hưởng') || it.name.startsWith('Cộng Minh') },
    { label: 'Truy Kích Liên Kích', match: it => it.name.startsWith('Truy Kích Liên Kích') || it.name.startsWith('Liên Hiệp Truy Kích') },
  ];

  const openGroupCompare = (match: (item: GameItem) => boolean) => {
    const matched = items.filter(match);
    if (matched.length > 0) {
      setCompareItems(matched);
      setCompareWeapons(Array.from(new Set(matched.map(it => getWeaponMeta(it).key))));
      setCompareOpen(true);
    }
  };

  const visibleCompareItems = useMemo(
    () => compareItems.filter(item => compareWeapons.includes(getWeaponMeta(item).key)),
    [compareItems, compareWeapons]
  );

  const availableCompareWeapons = useMemo(
    () => WEAPON_TABS.filter(w => compareItems.some(it => getWeaponMeta(it).key === w.key)),
    [compareItems]
  );

  useEffect(() => {
    try {
      localStorage.setItem('nth_vukhi_view_mode', viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  const weapon = WEAPON_TABS.find(w => w.key === activeWeapon)!;

  // Mỗi tab lọc theo stats chứa tên vũ khí tương ứng
  const WEAPON_STAT_MAP: Record<WeaponKey, string> = {
    'cung':     'Thừa Ảnh Cung',
    'song-dao': 'Thừa Ảnh Song Đao',
    'kiem':     'Thừa Ảnh Kiếm',
    'o':        'Thừa Ảnh Ô',
  };

  const weaponItems = useMemo(() =>
    items.filter(item => item.stats?.includes(WEAPON_STAT_MAP[activeWeapon])),
    [items, activeWeapon]
  );

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return weaponItems;
    return weaponItems.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.nameZh?.toLowerCase().includes(q) ||
        item.details?.toLowerCase().includes(q) ||
        item.detail?.toLowerCase().includes(q) ||
        item.tags?.some(t => t.toLowerCase().includes(q))
    );
  }, [weaponItems, searchTerm]);

  useEffect(() => { setActiveModalTab('detail'); }, [selectedItem]);
  useEffect(() => { setSelectedItem(null); setSearchTerm(''); }, [activeWeapon]);
  useEffect(() => {
    if (!selectedItem && !compareOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (compareOpen) setCompareOpen(false);
        else setSelectedItem(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedItem, compareOpen]);

  const highlightText = (text: string) => {
    if (!text) return text;
    const pattern = /\{([^}]+)\}/g;
    const parts = text.split(pattern);
    const result: React.ReactNode[] = [];
    parts.forEach((p, i) => {
      if (i % 2 === 1) {
        result.push(<span key={i} className="text-red-600 font-bold">{p}</span>);
      } else {
        const normalized = p.replace(/([^\n])•/g, '$1\n•');
        const lines = normalized.split('\n');
        lines.forEach((line, li) => {
          if (li > 0) result.push(<br key={`${i}-br-${li}`} />);
          if (line) result.push(line);
        });
      }
    });
    return result;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="p-4 sm:p-6 w-full">

      {/* Thanh công cụ: 3 tab vũ khí + Tìm kiếm + Đếm kết quả + Bảng/Thẻ + So sánh chéo vũ khí */}
      <div
        className="mb-6 rounded-2xl border p-3.5 sm:p-4 shadow-sm space-y-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center p-1 rounded-xl border"
            style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
            role="tablist"
            aria-label="Loại vũ khí Thừa Ảnh"
          >
            {WEAPON_TABS.map(w => {
              const isActive = activeWeapon === w.key;
              const count = items.filter(it => it.stats?.includes(WEAPON_STAT_MAP[w.key])).length;
              return (
                <button
                  key={w.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveWeapon(w.key)}
                  className="relative inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
                  style={{ color: isActive ? w.color : 'var(--text-3)' }}
                >
                  {isActive && (
                    <motion.span
                      layoutId="wk-weapon-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg shadow-sm"
                      style={{ backgroundColor: w.colorLight, border: `1px solid ${w.colorBorder}` }}
                    />
                  )}
                  <span className="relative z-10">{w.label}</span>
                  <span
                    className="relative z-10 text-[11px] font-bold px-1.5 py-0.5 rounded-md"
                    style={{
                      backgroundColor: isActive ? 'rgba(255,255,255,0.45)' : 'var(--bg-card)',
                      color: isActive ? w.color : 'var(--text-3)',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 min-w-[180px] sm:w-[240px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-3)' }} />
              <input
                type="text"
                placeholder="Tìm kiếm tên, hiệu ứng..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-9 py-2 rounded-xl text-sm outline-none border transition-all"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-1)' }}
                onFocus={e => {
                  e.currentTarget.style.borderColor = weapon.color;
                  e.currentTarget.style.boxShadow = `0 0 0 3px ${weapon.colorLight}`;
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
              className="text-xs font-semibold px-2.5 py-2 rounded-xl border whitespace-nowrap"
              style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)', fontVariantNumeric: 'tabular-nums' }}
            >
              <strong style={{ color: 'var(--text-1)' }}>{filteredItems.length}</strong> / {weaponItems.length}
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
                    style={{ color: isActive ? weapon.color : 'var(--text-3)' }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="wk-view-pill"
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

        {/* So sánh nhanh giữa 4 vũ khí */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-black uppercase tracking-wider mr-1" style={{ color: 'var(--text-3)' }}>
              <GitCompareArrows size={12} style={{ color: '#dc2626' }} />
              So sánh 4 vũ khí
            </span>
            {CROSS_COMPARE_GROUPS.map(g => (
              <motion.button
                key={g.label}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => openGroupCompare(g.match)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all border"
                style={{
                  backgroundColor: 'var(--bg-sunken)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-2)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'rgba(220,38,38,0.45)';
                  e.currentTarget.style.color = '#dc2626';
                  e.currentTarget.style.backgroundColor = 'rgba(220,38,38,0.08)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.color = 'var(--text-2)';
                  e.currentTarget.style.backgroundColor = 'var(--bg-sunken)';
                }}
              >
                {g.label}
              </motion.button>
            ))}
          </div>
          <span className="text-[11.5px]" style={{ color: 'var(--text-3)' }}>
            Hoặc giữ <kbd className="px-1.5 py-0.5 rounded border text-[10.5px] font-bold" style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)', color: 'var(--text-2)' }}>Ctrl</kbd> + click để tự chọn (có thể đổi tab vũ khí, tối đa 5).
          </span>
        </div>
      </div>

      {/* Table / Card Grid */}
      <AnimatePresence mode="wait">
        {viewMode === 'grid' ? (
          <motion.div
            key={`${activeWeapon}-grid`}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {filteredItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredItems.map(item => {
                  const isHovered = hoveredKey === item.name;
                  const isCompared = compareItems.some(c => c.name === item.name);
                  return (
                    <motion.div
                      key={item.name}
                      layout
                      onMouseEnter={() => setHoveredKey(item.name)}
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
                      title={isCompared ? 'Ctrl + Click để bỏ chọn so sánh' : 'Ctrl + Click để chọn so sánh'}
                      className="rounded-2xl border p-4 flex flex-col gap-3 cursor-pointer transition-all duration-200 select-none"
                      style={{
                        backgroundColor: isCompared
                          ? 'rgba(220,38,38,0.06)'
                          : isHovered
                            ? weapon.colorLight
                            : 'var(--bg-card)',
                        borderColor: isCompared ? '#dc2626' : isHovered ? weapon.colorBorder : 'var(--border)',
                        boxShadow: isCompared
                          ? '0 8px 24px -10px rgba(220,38,38,0.35)'
                          : isHovered
                            ? `0 10px 24px -12px ${weapon.colorBorder}`
                            : '0 1px 2px rgba(0,0,0,0.04)',
                        transform: isHovered ? 'translateY(-2px)' : 'none',
                      }}
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className="w-16 h-16 shrink-0 flex items-center justify-center overflow-hidden transition-transform duration-300"
                          style={{ transform: isHovered ? 'scale(1.06)' : 'scale(1)' }}
                        >
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                          ) : (
                            <span className="text-2xl">📜</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3
                            className="text-lg leading-tight whitespace-nowrap"
                            style={{ color: 'var(--text-1)', fontFamily: 'var(--font-skill)', fontWeight: 100 }}
                          >
                            {item.name}
                          </h3>
                          {item.nameZh && (
                            <p className="text-xs font-chinese mt-0.5" style={{ color: 'var(--text-3)' }}>
                              {item.nameZh}
                            </p>
                          )}
                          {item.tags && item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {item.tags.filter(Boolean).map(tag => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                                  style={{
                                    background: 'linear-gradient(135deg, var(--bg-sunken), var(--bg-card))',
                                    border: '1px solid var(--border-strong)',
                                    color: 'var(--text-1)',
                                  }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: weapon.color, boxShadow: `0 0 6px ${weapon.color}` }}
                                  />
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-[13.5px] leading-relaxed font-medium" style={{ color: 'var(--text-1)' }}>
                        {highlightText(item.details)}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div
                className="rounded-2xl border px-6 py-16 text-center"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
              >
                <p className="text-sm font-medium" style={{ color: 'var(--text-3)' }}>
                  Không tìm thấy kỹ năng phù hợp
                </p>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key={`${activeWeapon}-table`}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden rounded-2xl border shadow-sm"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <div className="overflow-x-auto custom-scrollbar">
              <table className="border-collapse text-left" style={{ width: '100%' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}>
                    {['Hình ảnh', 'Tên', 'Chi tiết'].map((h, idx, arr) => (
                      <th key={h} className={`px-4 py-3.5 text-sm font-black uppercase tracking-wider text-center whitespace-nowrap ${idx < 2 ? 'w-px' : ''}`}
                        style={{ color: 'var(--text-1)', borderRight: idx < arr.length - 1 ? '1px solid var(--border)' : 'none' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length > 0 ? filteredItems.map(item => {
                    const isHovered = hoveredKey === item.name;
                    const isCompared = compareItems.some(c => c.name === item.name);
                    return (
                      <tr
                        key={item.name}
                        onMouseEnter={() => setHoveredKey(item.name)}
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
                        title={isCompared ? 'Ctrl + Click để bỏ chọn so sánh' : 'Ctrl + Click để chọn so sánh'}
                        style={{
                          borderBottom: '1px solid var(--border)',
                          backgroundColor: isCompared
                            ? 'rgba(220,38,38,0.08)'
                            : isHovered
                              ? weapon.colorLight
                              : 'transparent',
                          boxShadow: isCompared
                            ? 'inset 4px 0 0 #dc2626'
                            : isHovered
                              ? `inset 3px 0 0 ${weapon.color}`
                              : 'none',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s ease, box-shadow 0.2s ease',
                        }}
                      >
                        <td className="text-center py-2.5 px-2 w-px whitespace-nowrap" style={{ borderRight: '1px solid var(--border)' }}>
                          <div
                            className="w-20 h-20 mx-auto flex items-center justify-center overflow-hidden"
                            style={{
                              transform: isHovered ? 'scale(1.06)' : 'scale(1)',
                              transition: 'transform 0.3s cubic-bezier(.25,.8,.25,1)',
                            }}
                          >
                            {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" /> : <span className="text-3xl">📜</span>}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center w-px whitespace-nowrap" style={{ borderRight: '1px solid var(--border)' }}>
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="text-xl tracking-tight whitespace-nowrap" style={{ color: 'var(--text-1)', fontFamily: 'var(--font-skill)', fontWeight: 100, whiteSpace: 'nowrap', display: 'block' }}>{item.name}</span>
                            {item.nameZh && <span className="text-base font-chinese whitespace-nowrap" style={{ color: 'var(--text-2)' }}>{item.nameZh}</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium leading-relaxed" style={{ color: 'var(--text-1)', fontSize: '14px' }}>
                          {highlightText(item.details)}
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-3xl opacity-20">🔍</span>
                          <p className="text-sm font-medium" style={{ color: 'var(--text-3)' }}>Không tìm thấy kỹ năng phù hợp</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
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
              {/* Modal header (đồng bộ DataGrid) */}
              <div className="flex items-start gap-5 p-6 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="w-20 h-20 flex items-center justify-center overflow-hidden shrink-0"
                  style={{ transition: 'transform 0.3s cubic-bezier(.25,.8,.25,1)' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = 'scale(1.06)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = 'scale(1)'}>
                  {selectedItem.imageUrl ? <img src={selectedItem.imageUrl} alt={selectedItem.name} className="w-full h-full object-contain" /> : <span className="text-4xl">📜</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl leading-tight" style={{ color: 'var(--text-1)', fontFamily: 'var(--font-skill)', fontWeight: 'normal' }}>{selectedItem.name}</h3>
                  {selectedItem.nameZh && <span className="text-base font-chinese" style={{ color: 'var(--text-3)' }}>{selectedItem.nameZh}</span>}
                  <div className="mt-2.5 flex gap-1.5 flex-wrap items-center">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap"
                      style={{
                        backgroundColor: weapon.colorLight,
                        color: weapon.color,
                        border: `1px solid ${weapon.colorBorder}`,
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: weapon.color }} />
                      {weapon.label}
                    </span>
                    {selectedItem.itemType && (
                      <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
                        style={{ backgroundColor: rareBadge(selectedItem.itemType).bg, color: rareBadge(selectedItem.itemType).color }}>
                        {selectedItem.itemType}
                      </span>
                    )}
                    {selectedItem.tags?.filter(t => t && t.trim().toLowerCase() !== weapon.label.toLowerCase()).length > 0 && (
                      <span className="w-px h-4 mx-1 shrink-0" style={{ backgroundColor: 'var(--border-strong)' }} aria-hidden="true" />
                    )}
                    {selectedItem.tags
                      ?.filter(t => t && t.trim().toLowerCase() !== weapon.label.toLowerCase())
                      .map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
                          style={{
                            background: 'linear-gradient(135deg, var(--bg-sunken), var(--bg-card))',
                            border: '1px solid var(--border-strong)',
                            color: 'var(--text-1)',
                            boxShadow: '0 2px 6px -3px rgba(0,0,0,0.14)',
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: weapon.color, boxShadow: `0 0 6px ${weapon.color}` }}
                          />
                          {tag}
                        </span>
                      ))}
                  </div>
                </div>
                <button onClick={() => setSelectedItem(null)} className="p-1.5 rounded-lg cursor-pointer transition-colors shrink-0" style={{ color: '#dc2626' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239,68,68,0.1)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'}>
                  <X size={18} />
                </button>
              </div>

              {/* Modal body */}
              <div className="p-6 overflow-hidden">
                {(selectedItem.detail || selectedItem.upgrade) && (
                  <div className="flex gap-2 mb-4">
                    {(['detail', 'stats', 'upgrade'] as const).map(tab => {
                      const labels = { detail: 'Mô tả', stats: 'Chi tiết', upgrade: 'Nâng cấp' };
                      const hidden = (tab === 'stats' && !selectedItem.detail) || (tab === 'upgrade' && !selectedItem.upgrade);
                      if (hidden) return null;
                      const isActive = activeModalTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setActiveModalTab(tab)}
                          className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
                          style={{
                            backgroundColor: isActive ? 'var(--bg-sunken)' : 'transparent',
                            color: isActive ? 'var(--text-1)' : 'var(--text-3)',
                            border: isActive ? '1px solid var(--border)' : '1px solid transparent',
                            transition: 'background-color 0.2s, color 0.2s, border-color 0.2s',
                          }}
                          onMouseEnter={e => {
                            if (!isActive) {
                              e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                              e.currentTarget.style.color = 'var(--text-1)';
                            }
                          }}
                          onMouseLeave={e => {
                            if (!isActive) {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.color = 'var(--text-3)';
                            }
                          }}
                        >
                          {labels[tab]}
                        </button>
                      );
                    })}
                  </div>
                )}
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={activeModalTab}
                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                  >
                    {activeModalTab === 'detail' && (
                      <ScrollableContent label="Mô tả chi tiết">
                        <p className="font-medium leading-relaxed" style={{ color: 'var(--text-2)', fontSize: '14px' }}>
                          {highlightText(selectedItem.details)}
                        </p>
                      </ScrollableContent>
                    )}
                    {activeModalTab === 'stats' && selectedItem.detail && (
                      <ScrollableContent label="Chỉ số chi tiết">
                        <p className="font-medium leading-relaxed" style={{ color: 'var(--text-2)', fontSize: '14px' }}>
                          {highlightText(selectedItem.detail)}
                        </p>
                      </ScrollableContent>
                    )}
                    {activeModalTab === 'upgrade' && selectedItem.upgrade && (
                      <ScrollableContent label="Nâng cấp">
                        <p className="font-medium leading-relaxed" style={{ color: 'var(--text-2)', fontSize: '14px' }}>
                          {highlightText(selectedItem.upgrade)}
                        </p>
                      </ScrollableContent>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="px-6 pb-6">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-red-600/20 text-sm cursor-pointer"
                  onClick={() => setSelectedItem(null)}
                >
                  Đóng lại
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thanh so sánh nhanh nổi phía dưới (chéo 3 vũ khí, tối đa 4) */}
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
                <div key={item.name} className="relative group">
                  <div className="w-10 h-10 overflow-hidden flex items-center justify-center" title={item.name}>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-lg">📜</span>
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
              ))}
            </div>
            <span className="text-xs font-bold whitespace-nowrap" style={{ color: 'var(--text-2)' }}>
              Đang chọn <strong style={{ color: '#dc2626' }}>{compareItems.length}</strong>/4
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

      {/* Modal so sánh chéo 3 vũ khí */}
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
              className={`rounded-2xl shadow-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border transition-[max-width] duration-300 ease-out ${
                visibleCompareItems.length >= 5 ? 'max-w-[98vw]' : 'max-w-[1400px]'
              }`}
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="flex flex-wrap items-center gap-2.5">
                  <GitCompareArrows size={18} style={{ color: '#dc2626' }} />
                  <h3 className="text-base font-black" style={{ color: 'var(--text-1)' }}>
                    So sánh kỹ năng vũ khí Thừa Ảnh ({visibleCompareItems.length})
                  </h3>
                </div>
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

              <div
                className="flex flex-wrap items-center justify-between gap-2.5 px-6 py-2.5 border-b"
                style={{ backgroundColor: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {availableCompareWeapons.length > 1 && (
                    <>
                      <span className="text-[11px] font-black uppercase tracking-wider mr-1" style={{ color: 'var(--text-3)' }}>
                        Hiển thị vũ khí
                      </span>
                      {availableCompareWeapons.map(w => {
                        const active = compareWeapons.includes(w.key);
                        return (
                          <button
                            key={w.key}
                            type="button"
                            onClick={() => toggleCompareWeapon(w.key)}
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border cursor-pointer transition-all"
                            style={
                              active
                                ? {
                                    backgroundColor: w.colorLight,
                                    borderColor: w.colorBorder,
                                    color: w.color,
                                  }
                                : {
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border)',
                                    color: 'var(--text-3)',
                                    opacity: 0.72,
                                  }
                            }
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: active ? w.color : 'var(--text-3)' }}
                            />
                            {w.label}
                          </button>
                        );
                      })}
                      {compareWeapons.length < availableCompareWeapons.length && (
                        <button
                          type="button"
                          onClick={() => setCompareWeapons(availableCompareWeapons.map(w => w.key))}
                          className="text-xs font-bold cursor-pointer ml-1"
                          style={{ color: '#dc2626' }}
                        >
                          Hiện tất cả
                        </button>
                      )}
                    </>
                  )}
                </div>

                <div
                  className="inline-flex items-center p-0.5 rounded-xl border ml-auto shrink-0"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
                  role="tablist"
                  aria-label="Chuyển đổi nội dung so sánh"
                >
                  {([
                    { key: 'content', label: 'Nội dung' },
                    { key: 'detail', label: 'Chi tiết' },
                  ] as const).map(tab => {
                    const active = compareTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCompareTab(tab.key)}
                        className="relative px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                        style={{ color: active ? '#dc2626' : 'var(--text-3)' }}
                      >
                        {active && (
                          <motion.span
                            layoutId="vukhi-compare-tab"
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
              </div>

              <SmoothHeightBox className="px-3.5 pb-4 pt-0">
                <div
                  className={`pt-4 gap-3 ${
                    visibleCompareItems.length === 1
                      ? 'grid grid-cols-1 max-w-lg mx-auto'
                      : visibleCompareItems.length === 2
                        ? 'grid grid-cols-1 md:grid-cols-2'
                        : visibleCompareItems.length === 3
                          ? 'grid grid-cols-1 md:grid-cols-3'
                          : 'grid grid-flow-col auto-cols-[minmax(230px,1fr)]'
                  }`}
                >
                  {visibleCompareItems.map(item => {
                    const meta = getWeaponMeta(item);
                    const isCompact = visibleCompareItems.length >= 5;
                    return (
                      <div
                        key={item.name}
                        className="rounded-2xl border flex flex-col min-w-0"
                        style={{
                          backgroundColor: 'var(--bg-sunken)',
                          borderColor: meta.colorBorder,
                        }}
                      >
                        <div
                          className={`sticky top-0 z-10 flex items-start gap-2.5 rounded-t-2xl border-b ${isCompact ? 'p-3' : 'p-3.5'}`}
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: meta.colorBorder,
                            boxShadow: '0 4px 10px -8px rgba(0,0,0,0.22)',
                          }}
                        >
                          <div className={`${isCompact ? 'w-10 h-10' : 'w-12 h-12'} overflow-hidden shrink-0 flex items-center justify-center`}>
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-2xl">📜</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className={`${isCompact ? 'text-[14.5px]' : 'text-base'} leading-tight`} style={{ color: 'var(--text-1)', fontFamily: 'var(--font-skill)', fontWeight: 100 }}>
                              {item.name}
                            </h4>
                            {item.nameZh && (
                              <p className="text-[11.5px] font-chinese" style={{ color: 'var(--text-3)' }}>
                                {item.nameZh}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                                style={{
                                  backgroundColor: meta.colorLight,
                                  color: meta.color,
                                  border: `1px solid ${meta.colorBorder}`,
                                }}
                              >
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                                {meta.label}
                              </span>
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

                        <div className="p-4 flex flex-col flex-1 overflow-hidden">
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                              key={compareTab}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                              className="text-[13px] leading-relaxed font-medium"
                              style={{ color: 'var(--text-1)' }}
                            >
                              {compareTab === 'content' ? (
                                highlightText(item.details)
                              ) : item.detail ? (
                                highlightText(item.detail)
                              ) : (
                                <span className="text-xs italic" style={{ color: 'var(--text-3)' }}>
                                  Không có chỉ số chi tiết.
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

              <div className="px-6 py-4 border-t flex items-center justify-end gap-2.5" style={{ borderColor: 'var(--border)' }}>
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
