/* Định nghĩa các bảng dữ liệu và biểu mẫu nhập liệu.
 * Kiểu trường: text, textarea, date, time, number, select, multi, bool, image, images, file, url, color, list, latlng
 * opts: mảng [giá trị, nhãn] hoặc tên bảng nguồn (chuỗi) để chọn bản ghi. */
(function () {
  const O = (pairs) => pairs.map(([v, l]) => ({ v, l }));

  const LOAI_DON_VI = O([['doan_co_so', 'Đoàn cơ sở'], ['chi_doan', 'Chi đoàn'], ['lien_doi', 'Liên đội'], ['chi_doi', 'Chi đội'], ['chi_hoi', 'Chi hội'], ['clb', 'CLB / Đội / Nhóm']]);
  const KHOI = O([['khu_pho', 'Khối Khu phố'], ['truong_hoc', 'Khối Trường học'], ['llvt_co_quan', 'Khối Lực lượng vũ trang & Cơ quan'], ['lien_doi', 'Khối Liên đội trường học'], ['khac', 'Khác']]);
  const NHOM_NS = O([['thuong_truc', 'Thường trực Đoàn phường'], ['btv', 'Ban Thường vụ'], ['bch', 'Ban Chấp hành'], ['ubkt', 'Ủy ban Kiểm tra'], ['hoi', 'Hội LHTN phường'], ['hdd', 'Hội đồng Đội phường']]);

  window.LT_ROLES = { admin: 'Thường trực / Quản trị', btv: 'Ủy viên Ban Thường vụ', bch: 'Ủy viên Ban Chấp hành', ubkt: 'Ủy ban Kiểm tra', coso: 'Cơ sở', ctv: 'Cộng tác viên truyền thông' };

  window.LT_SCHEMA = {
    TinBai: {
      ten: 'Tin bài', icon: 'news', title: 'tieuDe', sub: (r) => [r.donVi, fmtDate(r.ngayDang)].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.ngayDang || b.createdAt).localeCompare(String(a.ngayDang || a.createdAt)),
      fields: [
        { k: 'tieuDe', l: 'Tiêu đề', t: 'text', req: true },
        { k: 'ngayDang', l: 'Ngày đăng', t: 'date', def: () => today() },
        { k: 'donVi', l: 'Đơn vị / Tác giả', t: 'text', hint: 'VD: Chi đoàn Khu phố 13' },
        { k: 'anhBia', l: 'Ảnh bìa', t: 'image' },
        { k: 'tomTat', l: 'Tóm tắt (2–3 câu)', t: 'textarea', rows: 3 },
        { k: 'noiDung', l: 'Nội dung bài viết', t: 'textarea', rows: 12, hint: 'Xuống dòng hai lần để tách đoạn. Dòng bắt đầu bằng "- " sẽ thành gạch đầu dòng.' },
        { k: 'anhKhac', l: 'Album ảnh', t: 'images' },
        { k: 'linkGoc', l: 'Link bài gốc (Facebook…)', t: 'url' },
        { k: 'noiBat', l: 'Tin nổi bật (hiện lên đầu)', t: 'bool' },
        { k: 'trangThai', l: 'Trạng thái', t: 'select', opts: O([['da_dang', 'Đã đăng'], ['cho_duyet', 'Chờ duyệt'], ['an', 'Ẩn']]), def: 'da_dang', adminOnly: true }
      ]
    },
    LichCongTac: {
      ten: 'Lịch công tác', icon: 'calendar', title: 'tieuDe', sub: (r) => [fmtDate(r.ngay), r.gioBatDau, r.diaDiem].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.ngay + (b.gioBatDau || '')).localeCompare(String(a.ngay + (a.gioBatDau || ''))),
      fields: [
        { k: 'tieuDe', l: 'Nội dung công tác', t: 'text', req: true },
        { k: 'ngay', l: 'Ngày', t: 'date', req: true, def: () => today() },
        { k: 'gioBatDau', l: 'Giờ bắt đầu', t: 'time' },
        { k: 'gioKetThuc', l: 'Giờ kết thúc', t: 'time' },
        { k: 'diaDiem', l: 'Địa điểm', t: 'text' },
        { k: 'chuTri', l: 'Chủ trì', t: 'text' },
        { k: 'thanhPhan', l: 'Thành phần', t: 'textarea', rows: 2 },
        { k: 'loai', l: 'Loại', t: 'select', opts: O([['hop', 'Họp / Hội nghị'], ['hoat_dong', 'Hoạt động'], ['su_kien', 'Sự kiện'], ['khac', 'Khác']]), def: 'hop' },
        { k: 'ghiChu', l: 'Ghi chú', t: 'textarea', rows: 2 },
        { k: 'congKhai', l: 'Hiện công khai', t: 'bool', def: true }
      ]
    },
    NhanSu: {
      ten: 'Nhân sự (Thường trực, BTV, BCH…)', icon: 'users', title: 'hoTen', sub: (r) => r.chucVu,
      sort: (a, b) => (Number(a.thuTu) || 99) - (Number(b.thuTu) || 99),
      fields: [
        { k: 'hoTen', l: 'Họ và tên', t: 'text', req: true },
        { k: 'chucVu', l: 'Chức vụ', t: 'text', req: true },
        { k: 'nhom', l: 'Thuộc', t: 'multi', opts: NHOM_NS, def: ['bch'] },
        { k: 'anh', l: 'Ảnh chân dung', t: 'image' },
        { k: 'mangPhuTrach', l: 'Mảng phụ trách', t: 'textarea', rows: 4 },
        { k: 'soDienThoai', l: 'Số điện thoại', t: 'text' },
        { k: 'email', l: 'Email', t: 'text' },
        { k: 'facebook', l: 'Facebook', t: 'url' },
        { k: 'thuTu', l: 'Thứ tự hiển thị', t: 'number', def: 10 }
      ]
    },
    DonVi: {
      ten: 'Đơn vị trực thuộc', icon: 'org', title: 'ten', sub: (r) => [optLabel(LOAI_DON_VI, r.loai), optLabel(KHOI, r.khoi)].filter(Boolean).join(' · '),
      sort: (a, b) => (Number(a.thuTu) || 999) - (Number(b.thuTu) || 999) || String(a.ten).localeCompare(String(b.ten), 'vi'),
      fields: [
        { k: 'ten', l: 'Tên đơn vị', t: 'text', req: true, hint: 'VD: Chi đoàn Khu phố 13' },
        { k: 'loai', l: 'Loại', t: 'select', opts: LOAI_DON_VI, def: 'chi_doan' },
        { k: 'khoi', l: 'Khối', t: 'select', opts: KHOI, def: 'khu_pho' },
        { k: 'biThu', l: 'Bí thư / Chi hội trưởng / Tổng phụ trách', t: 'text' },
        { k: 'soDienThoai', l: 'Số điện thoại', t: 'text' },
        { k: 'soDoanVien', l: 'Số đoàn viên', t: 'number' },
        { k: 'soHoiVien', l: 'Số hội viên', t: 'number' },
        { k: 'soDoiVien', l: 'Số đội viên', t: 'number' },
        { k: 'diaChi', l: 'Địa chỉ sinh hoạt', t: 'text' },
        { k: 'thuTu', l: 'Thứ tự', t: 'number' }
      ]
    },
    ChienDich: {
      ten: 'Chiến dịch & phong trào', icon: 'flag', title: 'ten', sub: (r) => [fmtDate(r.tuNgay), fmtDate(r.denNgay)].filter(Boolean).join(' – '),
      sort: (a, b) => String(b.tuNgay || '').localeCompare(String(a.tuNgay || '')),
      fields: [
        { k: 'ten', l: 'Tên chiến dịch', t: 'text', req: true },
        { k: 'moTa', l: 'Mô tả', t: 'textarea', rows: 4 },
        { k: 'tuNgay', l: 'Từ ngày', t: 'date' },
        { k: 'denNgay', l: 'Đến ngày', t: 'date' },
        { k: 'trangThai', l: 'Trạng thái', t: 'select', opts: O([['sap_dien_ra', 'Sắp diễn ra'], ['dang_dien_ra', 'Đang diễn ra'], ['da_ket_thuc', 'Đã kết thúc']]), def: 'dang_dien_ra' },
        { k: 'mau', l: 'Màu nhận diện', t: 'color', def: '#1D5FD1' },
        { k: 'anhBia', l: 'Ảnh bìa', t: 'image' },
        { k: 'mucTieuHoatDong', l: 'Chỉ tiêu số hoạt động', t: 'number' },
        { k: 'mucTieuLuot', l: 'Chỉ tiêu lượt ĐVTN tham gia', t: 'number' },
        { k: 'noiBat', l: 'Chiến dịch trọng điểm (hiện ở Tổng quan)', t: 'bool' }
      ]
    },
    HoatDong: {
      ten: 'Hoạt động & điểm danh', icon: 'activity', title: 'ten', sub: (r) => [fmtDate(r.ngay), r.diaDiem].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.ngay || '').localeCompare(String(a.ngay || '')),
      fields: [
        { k: 'ten', l: 'Tên hoạt động', t: 'text', req: true },
        { k: 'ngay', l: 'Ngày', t: 'date', def: () => today() },
        { k: 'diaDiem', l: 'Địa điểm', t: 'text' },
        { k: 'chienDichId', l: 'Thuộc chiến dịch', t: 'select', opts: 'ChienDich' },
        { k: 'unitId', l: 'Đơn vị tổ chức', t: 'select', opts: 'DonVi', adminOnly: true },
        { k: 'soLuotDVTN', l: 'Lượt ĐVTN tham gia', t: 'number' },
        { k: 'soLuotThuHuong', l: 'Lượt người thụ hưởng', t: 'number' },
        { k: 'kinhPhi', l: 'Kinh phí (đồng)', t: 'number' },
        { k: 'moTa', l: 'Mô tả, kết quả', t: 'textarea', rows: 4 },
        { k: 'anh', l: 'Ảnh hoạt động', t: 'images' },
        { k: 'congKhai', l: 'Hiện công khai', t: 'bool', def: true }
      ]
    },
    VinhDanh: {
      ten: 'Góc vinh danh', icon: 'star', title: 'ten', sub: (r) => [r.danhHieu, r.nam].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.nam || '').localeCompare(String(a.nam || '')) || (Number(a.thuTu) || 99) - (Number(b.thuTu) || 99),
      fields: [
        { k: 'ten', l: 'Họ tên / Tên công trình', t: 'text', req: true },
        { k: 'loai', l: 'Nhóm', t: 'select', opts: O([['guong_mat', 'Gương mặt tiêu biểu'], ['cong_trinh', 'Công trình tiêu biểu']]), def: 'guong_mat' },
        { k: 'danhHieu', l: 'Danh hiệu', t: 'text', hint: 'VD: Cán bộ Đoàn tiêu biểu' },
        { k: 'nam', l: 'Năm', t: 'number', def: () => new Date().getFullYear() },
        { k: 'donVi', l: 'Đơn vị', t: 'text' },
        { k: 'thanhTich', l: 'Thành tích nổi bật', t: 'textarea', rows: 3 },
        { k: 'anh', l: 'Ảnh', t: 'image' },
        { k: 'thuTu', l: 'Thứ tự', t: 'number' }
      ]
    },
    XepLoai: {
      ten: 'Xếp loại thi đua (Bảng vàng)', icon: 'award', title: 'tenDonVi', sub: (r) => [xepLoaiLabel(r.xepLoai), r.nam].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.nam || '').localeCompare(String(a.nam || '')) || (Number(a.thuTu) || 99) - (Number(b.thuTu) || 99),
      fields: [
        { k: 'tenDonVi', l: 'Tên đơn vị', t: 'text', req: true },
        { k: 'unitId', l: 'Liên kết đơn vị (không bắt buộc)', t: 'select', opts: 'DonVi' },
        { k: 'nam', l: 'Năm', t: 'number', def: () => new Date().getFullYear() },
        { k: 'xepLoai', l: 'Xếp loại', t: 'select', opts: O([['xuat_sac', 'Hoàn thành xuất sắc nhiệm vụ'], ['tot', 'Hoàn thành tốt nhiệm vụ'], ['hoan_thanh', 'Hoàn thành nhiệm vụ'], ['khong_hoan_thanh', 'Không hoàn thành nhiệm vụ']]), def: 'xuat_sac' },
        { k: 'thuTu', l: 'Thứ tự', t: 'number' }
      ]
    },
    ChiTieu: {
      ten: 'Chỉ tiêu công tác năm', icon: 'target', title: 'ten', sub: (r) => `${r.ketQua || 0}/${r.mucTieu || 0} ${r.donViTinh || ''} · ${r.nam || ''}`,
      sort: (a, b) => (Number(a.thuTu) || 99) - (Number(b.thuTu) || 99),
      fields: [
        { k: 'ten', l: 'Tên chỉ tiêu', t: 'text', req: true },
        { k: 'nam', l: 'Năm', t: 'number', def: () => new Date().getFullYear() },
        { k: 'mucTieu', l: 'Mục tiêu', t: 'number', req: true },
        { k: 'ketQua', l: 'Kết quả hiện tại', t: 'number', def: 0 },
        { k: 'donViTinh', l: 'Đơn vị tính', t: 'text', hint: 'VD: công trình, đoàn viên, %' },
        { k: 'mau', l: 'Màu', t: 'color', def: '#1D5FD1' },
        { k: 'thuTu', l: 'Thứ tự', t: 'number' }
      ]
    },
    BanDo: {
      ten: 'Điểm trên Bản đồ số', icon: 'pin', title: 'ten', sub: (r) => [banDoLabel(r.loai), r.diaChi].filter(Boolean).join(' · '),
      sort: (a, b) => String(a.ten).localeCompare(String(b.ten), 'vi'),
      fields: [
        { k: 'ten', l: 'Tên địa điểm / công trình', t: 'text', req: true },
        { k: 'loai', l: 'Loại', t: 'select', opts: O([['cong_trinh', 'Công trình thanh niên'], ['co_so_doan', 'Cơ sở Đoàn'], ['lien_doi', 'Liên đội'], ['diem_sinh_hoat', 'Địa điểm sinh hoạt'], ['chien_dich', 'Điểm chiến dịch'], ['khac', 'Khác']]), def: 'cong_trinh' },
        { k: 'diaChi', l: 'Địa chỉ', t: 'text' },
        { k: 'toaDo', l: 'Tọa độ', t: 'latlng', hint: 'Dán link Google Maps hoặc "10.79, 106.82", hoặc bấm chọn trên bản đồ' },
        { k: 'chienDichId', l: 'Thuộc chiến dịch', t: 'select', opts: 'ChienDich' },
        { k: 'moTa', l: 'Mô tả', t: 'textarea', rows: 3 },
        { k: 'anh', l: 'Ảnh', t: 'image' }
      ]
    },
    VanBan: {
      ten: 'Văn bản & biểu mẫu', icon: 'file', title: 'ten', sub: (r) => [r.soHieu, fmtDate(r.ngayBanHanh)].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.ngayBanHanh || '').localeCompare(String(a.ngayBanHanh || '')),
      fields: [
        { k: 'ten', l: 'Tên / trích yếu', t: 'text', req: true },
        { k: 'soHieu', l: 'Số hiệu', t: 'text' },
        { k: 'ngayBanHanh', l: 'Ngày ban hành', t: 'date' },
        { k: 'loai', l: 'Loại', t: 'select', opts: O([['ke_hoach', 'Kế hoạch'], ['huong_dan', 'Hướng dẫn'], ['thong_bao', 'Thông báo'], ['bieu_mau', 'Biểu mẫu'], ['nghi_quyet', 'Nghị quyết / Quyết định'], ['khac', 'Khác']]), def: 'ke_hoach' },
        { k: 'tep', l: 'Tệp đính kèm', t: 'file' },
        { k: 'url', l: 'Hoặc link (Google Drive…)', t: 'url' },
        { k: 'congKhai', l: 'Công khai', t: 'bool', def: true }
      ]
    },
    LienKet: {
      ten: 'Liên kết website', icon: 'link', title: 'ten', sub: (r) => r.url,
      sort: (a, b) => (Number(a.thuTu) || 99) - (Number(b.thuTu) || 99),
      fields: [
        { k: 'ten', l: 'Tên', t: 'text', req: true },
        { k: 'url', l: 'Địa chỉ', t: 'url', req: true },
        { k: 'thuTu', l: 'Thứ tự', t: 'number' }
      ]
    },
    GopY: {
      ten: 'Góp ý', icon: 'chat', title: 'chuDe', sub: (r) => [r.hoTen, fmtDateTime(r.createdAt)].filter(Boolean).join(' · '), noAdd: true,
      sort: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
      fields: [
        { k: 'hoTen', l: 'Người gửi', t: 'text' },
        { k: 'lienHe', l: 'Liên hệ', t: 'text' },
        { k: 'chuDe', l: 'Chủ đề', t: 'text' },
        { k: 'noiDung', l: 'Nội dung', t: 'textarea', rows: 5 },
        { k: 'trangThai', l: 'Trạng thái', t: 'select', opts: O([['moi', 'Mới'], ['dang_xu_ly', 'Đang xử lý'], ['da_xu_ly', 'Đã xử lý']]) },
        { k: 'phanHoi', l: 'Ghi chú xử lý', t: 'textarea', rows: 3 }
      ]
    },
    DangKy: {
      ten: 'Đăng ký tình nguyện', icon: 'heart', title: 'hoTen', sub: (r) => [r.soDienThoai, r.donVi, fmtDateTime(r.createdAt)].filter(Boolean).join(' · '), noAdd: true,
      sort: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
      fields: [
        { k: 'hoTen', l: 'Họ tên', t: 'text' },
        { k: 'soDienThoai', l: 'Số điện thoại', t: 'text' },
        { k: 'donVi', l: 'Đơn vị / Nơi ở', t: 'text' },
        { k: 'hoatDongId', l: 'Đăng ký tham gia', t: 'select', opts: 'ChienDich' },
        { k: 'ghiChu', l: 'Ghi chú', t: 'textarea', rows: 3 },
        { k: 'trangThai', l: 'Trạng thái', t: 'select', opts: O([['moi', 'Mới'], ['da_lien_he', 'Đã liên hệ'], ['da_tham_gia', 'Đã tham gia']]) }
      ]
    },
    NhiemVu: {
      ten: 'Nhiệm vụ', icon: 'task', title: 'tieuDe', sub: (r) => 'Hạn ' + (fmtDate(r.hanChot) || '—'),
      sort: (a, b) => String(a.hanChot || '9').localeCompare(String(b.hanChot || '9')),
      fields: [
        { k: 'tieuDe', l: 'Tên nhiệm vụ', t: 'text', req: true },
        { k: 'noiDung', l: 'Nội dung, yêu cầu', t: 'textarea', rows: 5 },
        { k: 'donViNhan', l: 'Giao cho', t: 'multi', opts: 'DonVi', all: true, req: true },
        { k: 'hanChot', l: 'Hạn hoàn thành', t: 'date', req: true },
        { k: 'mucDo', l: 'Mức độ', t: 'select', opts: O([['thuong', 'Bình thường'], ['quan_trong', 'Quan trọng'], ['khan', 'Khẩn']]), def: 'thuong' },
        { k: 'canBaoCao', l: 'Yêu cầu nộp báo cáo / minh chứng', t: 'bool', def: true },
        { k: 'tepDinhKem', l: 'Văn bản kèm theo', t: 'file' },
        { k: 'trangThai', l: 'Trạng thái', t: 'select', opts: O([['dang_thuc_hien', 'Đang thực hiện'], ['hoan_thanh', 'Đã kết thúc']]), def: 'dang_thuc_hien' }
      ]
    },
    BaoCao: {
      ten: 'Báo cáo', icon: 'report', title: 'tieuDe', sub: (r) => [unitName(r.unitId), kyLabel(r.ky), r.nam].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
      fields: [
        { k: 'tieuDe', l: 'Tiêu đề báo cáo', t: 'text', req: true },
        { k: 'ky', l: 'Kỳ báo cáo', t: 'select', opts: O([['quy_1', 'Quý I'], ['quy_2', 'Quý II'], ['quy_3', 'Quý III'], ['quy_4', 'Quý IV'], ['6_thang', '6 tháng'], ['nam', 'Năm'], ['nhiem_vu', 'Theo nhiệm vụ']]), def: 'quy_4' },
        { k: 'nam', l: 'Năm', t: 'number', def: () => new Date().getFullYear() },
        { k: 'nhiemVuId', l: 'Thuộc nhiệm vụ', t: 'select', opts: 'NhiemVu' },
        { k: 'unitId', l: 'Đơn vị', t: 'select', opts: 'DonVi', adminOnly: true },
        { k: 'noiDung', l: 'Nội dung tóm tắt', t: 'textarea', rows: 6 },
        { k: 'tepDinhKem', l: 'Tệp báo cáo / minh chứng', t: 'file' },
        { k: 'trangThaiDuyet', l: 'Kết quả duyệt', t: 'select', opts: O([['cho_duyet', 'Chờ duyệt'], ['da_duyet', 'Đã duyệt'], ['bo_sung', 'Yêu cầu bổ sung']]), def: 'cho_duyet', adminOnly: true },
        { k: 'nhanXet', l: 'Nhận xét của Thường trực', t: 'textarea', rows: 3, adminOnly: true }
      ]
    },
    TieuChi: {
      ten: 'Bộ tiêu chí thi đua', icon: 'list', title: 'ten', sub: (r) => [r.nhom, (r.diemToiDa || 0) + ' điểm', r.nam].filter(Boolean).join(' · '),
      sort: (a, b) => (Number(a.thuTu) || 999) - (Number(b.thuTu) || 999),
      fields: [
        { k: 'nam', l: 'Năm áp dụng', t: 'number', def: () => new Date().getFullYear() },
        { k: 'nhom', l: 'Nhóm tiêu chí', t: 'text', hint: 'VD: I. Công tác giáo dục' },
        { k: 'ten', l: 'Nội dung tiêu chí', t: 'textarea', rows: 2, req: true },
        { k: 'diemToiDa', l: 'Điểm tối đa', t: 'number', req: true },
        { k: 'huongDan', l: 'Hướng dẫn chấm / minh chứng', t: 'textarea', rows: 3 },
        { k: 'apDung', l: 'Áp dụng cho', t: 'multi', opts: LOAI_DON_VI, hint: 'Để trống = tất cả đơn vị' },
        { k: 'thuTu', l: 'Thứ tự', t: 'number' }
      ]
    },
    DoanVien: {
      ten: 'Đoàn viên – Hội viên – Đội viên', icon: 'users', title: 'hoTen', sub: (r) => [optLabel(LOAI_DV, r.loai), unitName(r.unitId)].filter(Boolean).join(' · '),
      sort: (a, b) => String(a.hoTen).localeCompare(String(b.hoTen), 'vi'),
      fields: [
        { k: 'hoTen', l: 'Họ và tên', t: 'text', req: true },
        { k: 'loai', l: 'Đối tượng', t: 'select', opts: null, def: 'doan_vien' },
        { k: 'unitId', l: 'Đơn vị sinh hoạt', t: 'select', opts: 'DonVi', adminOnly: true },
        { k: 'ngaySinh', l: 'Ngày sinh', t: 'date' },
        { k: 'gioiTinh', l: 'Giới tính', t: 'select', opts: O([['nam', 'Nam'], ['nu', 'Nữ']]) },
        { k: 'ngayVao', l: 'Ngày vào Đoàn / Hội / Đội', t: 'date' },
        { k: 'soDienThoai', l: 'Số điện thoại', t: 'text' },
        { k: 'ngheNghiep', l: 'Nghề nghiệp / Trường', t: 'text' },
        { k: 'trangThai', l: 'Tình trạng', t: 'select', opts: O([['dang_sinh_hoat', 'Đang sinh hoạt'], ['tam_vang', 'Tạm vắng'], ['da_chuyen', 'Đã chuyển sinh hoạt'], ['truong_thanh', 'Trưởng thành']]), def: 'dang_sinh_hoat' },
        { k: 'ghiChu', l: 'Ghi chú', t: 'textarea', rows: 2 }
      ]
    },
    KhenThuong: {
      ten: 'Khen thưởng', icon: 'award', title: 'doiTuong', sub: (r) => [r.hinhThuc, r.soQuyetDinh, fmtDate(r.ngay)].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.ngay || '').localeCompare(String(a.ngay || '')),
      fields: [
        { k: 'doiTuong', l: 'Cá nhân / tập thể được khen', t: 'text', req: true },
        { k: 'unitId', l: 'Đơn vị', t: 'select', opts: 'DonVi' },
        { k: 'hinhThuc', l: 'Hình thức khen', t: 'text', hint: 'VD: Giấy khen' },
        { k: 'capKhen', l: 'Cấp khen', t: 'select', opts: O([['phuong', 'Đoàn phường'], ['thanh_pho', 'Thành Đoàn'], ['trung_uong', 'Trung ương Đoàn'], ['khac', 'Khác']]), def: 'phuong' },
        { k: 'soQuyetDinh', l: 'Số quyết định', t: 'text' },
        { k: 'ngay', l: 'Ngày', t: 'date' },
        { k: 'noiDung', l: 'Thành tích', t: 'textarea', rows: 3 },
        { k: 'tep', l: 'Quyết định (tệp)', t: 'file' }
      ]
    },
    KiemTra: {
      ten: 'Kiểm tra, giám sát', icon: 'shield', title: 'noiDung', sub: (r) => [r.doiTuong, fmtDate(r.ngay)].filter(Boolean).join(' · '),
      sort: (a, b) => String(b.ngay || '').localeCompare(String(a.ngay || '')),
      fields: [
        { k: 'noiDung', l: 'Nội dung kiểm tra, giám sát', t: 'text', req: true },
        { k: 'doiTuong', l: 'Đối tượng', t: 'text' },
        { k: 'ngay', l: 'Thời gian', t: 'date' },
        { k: 'hinhThuc', l: 'Hình thức', t: 'select', opts: O([['kiem_tra', 'Kiểm tra'], ['giam_sat', 'Giám sát'], ['giai_quyet', 'Giải quyết khiếu nại, tố cáo']]), def: 'kiem_tra' },
        { k: 'ketLuan', l: 'Kết luận', t: 'textarea', rows: 4 },
        { k: 'tep', l: 'Hồ sơ (tệp)', t: 'file' },
        { k: 'trangThai', l: 'Trạng thái', t: 'select', opts: O([['ke_hoach', 'Kế hoạch'], ['dang_thuc_hien', 'Đang thực hiện'], ['da_ket_luan', 'Đã kết luận']]), def: 'ke_hoach' }
      ]
    },
    BieuQuyet: {
      ten: 'Biểu quyết, lấy ý kiến', icon: 'vote', title: 'tieuDe', sub: (r) => (r.doiTuong === 'btv' ? 'Ban Thường vụ' : 'Ban Chấp hành') + ' · hạn ' + (fmtDate(r.hanChot) || '—'),
      sort: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
      fields: [
        { k: 'tieuDe', l: 'Nội dung biểu quyết', t: 'text', req: true },
        { k: 'noiDung', l: 'Thuyết minh', t: 'textarea', rows: 5 },
        { k: 'doiTuong', l: 'Thành phần', t: 'select', opts: O([['bch', 'Ban Chấp hành'], ['btv', 'Ban Thường vụ']]), def: 'bch' },
        { k: 'luaChon', l: 'Các lựa chọn (mỗi dòng một lựa chọn)', t: 'list', def: ['Đồng ý', 'Không đồng ý', 'Ý kiến khác'] },
        { k: 'hanChot', l: 'Hạn biểu quyết', t: 'date' },
        { k: 'tep', l: 'Tài liệu kèm theo', t: 'file' },
        { k: 'trangThai', l: 'Trạng thái', t: 'select', opts: O([['dang_mo', 'Đang mở'], ['da_dong', 'Đã đóng']]), def: 'dang_mo' }
      ]
    },
    ThongBao: {
      ten: 'Thông báo nội bộ', icon: 'bell', title: 'tieuDe', sub: (r) => fmtDateTime(r.createdAt),
      sort: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
      fields: [
        { k: 'tieuDe', l: 'Tiêu đề', t: 'text', req: true },
        { k: 'noiDung', l: 'Nội dung', t: 'textarea', rows: 5 },
        { k: 'unitId', l: 'Gửi đơn vị (để trống = tất cả)', t: 'select', opts: 'DonVi' }
      ]
    },
    TaiKhoan: {
      ten: 'Tài khoản', icon: 'key', title: 'hoTen', sub: (r) => [r.tenDangNhap, LT_ROLES[r.vaiTro], r.khoa ? 'ĐÃ KHÓA' : ''].filter(Boolean).join(' · '),
      sort: (a, b) => String(a.vaiTro).localeCompare(String(b.vaiTro)) || String(a.tenDangNhap).localeCompare(String(b.tenDangNhap)),
      fields: [
        { k: 'tenDangNhap', l: 'Tên đăng nhập', t: 'text', req: true, lockEdit: true, hint: 'Chữ thường, không dấu. VD: kp13' },
        { k: 'hoTen', l: 'Họ tên người dùng', t: 'text', req: true },
        { k: 'chucVu', l: 'Chức vụ', t: 'text' },
        { k: 'vaiTro', l: 'Vai trò', t: 'select', opts: null, def: 'coso', req: true },
        { k: 'unitId', l: 'Đơn vị (bắt buộc với vai trò Cơ sở)', t: 'select', opts: 'DonVi' },
        { k: 'email', l: 'Email nhận nhắc việc', t: 'text' },
        { k: 'soDienThoai', l: 'Số điện thoại', t: 'text' },
        { k: 'khoa', l: 'Khóa tài khoản', t: 'bool' }
      ]
    }
  };

  const LOAI_DV = O([['doan_vien', 'Đoàn viên'], ['hoi_vien', 'Hội viên'], ['doi_vien', 'Đội viên']]);
  LT_SCHEMA.DoanVien.fields[1].opts = LOAI_DV;
  LT_SCHEMA.TaiKhoan.fields[3].opts = O(Object.entries(window.LT_ROLES));

  window.LT_OPTS = { LOAI_DON_VI, KHOI, NHOM_NS, LOAI_DV };

  // ---- Tiện ích dùng chung (toàn cục) ----
  function optLabel(list, v) { const o = (list || []).find((x) => x.v === v); return o ? o.l : ''; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function today() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function fmtDate(s) {
    if (!s) return '';
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    return String(s);
  }
  function fmtDateTime(s) {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d)) return String(s);
    return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  function xepLoaiLabel(v) { return optLabel(LT_SCHEMA.XepLoai.fields[3].opts, v); }
  function banDoLabel(v) { return optLabel(LT_SCHEMA.BanDo.fields[1].opts, v); }
  function kyLabel(v) { return optLabel(LT_SCHEMA.BaoCao.fields[1].opts, v); }
  function unitName(id) {
    const u = ((window.LT && LT.pub && LT.pub.DonVi) || []).find((x) => x.id === id);
    return u ? u.ten : '';
  }
  Object.assign(window, { optLabel, today, fmtDate, fmtDateTime, xepLoaiLabel, banDoLabel, kyLabel, unitName, pad });
})();
