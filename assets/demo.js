/* CHẾ ĐỘ XEM THỬ — mô phỏng máy chủ bằng bộ nhớ trình duyệt.
 * Chỉ dùng khi config.js chưa có apiUrl. Không kiểm tra mật khẩu, không gửi dữ liệu đi đâu. */
(function () {
  const KEY = 'lt_demo_db_v1';
  const PUB = ['CauHinh', 'TinBai', 'LichCongTac', 'NhanSu', 'DonVi', 'ChienDich', 'VinhDanh', 'XepLoai', 'ChiTieu', 'BanDo', 'VanBan', 'LienKet', 'HoatDong'];
  const RULES = {
    TinBai: { write: ['ctv', 'coso'], own: true }, HoatDong: { write: ['coso'], unit: true },
    NhiemVu: { read: ['btv', 'bch', 'ubkt', 'coso'], assigned: true }, BaoCao: { read: ['btv'], write: ['coso'], unit: true },
    TieuChi: { read: ['btv', 'bch', 'ubkt', 'coso'] }, ChamDiem: { read: ['btv'], write: ['coso'], unit: true },
    DoanVien: { read: ['btv', 'bch'], write: ['coso'], unit: true }, KhenThuong: { read: ['btv', 'bch', 'ubkt'] },
    KiemTra: { read: ['btv', 'ubkt'], write: ['ubkt'] }, BieuQuyet: { read: ['btv', 'bch', 'ubkt'] }, PhieuBau: { read: ['btv', 'bch', 'ubkt'] },
    ThongBao: { read: ['btv', 'bch', 'ubkt', 'coso', 'ctv'] }, DangKy: { read: ['btv'] }, GopY: {}, TaiKhoan: {}, NhatKy: {}
  };
  const y = new Date().getFullYear();
  const d = (off) => { const t = new Date(); t.setDate(t.getDate() + off); return t.toISOString().slice(0, 10); };
  const id = (p) => p + '_' + Math.random().toString(36).slice(2, 10);

  function seed() {
    const u1 = 'don_kp13', u2 = 'don_th', u3 = 'don_ca';
    return {
      CauHinh: [{ id: 'chung', tinChay: 'Đây là bản xem thử — nội dung mẫu sẽ được thay bằng dữ liệu thật của Đoàn phường Long Trường.' }],
      LienKet: [
        ['Cổng thông tin Trung ương Đoàn', 'https://doanthanhnien.vn/'],
        ['Cổng Dữ liệu Thanh niên TP.HCM', 'https://dulieuthanhnien.thanhdoantphcm.com.vn/giao-dien-3/'],
        ['Long Trường Nghĩa Tình', 'https://www.facebook.com/longtruongnghiatinh'],
        ['VR Long Trường', 'https://vrlongtruong.yhcmute.com/'],
        ['Fanpage Đoàn phường Long Trường', 'https://www.facebook.com/doanphuonglongtruong']
      ].map((l, i) => ({ id: 'lk' + i, ten: l[0], url: l[1], thuTu: i + 1 })),
      DonVi: [
        { id: u1, ten: 'Chi đoàn Khu phố 13 (mẫu)', loai: 'chi_doan', khoi: 'khu_pho', soDoanVien: 0 },
        { id: u2, ten: 'Liên đội Trường Tiểu học (mẫu)', loai: 'lien_doi', khoi: 'lien_doi', soDoiVien: 0 },
        { id: u3, ten: 'Chi đoàn Công an phường (mẫu)', loai: 'chi_doan', khoi: 'llvt_co_quan', soDoanVien: 0 }
      ],
      NhanSu: [
        { id: 'ns1', hoTen: '[Họ và tên]', chucVu: 'Bí thư Đoàn phường', nhom: ['thuong_truc', 'btv', 'bch'], thuTu: 1, mangPhuTrach: 'Phụ trách chung (mẫu — thay bằng thông tin thật).' },
        { id: 'ns2', hoTen: '[Họ và tên]', chucVu: 'Phó Bí thư Thường trực Đoàn phường', nhom: ['thuong_truc', 'btv', 'bch'], thuTu: 2 },
        { id: 'ns3', hoTen: '[Họ và tên]', chucVu: 'Phó Bí thư Đoàn phường', nhom: ['thuong_truc', 'btv', 'bch'], thuTu: 3 }
      ],
      ChienDich: [
        { id: 'cd1', ten: 'Xuân tình nguyện 2027', moTa: 'Mô tả chiến dịch (mẫu). Quản trị viên thay bằng nội dung kế hoạch thật.', tuNgay: d(10), denNgay: d(60), trangThai: 'sap_dien_ra', noiBat: true, mau: '#DC2626' },
        ...[['Hoa phượng đỏ', '#DC2626'], ['Mùa hè xanh', '#16A34A'], ['Gia sư áo xanh', '#1D5FD1'], ['Hành quân xanh', '#CA8A04'], ['Tiếp sức mùa thi', '#7C3AED'], ['Kỳ nghỉ hồng', '#DB2777'], ['Hè thiếu nhi', '#EA580C']]
          .map((c, i) => ({ id: 'cdh' + i, ten: c[0], mau: c[1], trangThai: 'da_ket_thuc', tuNgay: y + '-06-01', denNgay: y + '-08-31' }))
      ],
      LichCongTac: [
        { id: 'l1', tieuDe: 'Họp giao ban Thường trực (mẫu)', ngay: d(0), gioBatDau: '08:00', diaDiem: 'Trụ sở Đoàn phường', loai: 'hop', congKhai: true },
        { id: 'l2', tieuDe: 'Ra quân Ngày Chủ nhật xanh (mẫu)', ngay: d(3), gioBatDau: '07:00', diaDiem: 'Khu phố 13', loai: 'hoat_dong', congKhai: true }
      ],
      TinBai: [
        { id: 't1', tieuDe: 'Ra mắt Cổng thông tin Tuổi trẻ phường Long Trường', ngayDang: d(0), donVi: 'Đoàn phường Long Trường', tomTat: 'Bài viết mẫu. Quản trị viên đăng tin thật trong mục Quản lý nội dung → Tin bài.', noiDung: 'Đây là bài viết mẫu.\n\nNội dung thật sẽ do Thường trực Đoàn phường hoặc cộng tác viên truyền thông đăng.', trangThai: 'da_dang', noiBat: true }
      ],
      VinhDanh: [], XepLoai: [], ChiTieu: [
        { id: 'ct1', ten: 'Chỉ tiêu mẫu 1', nam: y, mucTieu: 10, ketQua: 0, donViTinh: 'công trình', mau: '#1D5FD1', thuTu: 1 }
      ],
      BanDo: [
        { id: 'bd1', ten: 'Trụ sở Đoàn phường Long Trường', loai: 'co_so_doan', diaChi: 'Số 893 Nguyễn Duy Trinh, Khu phố 13', toaDo: { lat: 10.7969, lng: 106.8221 }, moTa: 'Vị trí gần đúng — quản trị viên chỉnh lại tọa độ chính xác.' }
      ],
      VanBan: [], HoatDong: [], GopY: [], DangKy: [],
      NhiemVu: [{ id: 'nv1', tieuDe: 'Nộp báo cáo quý IV (mẫu)', noiDung: 'Nhiệm vụ mẫu để xem thử luồng giao việc.', donViNhan: ['all'], hanChot: d(5), mucDo: 'quan_trong', canBaoCao: true, trangThai: 'dang_thuc_hien', createdAt: new Date().toISOString() }],
      BaoCao: [], TieuChi: [
        { id: 'tc1', nam: y, nhom: 'I. Công tác giáo dục (mẫu)', ten: 'Tổ chức sinh hoạt chủ điểm hằng tháng', diemToiDa: 10, thuTu: 1 },
        { id: 'tc2', nam: y, nhom: 'II. Phong trào hành động (mẫu)', ten: 'Tham gia các chiến dịch tình nguyện', diemToiDa: 20, thuTu: 2 }
      ],
      ChamDiem: [], DoanVien: [], KhenThuong: [], KiemTra: [], BieuQuyet: [], PhieuBau: [], ThongBao: [],
      TaiKhoan: [
        { id: 'tk_admin', tenDangNhap: 'admin', hoTen: 'Quản trị (xem thử)', vaiTro: 'admin', chucVu: 'Thường trực' },
        { id: 'tk_kp13', tenDangNhap: 'kp13', hoTen: 'Bí thư Chi đoàn KP13 (xem thử)', vaiTro: 'coso', unitId: u1 },
        { id: 'tk_btv', tenDangNhap: 'btv', hoTen: 'Ủy viên BTV (xem thử)', vaiTro: 'btv' },
        { id: 'tk_ctv', tenDangNhap: 'ctv', hoTen: 'Cộng tác viên (xem thử)', vaiTro: 'ctv' }
      ],
      NhatKy: []
    };
  }
  let db;
  function load() {
    if (db) return db;
    try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }
    if (!db) { db = seed(); save(); }
    return db;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('Bộ nhớ trình duyệt đầy'); } }
  const sess = (t) => { const s = JSON.parse(sessionStorage.getItem('demo_s_' + t) || 'null'); if (!s) throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại'); return s; };
  const canRead = (s, n) => s.role === 'admin' || PUB.includes(n) || ((RULES[n] || {}).read || []).includes(s.role) || ((RULES[n] || {}).write || []).includes(s.role);
  function list(s, n) {
    const r = RULES[n] || {};
    let rows = (load()[n] || []).slice();
    if (s.role !== 'admin') {
      if (r.unit && s.role === 'coso') rows = rows.filter((x) => x.unitId === s.unitId);
      if (r.assigned && s.role === 'coso') rows = rows.filter((x) => { const ds = x.donViNhan || []; return ds.includes('all') || ds.includes(s.unitId); });
      if (n === 'TinBai' && ['ctv', 'coso'].includes(s.role)) rows = rows.filter((x) => x.trangThai === 'da_dang' || x.createdBy === s.username);
    }
    return n === 'TaiKhoan' ? rows.map((a) => Object.assign({}, a)) : rows;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const H = {
    public() {
      const b = {}; const all = load();
      PUB.forEach((n) => { let rows = all[n] || []; if (n === 'TinBai') rows = rows.filter((r) => r.trangThai === 'da_dang'); if (['LichCongTac', 'VanBan', 'HoatDong'].includes(n)) rows = rows.filter((r) => r.congKhai !== false); b[n] = rows; });
      const dv = all.DoanVien || [];
      b.thongKe = { doanVien: dv.filter((x) => (x.loai || 'doan_vien') === 'doan_vien').length, hoiVien: dv.filter((x) => x.loai === 'hoi_vien').length, doiVien: dv.filter((x) => x.loai === 'doi_vien').length };
      return { data: b };
    },
    login({ username }) {
      const a = load().TaiKhoan.find((x) => x.tenDangNhap === String(username || '').trim().toLowerCase());
      if (!a) throw new Error('Bản xem thử: dùng tên admin, kp13, btv hoặc ctv');
      if (a.khoa) throw new Error('Tài khoản đã bị khóa');
      const t = id('tok');
      const s = { id: a.id, username: a.tenDangNhap, role: a.vaiTro, hoTen: a.hoTen, chucVu: a.chucVu || '', unitId: a.unitId || '', doiMatKhau: false };
      sessionStorage.setItem('demo_s_' + t, JSON.stringify(s));
      return { token: t, user: s };
    },
    me: (b) => ({ user: sess(b.token) }),
    logout: (b) => { sessionStorage.removeItem('demo_s_' + b.token); return {}; },
    changePassword: (b) => { sess(b.token); if (!b.newPassword || b.newPassword.length < 8) throw new Error('Mật khẩu mới phải có ít nhất 8 ký tự, gồm cả chữ và số'); return {}; },
    list: (b) => { const s = sess(b.token); if (!canRead(s, b.collection)) throw new Error('Không có quyền'); return { items: list(s, b.collection) }; },
    bundle: (b) => { const s = sess(b.token); const out = {}; Object.keys(load()).forEach((n) => { if (n === 'NhatKy' && s.role !== 'admin') return; if (canRead(s, n)) out[n] = list(s, n); }); return { data: out }; },
    save(b) {
      const s = sess(b.token); const n = b.collection; const r = RULES[n] || {}; const rec = Object.assign({}, b.record);
      const all = load(); all[n] = all[n] || [];
      if (s.role !== 'admin' && !(r.write || []).includes(s.role)) throw new Error('Tài khoản không có quyền chỉnh sửa mục này');
      const ex = rec.id ? all[n].find((x) => x.id === rec.id) : null;
      if (s.role !== 'admin') {
        if (ex && r.unit && ex.unitId !== s.unitId) throw new Error('Chỉ được sửa dữ liệu của đơn vị mình');
        if (ex && r.own && ex.createdBy !== s.username) throw new Error('Chỉ được sửa bài do mình tạo');
        if (r.unit && s.role === 'coso') rec.unitId = s.unitId;
        if (n === 'TinBai') rec.trangThai = ex && ex.trangThai === 'da_dang' ? 'da_dang' : 'cho_duyet';
        if (n === 'ChamDiem') { delete rec.diemThamDinh; delete rec.xepLoai; delete rec.nhanXetThamDinh; }
        if (n === 'BaoCao') { delete rec.trangThaiDuyet; delete rec.nhanXet; }
      }
      let temp;
      if (n === 'TaiKhoan' && !ex) { if (all.TaiKhoan.some((a) => a.tenDangNhap === rec.tenDangNhap)) throw new Error('Tên đăng nhập đã tồn tại'); temp = 'LTxemthu1'; }
      const now = new Date().toISOString();
      const out = Object.assign(ex || { id: n === 'CauHinh' ? (rec.id || 'chung') : id(n.slice(0, 3).toLowerCase()), createdAt: now, createdBy: s.username }, rec, { updatedAt: now, updatedBy: s.username });
      if (ex) out.createdBy = ex.createdBy; else all[n].push(out);
      if (!ex && n === 'CauHinh' && !all[n].includes(out)) all[n].push(out);
      all.NhatKy.push({ id: id('log'), createdAt: now, createdBy: s.username, thaoTac: ex ? 'sua' : 'them', chiTiet: n + ' ' + (out.tieuDe || out.ten || out.hoTen || out.id) });
      save();
      return { item: temp ? Object.assign({}, out, { matKhauTam: temp }) : out };
    },
    remove(b) {
      const s = sess(b.token); const n = b.collection; const r = RULES[n] || {}; const all = load();
      const ex = (all[n] || []).find((x) => x.id === b.id); if (!ex) return {};
      if (s.role !== 'admin') {
        if (!(r.write || []).includes(s.role)) throw new Error('Tài khoản không có quyền xóa');
        if (r.unit && ex.unitId !== s.unitId) throw new Error('Chỉ được xóa dữ liệu của đơn vị mình');
        if (r.own && ex.createdBy !== s.username) throw new Error('Chỉ được xóa bài do mình tạo');
        if (n === 'TinBai' && ex.trangThai === 'da_dang') throw new Error('Bài đã đăng chỉ Thường trực được xóa');
      }
      all[n] = all[n].filter((x) => x.id !== b.id); save(); return {};
    },
    upload(b) { sess(b.token); return { url: 'data:' + b.mimeType + ';base64,' + b.data, name: b.name }; },
    vote(b) {
      const s = sess(b.token); const all = load(); const bq = all.BieuQuyet.find((x) => x.id === b.bieuQuyetId);
      if (!bq || bq.trangThai !== 'dang_mo') throw new Error('Phiên biểu quyết đã đóng');
      const ex = all.PhieuBau.find((p) => p.bieuQuyetId === bq.id && p.taiKhoanId === s.id);
      const p = { id: ex ? ex.id : id('pb'), bieuQuyetId: bq.id, taiKhoanId: s.id, hoTen: s.hoTen, luaChon: b.luaChon, yKien: b.yKien || '', createdAt: new Date().toISOString() };
      if (ex) Object.assign(ex, p); else all.PhieuBau.push(p);
      save(); return {};
    },
    resetPassword: (b) => { const s = sess(b.token); if (s.role !== 'admin') throw new Error('Không có quyền'); return { matKhauTam: 'LTxemthu1' }; },
    gopY: (b) => { const all = load(); all.GopY.push(Object.assign({ id: id('gop'), createdAt: new Date().toISOString(), trangThai: 'moi' }, b.record)); save(); return {}; },
    dangKy: (b) => { const all = load(); all.DangKy.push(Object.assign({ id: id('dan'), createdAt: new Date().toISOString(), trangThai: 'moi' }, b.record)); save(); return {}; },
    askAssistant: () => ({ answer: null }),
    createAttendanceForm: () => { throw new Error('Tạo Google Form điểm danh chỉ hoạt động khi đã kết nối máy chủ Google'); },
    syncAttendance: () => { throw new Error('Chỉ hoạt động khi đã kết nối máy chủ Google'); },
    sendTestReminder: () => { throw new Error('Gửi email nhắc việc chỉ hoạt động khi đã kết nối máy chủ Google'); }
  };

  window.LT_DEMO = {
    async handle(body) {
      await wait(120);
      const fn = H[body.action];
      if (!fn) return { ok: false, error: 'Thao tác không tồn tại' };
      try { const r = fn(body) || {}; r.ok = true; return JSON.parse(JSON.stringify(r)); } catch (e) { return { ok: false, error: e.message }; }
    },
    reset() { localStorage.removeItem(KEY); db = null; }
  };
})();
