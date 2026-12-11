/* Các trang công khai. */
(function () {
  const { esc, safeUrl, num, fmtNum, host, prose, icon } = LT;
  const S = () => window.LT_SCHEMA;
  const canEdit = (name) => LT.isAdmin() || (name === 'TinBai' && LT.is('ctv', 'coso'));
  const addBtn = (name, label) => canEdit(name) ? `<button type="button" class="btn sm" data-add="${name}">${icon('plus', 14)} ${esc(label || 'Thêm')}</button>` : '';
  const editBtn = (name, id) => LT.isAdmin() ? `<button type="button" class="btn ghost sm" data-edit="${name}" data-id="${esc(id)}" aria-label="Sửa">${icon('edit', 14)}</button>` : '';
  const img = (url, cls, alt = '', extra = '') => url ? `<img class="${cls}" src="${esc(safeUrl(url))}" alt="${esc(alt)}" loading="lazy" ${extra}>` : `<div class="${cls} ph-empty" aria-hidden="true">${icon('news', 22)}</div>`;
  const firstImg = (r) => r.anhBia || r.anh && (Array.isArray(r.anh) ? r.anh[0] : r.anh) || (Array.isArray(r.anhKhac) && r.anhKhac[0]) || '';

  // Nút Thêm / Sửa trên trang công khai (chỉ quản trị)
  LT.wireEditButtons = function (root) {
    root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => LT.editRecord(b.dataset.add, null, LT.rerender, { preset: b.dataset.preset ? JSON.parse(b.dataset.preset) : {} })));
    root.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); LT.editRecord(b.dataset.edit, LT.find(b.dataset.edit, b.dataset.id), LT.rerender); }));
  };
  const after = () => LT.onAfter(LT.wireEditButtons);

  // ---------------- Số liệu tổng hợp ----------------
  LT.stats = function () {
    const dv = LT.data('DonVi');
    const sl = LT.cfg('soLieu') || {};
    const tk = LT.pub.thongKe || {};
    const cnt = (loai) => dv.filter((u) => u.loai === loai).length;
    const sum = (k) => dv.reduce((a, u) => a + num(u[k]), 0);
    const pick = (manual, ...alts) => (manual !== undefined && manual !== '' && manual !== null ? num(manual) : alts.find((x) => x > 0) || 0);
    return {
      coSoDoan: pick(sl.coSoDoan, cnt('doan_co_so')),
      chiDoan: pick(sl.chiDoan, cnt('chi_doan')),
      lienDoi: pick(sl.lienDoi, cnt('lien_doi')),
      chiDoi: pick(sl.chiDoi, cnt('chi_doi')),
      chiHoi: pick(sl.chiHoi, cnt('chi_hoi')),
      clb: pick(sl.clb, cnt('clb')),
      doanVien: pick(sl.doanVien, sum('soDoanVien'), tk.doanVien),
      hoiVien: pick(sl.hoiVien, sum('soHoiVien'), tk.hoiVien),
      doiVien: pick(sl.doiVien, sum('soDoiVien'), tk.doiVien),
      congTrinh: LT.data('BanDo').filter((b) => b.loai === 'cong_trinh').length,
      diemBanDo: LT.data('BanDo').length
    };
  };

  LT.campaignStats = function (c) {
    const hd = LT.data('HoatDong').filter((h) => h.chienDichId === c.id);
    const luot = hd.reduce((a, h) => a + num(h.soLuotDVTN), 0);
    const thuHuong = hd.reduce((a, h) => a + num(h.soLuotThuHuong), 0);
    const parts = [];
    if (num(c.mucTieuHoatDong)) parts.push(Math.min(1, hd.length / num(c.mucTieuHoatDong)));
    if (num(c.mucTieuLuot)) parts.push(Math.min(1, luot / num(c.mucTieuLuot)));
    const pct = parts.length ? Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100) : null;
    return { soHD: hd.length, luot, thuHuong, pct, hd };
  };

  // ---------------- Bản đồ ----------------
  const MAP_COLORS = { cong_trinh: '#DC2626', co_so_doan: '#1D5FD1', lien_doi: '#EA580C', diem_sinh_hoat: '#16A34A', chien_dich: '#7C3AED', khac: '#475569' };
  LT.renderMap = function (el, points, opts = {}) {
    if (!window.L || !el) { if (el) el.innerHTML = '<div class="empty">Không tải được bản đồ. Kiểm tra kết nối mạng.</div>'; return null; }
    const conf = window.LT_CONFIG;
    const m = L.map(el, { scrollWheelZoom: false }).setView(conf.mapCenter, conf.mapZoom);
    const street = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© Esri' });
    (opts.sat ? sat : street).addTo(m);
    L.control.layers({ 'Đường phố': street, 'Ảnh vệ tinh': sat }, null, { position: 'topright' }).addTo(m);
    const markers = {};
    const bounds = [];
    points.filter((p) => p.toaDo && p.toaDo.lat).forEach((p) => {
      const color = MAP_COLORS[p.loai] || MAP_COLORS.khac;
      const ic = L.divIcon({ className: '', html: `<div class="mk" style="background:${color}"><i>•</i></div>`, iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28] });
      const mk = L.marker([p.toaDo.lat, p.toaDo.lng], { icon: ic, title: p.ten }).addTo(m);
      const gm = `https://www.google.com/maps/search/?api=1&query=${p.toaDo.lat},${p.toaDo.lng}`;
      mk.bindPopup(`<b>${esc(p.ten)}</b><br><small>${esc(banDoLabel(p.loai))}${p.diaChi ? ' · ' + esc(p.diaChi) : ''}</small>${p.moTa ? '<div style="margin-top:6px">' + esc(p.moTa) + '</div>' : ''}${p.anh ? `<img src="${esc(safeUrl(p.anh))}" alt="" style="width:100%;border-radius:8px;margin-top:6px">` : ''}<div style="margin-top:6px"><a href="${gm}" target="_blank" rel="noopener">Chỉ đường Google Maps</a></div>`);
      markers[p.id] = mk;
      bounds.push([p.toaDo.lat, p.toaDo.lng]);
    });
    if (bounds.length > 1) m.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
    else if (bounds.length === 1) m.setView(bounds[0], 16);
    m.on('click', () => m.scrollWheelZoom.enable());
    LT._map = m;
    setTimeout(() => m.invalidateSize(), 60);
    return { map: m, markers };
  };

  // ======================================================================
  // TỔNG QUAN
  // ======================================================================
  const VIEWS = {
    tong_ket: 'Tổng kết & Vinh danh Thi đua',
    vinh_danh: 'Góc Vinh danh',
    thuong_truc: 'Thường trực Đoàn phường',
    chien_dich: 'Chiến dịch trọng điểm',
    ban_do: 'Bản đồ Công trình'
  };
  LT.viewSel = 'tong_ket';

  function panel(view) {
    const nam = LT.cfg('namTongKet');
    if (view === 'tong_ket') {
      const xs = LT.data('XepLoai').filter((x) => String(x.nam) === String(nam) && x.xepLoai === 'xuat_sac');
      const tb = LT.cfg('thongBaoXepLoaiUrl');
      return `<section class="hero">
        <div class="hero-top"><span class="k">TỔNG KẾT NĂM ${esc(nam)} · ĐOÀN PHƯỜNG LONG TRƯỜNG</span>
          <h1>TỔNG KẾT CÔNG TÁC ĐOÀN ${esc(nam)} &amp; VINH DANH ĐƠN VỊ HOÀN THÀNH XUẤT SẮC NHIỆM VỤ</h1></div>
        <div class="gold">
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><h2>BẢNG VÀNG VINH DANH — ĐƠN VỊ HOÀN THÀNH XUẤT SẮC NHIỆM VỤ NĂM ${esc(nam)}</h2>${addBtn('XepLoai', 'Thêm đơn vị')}</div>
          <div class="sub">Theo Thông báo Kết luận Xếp loại Thi đua năm ${esc(nam)} · Tổng số: <b>${xs.length}</b> đơn vị xuất sắc</div>
          ${tb ? `<a class="btn sm" href="${esc(safeUrl(tb))}" target="_blank" rel="noopener" style="margin-bottom:14px">${icon('file', 14)} Xem Thông báo gốc</a>` : ''}
          <div style="display:flex;flex-direction:column;gap:10px">${xs.length ? xs.map((x, i) => `<div class="gold-i"><div style="display:flex;gap:14px;align-items:center"><span class="n">${pad(i + 1)}</span><span class="t">${esc(x.tenDonVi)}</span></div><div style="display:flex;gap:8px;align-items:center"><span class="bd">HOÀN THÀNH XUẤT SẮC NHIỆM VỤ</span>${editBtn('XepLoai', x.id)}</div></div>`).join('') : `<div class="empty" style="background:#fff">Chưa công bố kết quả xếp loại năm ${esc(nam)}.</div>`}</div>
        </div></section>`;
    }
    if (view === 'vinh_danh') return `<section class="card honor">${honorInner(true)}</section>`;
    if (view === 'thuong_truc') {
      const ns = LT.data('NhanSu').filter((n) => (n.nhom || []).includes('thuong_truc'));
      return `<section class="card"><div class="page-h" style="margin-bottom:14px"><div><h2>GIỚI THIỆU THƯỜNG TRỰC ĐOÀN PHƯỜNG LONG TRƯỜNG</h2><div class="desc" style="margin:2px 0 0">${ns.length} đồng chí</div></div>${addBtn('NhanSu', 'Thêm nhân sự')}</div>
        <div class="grid" style="--min:300px">${ns.length ? ns.map(personCard).join('') : '<div class="empty">Chưa cập nhật danh sách Thường trực.</div>'}</div></section>`;
    }
    if (view === 'chien_dich') {
      const c = LT.data('ChienDich').find((x) => x.noiBat) || LT.data('ChienDich').find((x) => x.trangThai === 'dang_dien_ra');
      if (!c) return `<section class="card"><div class="empty">Chưa chọn chiến dịch trọng điểm. ${LT.isAdmin() ? 'Đánh dấu "Chiến dịch trọng điểm" trong mục Chiến dịch.' : ''}</div></section>`;
      const pts = LT.data('BanDo').filter((b) => b.chienDichId === c.id);
      LT.onAfter((root) => { const el = root.querySelector('#cdMap'); if (el) LT.renderMap(el, pts); });
      return `<section class="hero"><div class="hero-top" style="background:linear-gradient(120deg,${esc(c.mau || '#DC2626')},#F97316)"><span class="k">CHIẾN DỊCH TRỌNG ĐIỂM</span><h1>${esc(c.ten)} — TUỔI TRẺ LONG TRƯỜNG CHUNG TAY VÌ CỘNG ĐỒNG</h1></div>
        <div class="row" style="padding:18px"><div style="flex:2 1 420px"><div id="cdMap" class="map sm"></div></div>
        <div style="flex:1 1 280px" class="map-side">${pts.length ? pts.map((p) => `<div class="mp"><b>${esc(p.ten)}</b><small class="muted">${esc(p.diaChi || '')}</small></div>`).join('') : '<div class="empty">Chưa có địa điểm của chiến dịch.</div>'}
        <a class="btn" href="#/chien-dich/${esc(c.id)}">Xem chiến dịch</a></div></div></section>`;
    }
    if (view === 'ban_do') {
      const pts = LT.data('BanDo');
      LT.onAfter((root) => { const el = root.querySelector('#ovMap'); if (el) LT.renderMap(el, pts); });
      return `<section class="hero"><div class="hero-top" style="background:linear-gradient(120deg,#0E7C66,#16A34A)"><span class="k">CHUYỂN ĐỔI SỐ CỘNG ĐỒNG · PHƯỜNG LONG TRƯỜNG</span><h1>BẢN ĐỒ SỐ CÔNG TRÌNH THANH NIÊN &amp; MẠNG LƯỚI CƠ SỞ ĐOÀN – ĐỘI PHƯỜNG LONG TRƯỜNG</h1></div>
        <div style="padding:18px"><div id="ovMap" class="map sm"></div><div style="margin-top:12px"><a class="btn" href="#/ban-do">Mở Bản đồ số đầy đủ (${pts.length} địa điểm)</a></div></div></section>`;
    }
    return '';
  }

  function honorInner(withTitle) {
    const f = LT._honorFilter || 'all';
    const all = LT.data('VinhDanh');
    const xs = f === 'all' ? all : all.filter((v) => v.loai === f);
    return `${withTitle ? `<div style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap"><div style="display:flex;gap:12px"><span style="width:36px;height:36px;flex:none;border-radius:10px;background:var(--orange);display:flex;align-items:center;justify-content:center;color:#fff">${icon('star', 18)}</span><div><h2>GÓC VINH DANH</h2><div class="desc" style="margin:2px 0 0">Tôn vinh Cán bộ Đoàn – Đội tiêu biểu, Thanh niên tiên tiến &amp; Công trình thanh niên nổi bật</div></div></div>${addBtn('VinhDanh', 'Thêm')}</div>` : ''}
      <div class="pills" style="margin:14px 0" role="tablist">${[['all', 'Tất cả'], ['guong_mat', 'Gương mặt tiêu biểu'], ['cong_trinh', 'Công trình tiêu biểu']].map(([k, l]) => `<button type="button" class="pill ${f === k ? 'on' : ''}" data-honor="${k}" role="tab" aria-selected="${f === k}">${l}</button>`).join('')}<a class="pill" href="#/thi-dua">Xếp loại thi đua</a></div>
      <div class="grid" style="--min:280px">${xs.length ? xs.map((v) => `<div class="hcard">${v.anh ? `<img class="ph" src="${esc(safeUrl(v.anh))}" alt="" data-zoom="${esc(safeUrl(v.anh))}" loading="lazy">` : `<div class="ph ph-empty">${icon('star', 22)}</div>`}<div style="min-width:0;flex:1"><span class="tag o">${esc(v.danhHieu || 'Tiêu biểu')} ${esc(v.nam || '')}</span><div style="font-weight:800;font-size:15px;margin-top:6px">${esc(v.ten)}</div>${v.donVi ? `<div class="small" style="font-weight:600;color:#B45309">${esc(v.donVi)}</div>` : ''}${v.thanhTich ? `<div class="small muted" style="margin-top:6px;white-space:pre-line">${esc(v.thanhTich)}</div>` : ''}</div>${editBtn('VinhDanh', v.id)}</div>`).join('') : '<div class="empty">Chưa có nội dung vinh danh.</div>'}</div>`;
  }

  function personCard(n) {
    return `<div class="person">${n.anh ? `<img class="av" src="${esc(safeUrl(n.anh))}" alt="Ảnh ${esc(n.hoTen)}" loading="lazy">` : `<div class="av ph-empty">${icon('users', 26)}</div>`}
      <div style="min-width:0;flex:1"><div style="display:flex;justify-content:space-between;gap:8px"><h3>${esc(n.hoTen)}</h3>${editBtn('NhanSu', n.id)}</div><div class="cv">${esc(n.chucVu)}</div>
      <div class="ct">${n.soDienThoai ? `<a href="tel:${esc(String(n.soDienThoai).replace(/\s/g, ''))}">📞 ${esc(n.soDienThoai)}</a>` : ''}${n.email ? `<a href="mailto:${esc(n.email)}">✉ ${esc(n.email)}</a>` : ''}${n.facebook && safeUrl(n.facebook) ? `<a href="${esc(safeUrl(n.facebook))}" target="_blank" rel="noopener">Facebook</a>` : ''}</div>
      ${n.mangPhuTrach ? `<div class="pt">${esc(n.mangPhuTrach)}</div>` : ''}</div></div>`;
  }
  LT.personCard = personCard;

  function overview() {
    const st = LT.stats();
    const chips = (LT.cfg('cheDoTheoDoi') || []).filter((k) => VIEWS[k]);
    if (!chips.includes(LT.viewSel)) LT.viewSel = chips[0] || 'tong_ket';
    const ticker = LT.cfg('tinChay') || (() => {
      const t = today();
      const l = LT.data('LichCongTac').filter((x) => x.ngay >= t).sort((a, b) => (a.ngay + (a.gioBatDau || '')).localeCompare(b.ngay + (b.gioBatDau || '')))[0];
      return l ? `Lịch ${fmtDate(l.ngay)}: ${l.tieuDe}${l.gioBatDau ? ' — ' + l.gioBatDau : ''}${l.diaDiem ? ' tại ' + l.diaDiem : ''}` : 'Chào mừng đến với Cổng thông tin Tuổi trẻ phường Long Trường';
    })();
    const d = new Date();

    // Chỉ tiêu
    const nam = String(LT.cfg('namTongKet'));
    const ct = LT.data('ChiTieu').filter((c) => !c.nam || String(c.nam) === nam);
    const pcts = ct.map((c) => (num(c.mucTieu) ? Math.min(100, (num(c.ketQua) / num(c.mucTieu)) * 100) : 0));
    const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;

    // Khối
    const dv = LT.data('DonVi');
    const khoi = window.LT_OPTS.KHOI.filter((k) => k.v !== 'khac').map((k, i) => {
      const us = dv.filter((u) => u.khoi === k.v);
      const isDoi = k.v === 'lien_doi';
      return { l: k.l, n: us.length, s: us.reduce((a, u) => a + num(isDoi ? u.soDoiVien : u.soDoanVien), 0), unit: isDoi ? 'đội viên' : 'ĐV', c: ['#1D5FD1', '#16A34A', '#F59E0B', '#7C3AED'][i] };
    });

    // Chiến dịch
    const cds = LT.data('ChienDich');

    // Công trình
    const ctr = LT.data('BanDo').filter((b) => b.loai === 'cong_trinh' || b.loai === 'diem_sinh_hoat').slice(0, 6);

    // Hoạt động mới
    const feedF = LT._feedF || 'all';
    const feed = [
      ...LT.data('HoatDong').map((h) => ({ k: 'hd', tag: '<span class="tag g">Hoạt động</span>', t: h.ten, s: [h.diaDiem, unitName(h.unitId)].filter(Boolean).join(' · '), d: h.ngay || h.createdAt })),
      ...LT.data('LichCongTac').map((l) => ({ k: 'lich', tag: '<span class="tag">Lịch công tác</span>', t: l.tieuDe, s: [l.gioBatDau, l.diaDiem].filter(Boolean).join(' · '), d: l.ngay })),
      ...LT.data('TinBai').map((t) => ({ k: 'tin', tag: '<span class="tag o">Tin bài</span>', t: t.tieuDe, s: t.donVi || '', d: t.ngayDang || t.createdAt, href: '#/tin/' + t.id }))
    ].filter((x) => feedF === 'all' || x.k === feedF).sort((a, b) => String(b.d).localeCompare(String(a.d))).slice(0, 6);

    // Tin
    const mediaTab = LT._mediaTab || 'tin';
    const tins = LT.data('TinBai').sort((a, b) => (b.noiBat === true) - (a.noiBat === true) || String(b.ngayDang).localeCompare(String(a.ngayDang))).slice(0, 4);
    const fp = LT.cfg('fanpage');

    const links = LT.data('LienKet');

    LT.onAfter((root) => {
      root.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => { LT.viewSel = b.dataset.view; LT.rerender(); }));
      root.querySelectorAll('[data-honor]').forEach((b) => (b.onclick = () => { LT._honorFilter = b.dataset.honor; LT.rerender(); }));
      root.querySelectorAll('[data-feed]').forEach((b) => (b.onclick = () => { LT._feedF = b.dataset.feed; LT.rerender(); }));
      root.querySelectorAll('[data-media]').forEach((b) => (b.onclick = () => { LT._mediaTab = b.dataset.media; LT.rerender(); }));
    });
    after();

    return `
      <div class="card views" style="padding:14px 16px">
        <div class="lbl">Chọn giao diện theo dõi:</div>
        <div class="pills" role="tablist">${chips.map((k) => `<button type="button" class="pill ${LT.viewSel === k ? 'on' : ''}" data-view="${k}" role="tab" aria-selected="${LT.viewSel === k}">${esc(k === 'tong_ket' ? VIEWS[k] + ' ' + LT.cfg('namTongKet') : VIEWS[k])}</button>`).join('')}</div>
      </div>

      ${panel(LT.viewSel)}

      <section class="card intro">
        <div style="min-width:0;flex:1 1 420px">
          <span class="k">ĐOÀN TNCS HỒ CHÍ MINH PHƯỜNG LONG TRƯỜNG – TP. HỒ CHÍ MINH</span>
          <div class="small muted" style="margin-top:10px">Cổng thông tin công khai &amp; điều hành trực tuyến</div>
          <h2>Tổng quan Tuổi trẻ phường Long Trường</h2>
          <div class="small muted">Công khai số liệu Đoàn – Hội – Đội, hoạt động và công trình thanh niên</div>
          <div class="motto">${esc(LT.cfg('phuongCham'))}</div>
        </div>
        <a class="btn ghost" href="#/lich">${icon('calendar', 16)} Xem Lịch công tác</a>
      </section>

      <div class="ticker"><span class="k">TIN NỔI BẬT</span><div class="m"><span>${esc(ticker)}</span></div><span class="d">${LT.dow[d.getDay()]}, ngày ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}</span></div>

      <div class="grid" style="--min:220px;gap:12px">
        <a class="quick" href="#/lich"><span class="ic" style="background:#E6EFFF;color:var(--blue)">${icon('calendar', 20)}</span><span><b>Lịch công tác tuần</b><small>Theo dõi hoạt động toàn phường</small></span></a>
        <a class="quick" href="#/ban-do"><span class="ic" style="background:var(--greenSoft);color:var(--green)">${icon('pin', 20)}</span><span><b>Bản đồ số Tuổi trẻ</b><small>Công trình thanh niên &amp; cơ sở</small></span></a>
        <a class="quick" href="#/van-ban"><span class="ic" style="background:var(--orangeSoft);color:#B45309">${icon('file', 20)}</span><span><b>Kho Văn bản công khai</b><small>Biểu mẫu, kế hoạch &amp; thông báo</small></span></a>
      </div>

      <div class="grid" style="--min:260px">
        ${statCard('ĐOÀN CƠ SỞ &amp; CHI ĐOÀN', st.coSoDoan + st.chiDoan, `${st.coSoDoan} Đoàn cơ sở · ${st.chiDoan} Chi đoàn trực thuộc`, 'linear-gradient(135deg,#1D5FD1,#4F8DF5)', '#1D5FD1', 'users')}
        ${statCard('LIÊN ĐỘI &amp; CHI ĐỘI', st.lienDoi + st.chiDoi, `${st.lienDoi} Liên đội · ${st.chiDoi} Chi đội`, 'linear-gradient(135deg,#0E9F9A,#38C6C0)', '#0E8A86', 'flag')}
        ${statCard('ĐOÀN VIÊN – HỘI VIÊN – ĐỘI VIÊN', st.doanVien + st.hoiVien + st.doiVien, `${fmtNum(st.doanVien)} Đoàn viên · ${fmtNum(st.hoiVien)} Hội viên · ${fmtNum(st.doiVien)} Đội viên`, 'linear-gradient(135deg,#15803D,#34C46F)', '#15803D', 'users')}
        ${statCard('CHI HỘI &amp; CLB TRỰC THUỘC', st.chiHoi + st.clb, `${st.chiHoi} Chi hội · ${st.clb} CLB / Đội / Nhóm`, 'linear-gradient(135deg,#6D28D9,#9F67FA)', '#6D28D9', 'star')}
        ${statCard('CÔNG TRÌNH &amp; BẢN ĐỒ SỐ', st.diemBanDo, `${st.congTrinh} Công trình thanh niên · ${st.diemBanDo} địa điểm`, 'linear-gradient(135deg,#EA580C,#FB923C)', '#C2410C', 'pin')}
      </div>

      ${LT.viewSel !== 'vinh_danh' ? `<section class="card honor">${honorInner(true)}</section>` : ''}

      <div class="row">
        <section class="card">
          <div style="display:flex;justify-content:space-between;gap:10px"><h2>BỘ CHỈ TIÊU CÔNG TÁC ĐOÀN</h2>${addBtn('ChiTieu', 'Thêm')}</div>
          <div class="desc">Tiến độ hoàn thành các chỉ tiêu trọng tâm năm ${esc(nam)}</div>
          ${ct.length ? `<div style="display:flex;gap:18px;align-items:center;margin-bottom:16px;flex-wrap:wrap">
            <div class="donut" style="background:conic-gradient(var(--blue) ${avg * 3.6}deg,#E6EDF8 0deg)" role="img" aria-label="Trung bình hoàn thành ${avg}%"><div><b>${avg}%</b><small>TB hoàn thành</small></div></div>
            <div style="display:flex;flex-direction:column;gap:10px;flex:1;min-width:200px">${ct.map((c) => `<div class="kv"><span><span style="color:${esc(c.mau || '#1D5FD1')}">●</span> ${esc(c.ten)} ${editBtn('ChiTieu', c.id)}</span><b>${fmtNum(c.ketQua || 0)}/${fmtNum(c.mucTieu)}</b></div>`).join('')}</div>
          </div>` : '<div class="empty" style="margin-bottom:14px">Chưa nhập bộ chỉ tiêu năm.</div>'}
          <a class="btn sm" href="#/thi-dua">Xem chi tiết →</a>
        </section>
        <section class="card">
          <h2>ĐÁNH GIÁ THI ĐUA &amp; KHỐI ĐƠN VỊ</h2>
          <div class="desc">Quy mô lực lượng theo từng khối trực thuộc</div>
          <div style="display:flex;flex-direction:column;gap:12px">${khoi.map((k) => `<div class="kv"><span><span style="color:${k.c}">●</span> ${esc(k.l)} (${k.n} đơn vị)</span><b>${fmtNum(k.s)} ${k.unit}</b></div>`).join('')}</div>
          <a class="btn o sm" href="#/to-chuc" style="margin-top:18px">Xem đơn vị →</a>
        </section>
      </div>

      <section class="card">
        <h2>TIẾN ĐỘ THỰC HIỆN THEO CHIẾN DỊCH</h2>
        <div class="desc">Tỷ lệ hoàn thành = trung bình tỷ lệ hoàn thành các chỉ tiêu có mục tiêu (số hoạt động, lượt đoàn viên thanh niên)</div>
        ${cds.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Chiến dịch</th><th class="n">Hoạt động</th><th class="n">Lượt ĐVTN</th><th class="n">Lượt thụ hưởng</th><th>Hoàn thành</th></tr></thead><tbody>
          ${cds.map((c) => { const s = LT.campaignStats(c); return `<tr><td style="font-weight:600"><a href="#/chien-dich/${esc(c.id)}" style="color:var(--ink)"><span style="color:${esc(c.mau || '#1D5FD1')}">●</span> ${esc(c.ten)}</a></td><td class="n"><b>${s.soHD}</b></td><td class="n">${fmtNum(s.luot)}</td><td class="n">${fmtNum(s.thuHuong)}</td><td>${s.pct === null ? '<span class="muted small">Chưa đặt chỉ tiêu</span>' : `<div style="display:flex;gap:8px;align-items:center"><div class="bar" style="width:110px"><i style="width:${s.pct}%;background:${esc(c.mau || '#1D5FD1')}"></i></div><b class="small">${s.pct}%</b></div>`}</td></tr>`; }).join('')}
        </tbody></table></div>` : '<div class="empty">Chưa có chiến dịch.</div>'}
      </section>

      <div class="row">
        <section class="card">
          <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:10px"><h2>CÔNG TRÌNH THANH NIÊN &amp; ĐỊA ĐIỂM HOẠT ĐỘNG TIÊU BIỂU</h2>${addBtn('BanDo', 'Thêm')}</div>
          ${ctr.length ? ctr.map((p) => `<div class="li"><div><div style="font-weight:800;font-size:13px;text-transform:uppercase">${esc(p.ten)}</div><span class="tag">${esc(banDoLabel(p.loai))}</span> <span class="small muted">${esc(p.diaChi || '')}</span></div><a class="btn ghost sm" href="#/ban-do?p=${esc(p.id)}" style="white-space:nowrap">Xem Map</a></div>`).join('') : '<div class="empty">Chưa có công trình trên bản đồ.</div>'}
        </section>
        <section class="card">
          <h2 style="margin-bottom:12px">HOẠT ĐỘNG MỚI CẬP NHẬT</h2>
          <div class="pills" style="margin-bottom:12px">${[['all', 'Tất cả'], ['hd', 'Hoạt động'], ['lich', 'Lịch'], ['tin', 'Tin bài']].map(([k, l]) => `<button type="button" class="pill ${feedF === k ? 'on' : ''}" data-feed="${k}">${l}</button>`).join('')}</div>
          <div style="display:flex;flex-direction:column;gap:10px">${feed.length ? feed.map((x) => `<${x.href ? `a href="${x.href}"` : 'div'} class="feed" style="color:var(--ink)">${x.tag}<div class="t">${esc(x.t)}<small>${esc(x.s)}</small></div><span class="small muted">${esc(fmtDate(String(x.d).slice(0, 10)))}</span></${x.href ? 'a' : 'div'}>`).join('') : '<div class="empty">Chưa có hoạt động.</div>'}</div>
        </section>
      </div>

      <section class="card">
        <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap"><h2>TRUYỀN THÔNG TUỔI TRẺ LONG TRƯỜNG</h2>${addBtn('TinBai', 'Viết tin')}</div>
        <div class="pills" style="margin-bottom:12px"><button type="button" class="pill ${mediaTab === 'tin' ? 'on' : ''}" data-media="tin">Tin bài hoạt động (${LT.data('TinBai').length})</button><button type="button" class="pill ${mediaTab === 'fb' ? 'on' : ''}" data-media="fb">Fanpage Tuổi trẻ Long Trường</button></div>
        <a class="btn sm" href="${esc(safeUrl(fp))}" target="_blank" rel="noopener" style="margin-bottom:16px">${icon('ext', 14)} Mở Fanpage</a>
        ${mediaTab === 'fb' ? `<div style="max-width:520px"><iframe title="Fanpage Đoàn phường Long Trường" src="https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(fp)}&tabs=timeline&width=500&height=600&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false" width="100%" height="600" style="border:none;overflow:hidden;border-radius:12px" loading="lazy" allow="encrypted-media"></iframe></div>`
          : `<div class="grid" style="--min:240px">${tins.length ? tins.map(newsCard).join('') : '<div class="empty">Chưa có tin bài.</div>'}</div>${tins.length ? '<div style="margin-top:14px"><a class="lnk" href="#/tin">Xem tất cả tin bài →</a></div>' : ''}`}
      </section>

      <section class="card">
        <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:14px"><h2>LIÊN KẾT WEBSITE HỆ THỐNG ĐOÀN</h2>${addBtn('LienKet', 'Thêm')}</div>
        <div class="grid links" style="--min:260px">${links.map((l) => `<a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener"><span class="fav"><img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(host(l.url))}&sz=64" alt="" loading="lazy" onerror="this.remove()"></span><span style="min-width:0;flex:1"><b>${esc(l.ten)}</b><small>${esc(host(l.url))} ↗</small></span>${editBtn('LienKet', l.id)}</a>`).join('')}</div>
      </section>`;
  }

  function statCard(label, value, sub, bg, color, ic) {
    return `<div class="stat"><span class="ic" style="background:${bg}">${icon(ic, 24)}</span><div><div class="l">${label}</div><div class="v" style="color:${color}">${fmtNum(value)}</div><div class="s">${esc(sub)}</div></div></div>`;
  }

  function newsCard(t) {
    return `<a class="news" href="#/tin/${esc(t.id)}">${img(t.anhBia || (t.anhKhac || [])[0], 'im', '')}<div class="b"><div>${t.noiBat ? '<span class="tag r">Nổi bật</span> ' : ''}${t.donVi ? `<span class="tag">${esc(t.donVi)}</span>` : ''} <span class="small muted">${esc(fmtDate(t.ngayDang))}</span></div><h3>${esc(t.tieuDe)}</h3>${t.tomTat ? `<p>${esc(t.tomTat)}</p>` : ''}<span class="lnk" style="margin-top:auto">Đọc tin bài →</span></div></a>`;
  }
  LT.newsCard = newsCard;

  LT.route('', overview);

  // ======================================================================
  // LỊCH CÔNG TÁC
  // ======================================================================
  LT.calCursor = null; LT.calMode = 'week';
  LT.route('lich', () => {
    const base = LT.calCursor ? new Date(LT.calCursor) : new Date();
    base.setHours(0, 0, 0, 0);
    const ymd = (x) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    const t = today();
    const items = LT.data('LichCongTac');
    const byDay = (s) => items.filter((l) => l.ngay === s).sort((a, b) => String(a.gioBatDau || '').localeCompare(String(b.gioBatDau || '')));
    let title, body;
    if (LT.calMode === 'week') {
      const mon = new Date(base); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
      const days = [...Array(7)].map((_, i) => { const x = new Date(mon); x.setDate(x.getDate() + i); return x; });
      title = `Tuần: ${fmtDate(ymd(days[0]))} – ${fmtDate(ymd(days[6]))}`;
      body = `<div class="cal-week">${days.map((x) => { const s = ymd(x); const ev = byDay(s); return `<div class="day ${s === t ? 'today' : ''}"><div class="day-h"><span>${LT.dow[x.getDay()]}</span><span>${pad(x.getDate())}/${pad(x.getMonth() + 1)}</span></div><div class="day-b">${ev.length ? ev.map(evItem).join('') : '<span class="muted small">Trống lịch</span>'}</div></div>`; }).join('')}</div>`;
    } else {
      const first = new Date(base.getFullYear(), base.getMonth(), 1);
      const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
      title = `Tháng ${base.getMonth() + 1}/${base.getFullYear()}`;
      const cells = [...Array(42)].map((_, i) => { const x = new Date(start); x.setDate(x.getDate() + i); return x; });
      body = `<div class="cal-month">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((h) => `<div class="h">${h}</div>`).join('')}${cells.map((x) => { const s = ymd(x); const ev = byDay(s); return `<div class="c ${x.getMonth() !== base.getMonth() ? 'o' : ''} ${s === t ? 't' : ''} ${ev.length ? 'has' : ''}"><div class="dn">${x.getDate()}</div>${ev.map((e) => `<div class="e" data-ev="${esc(e.id)}" title="${esc(e.tieuDe)}">${esc(e.gioBatDau || '')} ${esc(e.tieuDe)}</div>`).join('')}</div>`; }).join('')}</div>`;
    }
    const upcoming = items.filter((l) => l.ngay >= t).sort((a, b) => (a.ngay + (a.gioBatDau || '')).localeCompare(b.ngay + (b.gioBatDau || ''))).slice(0, 8);
    LT.onAfter((root) => {
      const shift = (n) => { const x = new Date(base); if (LT.calMode === 'week') x.setDate(x.getDate() + 7 * n); else x.setMonth(x.getMonth() + n); LT.calCursor = x.toISOString(); LT.rerender(); };
      root.querySelector('#calPrev').onclick = () => shift(-1);
      root.querySelector('#calNext').onclick = () => shift(1);
      root.querySelector('#calToday').onclick = () => { LT.calCursor = null; LT.rerender(); };
      root.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { LT.calMode = b.dataset.mode; LT.rerender(); }));
      root.querySelectorAll('[data-ev]').forEach((b) => (b.onclick = () => showEvent(b.dataset.ev)));
    });
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 1. Bàn làm việc › <b>Lịch công tác</b></div>
      <div class="card" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">
        <div class="pills"><button type="button" class="pill" id="calPrev">← Trước</button><button type="button" class="pill on" id="calToday">Hôm nay</button><button type="button" class="pill" id="calNext">Sau →</button>
        <button type="button" class="pill ${LT.calMode === 'week' ? 'on' : ''}" data-mode="week">Theo tuần</button><button type="button" class="pill ${LT.calMode === 'month' ? 'on' : ''}" data-mode="month">Theo tháng</button></div>
        <div style="font-weight:800">${title}</div>${addBtn('LichCongTac', 'Thêm lịch')}
      </div>
      ${body}
      <section class="card"><h2>LỊCH SẮP TỚI</h2><div class="desc">Các hoạt động, cuộc họp sắp diễn ra</div>
        ${upcoming.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ngày</th><th>Giờ</th><th>Nội dung</th><th>Địa điểm</th><th>Chủ trì / Thành phần</th></tr></thead><tbody>${upcoming.map((l) => `<tr><td style="white-space:nowrap"><b>${LT.dow[new Date(l.ngay).getDay()]}</b><br>${fmtDate(l.ngay)}</td><td style="white-space:nowrap">${esc(l.gioBatDau || '')}${l.gioKetThuc ? ' – ' + esc(l.gioKetThuc) : ''}</td><td><b>${esc(l.tieuDe)}</b> ${editBtn('LichCongTac', l.id)}</td><td>${esc(l.diaDiem || '')}</td><td class="small">${esc([l.chuTri, l.thanhPhan].filter(Boolean).join(' · '))}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có lịch sắp tới.</div>'}
      </section>`;
  });
  function evItem(e) {
    const c = { hop: 'var(--blue)', hoat_dong: 'var(--green)', su_kien: 'var(--orange)' }[e.loai] || '#64748B';
    return `<button type="button" class="ev" data-ev="${esc(e.id)}" style="border-color:${c};background:none;border-top:0;border-right:0;border-bottom:0;text-align:left;cursor:pointer;padding:4px 0 4px 10px"><b>${esc(e.gioBatDau || '')} ${esc(e.tieuDe)}</b><small>${esc(e.diaDiem || '')}</small></button>`;
  }
  function showEvent(id) {
    const l = LT.find('LichCongTac', id); if (!l) return;
    const btns = [{ t: 'Đóng', cls: 'ghost', close: true }];
    if (LT.isAdmin()) btns.unshift({ t: 'Sửa', on: () => { LT.closeModal(); LT.editRecord('LichCongTac', l, LT.rerender); } });
    LT.modal(l.tieuDe, `<div style="display:flex;flex-direction:column;gap:8px;font-size:14px">
      <div>${icon('calendar', 16)} <b>${LT.dow[new Date(l.ngay).getDay()]}, ${fmtDate(l.ngay)}</b> ${esc(l.gioBatDau || '')}${l.gioKetThuc ? ' – ' + esc(l.gioKetThuc) : ''}</div>
      ${l.diaDiem ? `<div>${icon('pin', 16)} ${esc(l.diaDiem)}</div>` : ''}
      ${l.chuTri ? `<div><b>Chủ trì:</b> ${esc(l.chuTri)}</div>` : ''}
      ${l.thanhPhan ? `<div><b>Thành phần:</b> ${esc(l.thanhPhan)}</div>` : ''}
      ${l.ghiChu ? `<div class="muted">${esc(l.ghiChu)}</div>` : ''}</div>`, btns, 'sm');
  }

  // ======================================================================
  // TIN TỨC
  // ======================================================================
  LT.route('tin', () => {
    const q = (LT._tinQ || '').toLowerCase();
    let xs = LT.data('TinBai');
    if (q) xs = xs.filter((t) => (t.tieuDe + ' ' + (t.tomTat || '') + ' ' + (t.donVi || '')).toLowerCase().includes(q));
    LT.onAfter((root) => { const i = root.querySelector('#tinQ'); i.oninput = () => { LT._tinQ = i.value; clearTimeout(i._t); i._t = setTimeout(() => { LT.rerender(); setTimeout(() => { const n = document.getElementById('tinQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 300); }; });
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 3. Truyền thông › <b>Tin tức hoạt động</b></div>
      <div class="page-h"><div><h1>Tin tức hoạt động</h1><p>Hoạt động của Đoàn – Hội – Đội phường Long Trường</p></div><div class="toolbar"><input class="in" id="tinQ" type="search" placeholder="Tìm tin bài…" value="${esc(LT._tinQ || '')}" aria-label="Tìm tin bài">${addBtn('TinBai', 'Viết tin')}</div></div>
      <div class="grid" style="--min:260px">${xs.length ? xs.map(newsCard).join('') : '<div class="empty">Không có tin bài phù hợp.</div>'}</div>`;
  });

  LT.route('tin/:id', (id) => {
    const t = LT.find('TinBai', id);
    if (!t) return '<div class="card"><h2>Không tìm thấy tin bài</h2><p><a href="#/tin">Về danh sách tin</a></p></div>';
    document.title = t.tieuDe + ' — Tuổi trẻ Long Trường';
    LT.onAfter(() => window.addEventListener('hashchange', () => (document.title = 'Cổng thông tin Tuổi trẻ phường Long Trường - TP. Hồ Chí Minh'), { once: true }));
    const others = LT.data('TinBai').filter((x) => x.id !== t.id).slice(0, 3);
    const mine = LT.isAdmin() || (LT.is('ctv', 'coso') && t.createdBy === LT.user().username);
    LT.onAfter((root) => { const b = root.querySelector('#tinEdit'); if (b) b.onclick = () => LT.editRecord('TinBai', t, () => LT.rerender()); });
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › <a href="#/tin">Tin tức</a> › <b>${esc(t.tieuDe.slice(0, 60))}</b></div>
      <article class="card article" style="margin:0 auto;width:100%">
        <h1>${esc(t.tieuDe)}</h1>
        <div class="meta">${esc([t.donVi, fmtDate(t.ngayDang)].filter(Boolean).join(' · '))} ${mine ? '<button type="button" class="btn ghost sm" id="tinEdit">' + icon('edit', 14) + ' Sửa bài</button>' : ''}</div>
        ${t.anhBia ? `<img class="cover" src="${esc(safeUrl(t.anhBia))}" alt="" data-zoom="${esc(safeUrl(t.anhBia))}">` : ''}
        ${t.tomTat ? `<p style="font-weight:700;font-size:16.5px;line-height:1.6">${esc(t.tomTat)}</p>` : ''}
        <div class="prose">${prose(t.noiDung)}</div>
        ${(t.anhKhac || []).length ? `<div class="gallery">${t.anhKhac.map((u) => `<img src="${esc(safeUrl(u))}" alt="" loading="lazy" data-zoom="${esc(safeUrl(u))}">`).join('')}</div>` : ''}
        ${t.linkGoc && safeUrl(t.linkGoc) ? `<p style="margin-top:16px"><a href="${esc(safeUrl(t.linkGoc))}" target="_blank" rel="noopener">${icon('ext', 14)} Xem bài gốc</a></p>` : ''}
      </article>
      ${others.length ? `<section class="card"><h2 style="margin-bottom:14px">TIN KHÁC</h2><div class="grid" style="--min:240px">${others.map(newsCard).join('')}</div></section>` : ''}`;
  });

  // ======================================================================
  // TỔ CHỨC BỘ MÁY
  // ======================================================================
  LT.route('to-chuc', () => {
    const tab = LT._orgTab || 'thuong_truc';
    const tabs = [...window.LT_OPTS.NHOM_NS.map((o) => [o.v, o.l]), ['don_vi', 'Đơn vị trực thuộc']];
    let body;
    if (tab === 'don_vi') {
      const dv = LT.data('DonVi');
      body = window.LT_OPTS.KHOI.map((k) => {
        const us = dv.filter((u) => (u.khoi || 'khac') === k.v);
        if (!us.length) return '';
        return `<section class="card"><h2 style="margin-bottom:12px">${esc(k.l)} <span class="tag gr">${us.length} đơn vị</span></h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Đơn vị</th><th>Loại</th><th>Bí thư / Phụ trách</th><th class="n">Đoàn viên</th><th class="n">Hội viên</th><th class="n">Đội viên</th></tr></thead><tbody>${us.map((u) => `<tr><td><b>${esc(u.ten)}</b> ${editBtn('DonVi', u.id)}${u.diaChi ? `<br><small class="muted">${esc(u.diaChi)}</small>` : ''}</td><td>${esc(optLabel(window.LT_OPTS.LOAI_DON_VI, u.loai))}</td><td>${esc(u.biThu || '')}${u.soDienThoai ? `<br><small><a href="tel:${esc(u.soDienThoai)}">${esc(u.soDienThoai)}</a></small>` : ''}</td><td class="n">${u.soDoanVien ? fmtNum(u.soDoanVien) : '—'}</td><td class="n">${u.soHoiVien ? fmtNum(u.soHoiVien) : '—'}</td><td class="n">${u.soDoiVien ? fmtNum(u.soDoiVien) : '—'}</td></tr>`).join('')}</tbody></table></div></section>`;
      }).join('') || '<div class="empty">Chưa nhập đơn vị trực thuộc.</div>';
    } else {
      const ns = LT.data('NhanSu').filter((n) => (n.nhom || []).includes(tab));
      body = `<div class="grid" style="--min:320px">${ns.length ? ns.map(personCard).join('') : '<div class="empty">Chưa cập nhật danh sách.</div>'}</div>`;
    }
    LT.onAfter((root) => root.querySelectorAll('[data-org]').forEach((b) => (b.onclick = () => { LT._orgTab = b.dataset.org; LT.rerender(); })));
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 2. Tổ chức &amp; Phong trào › <b>Tổ chức bộ máy</b></div>
      <div class="page-h"><div><h1>Tổ chức bộ máy</h1><p>Đoàn TNCS Hồ Chí Minh – Hội LHTN Việt Nam – Hội đồng Đội phường Long Trường</p></div>${tab === 'don_vi' ? addBtn('DonVi', 'Thêm đơn vị') : addBtn('NhanSu', 'Thêm nhân sự')}</div>
      <div class="card" style="padding:14px"><div class="pills">${tabs.map(([k, l]) => `<button type="button" class="pill ${tab === k ? 'on' : ''}" data-org="${k}">${esc(l)}</button>`).join('')}</div></div>
      ${body}`;
  });

  // ======================================================================
  // CHIẾN DỊCH
  // ======================================================================
  LT.route('chien-dich', () => {
    const cds = LT.data('ChienDich');
    const st = { dang_dien_ra: ['Đang diễn ra', 'g'], sap_dien_ra: ['Sắp diễn ra', 'o'], da_ket_thuc: ['Đã kết thúc', 'gr'] };
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 2. Tổ chức &amp; Phong trào › <b>Chiến dịch &amp; Phong trào</b></div>
      <div class="page-h"><div><h1>Chiến dịch &amp; Phong trào</h1><p>Các chiến dịch tình nguyện, phong trào hành động cách mạng của tuổi trẻ Long Trường</p></div>${addBtn('ChienDich', 'Thêm chiến dịch')}</div>
      <div class="grid" style="--min:300px">${cds.length ? cds.map((c) => { const s = LT.campaignStats(c); const t = st[c.trangThai] || st.dang_dien_ra; return `<a class="news" href="#/chien-dich/${esc(c.id)}">${c.anhBia ? img(c.anhBia, 'im') : `<div class="im" style="background:linear-gradient(135deg,${esc(c.mau || '#1D5FD1')},#0F2A5C);display:flex;align-items:flex-end;padding:16px;color:#fff;font-weight:800;font-size:20px">${esc(c.ten)}</div>`}<div class="b"><div><span class="tag ${t[1]}">${t[0]}</span> <span class="small muted">${esc([fmtDate(c.tuNgay), fmtDate(c.denNgay)].filter(Boolean).join(' – '))}</span></div><h3>${esc(c.ten)}</h3><div class="small muted">${s.soHD} hoạt động · ${fmtNum(s.luot)} lượt ĐVTN · ${fmtNum(s.thuHuong)} lượt thụ hưởng</div>${s.pct !== null ? `<div class="bar"><i style="width:${s.pct}%;background:${esc(c.mau || '#1D5FD1')}"></i></div>` : ''}</div></a>`; }).join('') : '<div class="empty">Chưa có chiến dịch.</div>'}</div>`;
  });

  LT.route('chien-dich/:id', (id) => {
    const c = LT.find('ChienDich', id);
    if (!c) return '<div class="card"><h2>Không tìm thấy chiến dịch</h2></div>';
    const s = LT.campaignStats(c);
    const pts = LT.data('BanDo').filter((b) => b.chienDichId === c.id);
    LT.onAfter((root) => { const el = root.querySelector('#cMap'); if (el && pts.length) LT.renderMap(el, pts); });
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › <a href="#/chien-dich">Chiến dịch</a> › <b>${esc(c.ten)}</b></div>
      <section class="hero"><div class="hero-top" style="background:linear-gradient(120deg,${esc(c.mau || '#1D5FD1')},#0F2A5C)"><span class="k">${esc([fmtDate(c.tuNgay), fmtDate(c.denNgay)].filter(Boolean).join(' – ') || 'CHIẾN DỊCH')}</span><h1>${esc(c.ten)}</h1></div>
        <div style="padding:20px;display:flex;flex-direction:column;gap:14px">${c.anhBia ? `<img src="${esc(safeUrl(c.anhBia))}" alt="" style="width:100%;max-height:380px;object-fit:cover;border-radius:14px">` : ''}<div class="prose">${prose(c.moTa || '')}</div>
        <div class="grid" style="--min:160px">${[['Hoạt động', s.soHD], ['Lượt ĐVTN', s.luot], ['Lượt thụ hưởng', s.thuHuong], ['Hoàn thành', s.pct === null ? '—' : s.pct + '%']].map(([l, v]) => `<div class="stat" style="padding:14px"><div><div class="l">${l}</div><div class="v" style="color:${esc(c.mau || '#1D5FD1')}">${typeof v === 'number' ? fmtNum(v) : v}</div></div></div>`).join('')}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn r" href="#/lien-he?dk=${esc(c.id)}">${icon('heart', 16)} Đăng ký tham gia</a>${editBtn('ChienDich', c.id)}</div></div></section>
      ${pts.length ? `<section class="card"><h2 style="margin-bottom:12px">ĐỊA ĐIỂM CHIẾN DỊCH</h2><div id="cMap" class="map sm"></div></section>` : ''}
      <section class="card"><h2 style="margin-bottom:12px">HOẠT ĐỘNG TRONG CHIẾN DỊCH</h2>${s.hd.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ngày</th><th>Hoạt động</th><th>Đơn vị</th><th class="n">Lượt ĐVTN</th><th class="n">Thụ hưởng</th></tr></thead><tbody>${s.hd.map((h) => `<tr><td>${fmtDate(h.ngay)}</td><td><b>${esc(h.ten)}</b>${h.diaDiem ? `<br><small class="muted">${esc(h.diaDiem)}</small>` : ''}</td><td>${esc(unitName(h.unitId))}</td><td class="n">${fmtNum(h.soLuotDVTN || 0)}</td><td class="n">${fmtNum(h.soLuotThuHuong || 0)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có hoạt động được cập nhật.</div>'}</section>`;
  });

  // ======================================================================
  // THI ĐUA – KHEN THƯỞNG (công khai)
  // ======================================================================
  LT.route('thi-dua', () => {
    const years = [...new Set(LT.data('XepLoai').map((x) => String(x.nam)))].sort().reverse();
    const yr = LT._tdYear || years[0] || String(LT.cfg('namTongKet'));
    const xs = LT.data('XepLoai').filter((x) => String(x.nam) === yr);
    const groups = [['xuat_sac', 'Hoàn thành xuất sắc nhiệm vụ', 'o'], ['tot', 'Hoàn thành tốt nhiệm vụ', 'g'], ['hoan_thanh', 'Hoàn thành nhiệm vụ', ''], ['khong_hoan_thanh', 'Không hoàn thành nhiệm vụ', 'r']];
    const nam = String(LT.cfg('namTongKet'));
    const ct = LT.data('ChiTieu').filter((c) => !c.nam || String(c.nam) === nam);
    LT.onAfter((root) => root.querySelectorAll('[data-yr]').forEach((b) => (b.onclick = () => { LT._tdYear = b.dataset.yr; LT.rerender(); })));
    LT.onAfter((root) => root.querySelectorAll('[data-honor]').forEach((b) => (b.onclick = () => { LT._honorFilter = b.dataset.honor; LT.rerender(); })));
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 2. Tổ chức &amp; Phong trào › <b>Thi đua – Khen thưởng</b></div>
      <div class="page-h"><div><h1>Thi đua – Khen thưởng</h1><p>Kết quả xếp loại thi đua, chỉ tiêu công tác và gương điển hình</p></div>${addBtn('XepLoai', 'Thêm xếp loại')}</div>
      ${years.length > 1 ? `<div class="pills">${years.map((y) => `<button type="button" class="pill ${y === yr ? 'on' : ''}" data-yr="${esc(y)}">Năm ${esc(y)}</button>`).join('')}</div>` : ''}
      <section class="card"><h2>KẾT QUẢ XẾP LOẠI THI ĐUA NĂM ${esc(yr)}</h2><div class="desc">Theo thông báo kết luận của Ban Thường vụ Đoàn phường</div>
        ${xs.length ? groups.map(([k, l, c]) => { const g = xs.filter((x) => x.xepLoai === k); return g.length ? `<div style="margin-bottom:14px"><div style="font-weight:800;margin-bottom:8px"><span class="tag ${c}">${l}</span> <span class="small muted">${g.length} đơn vị</span></div><div class="grid" style="--min:260px;gap:8px">${g.map((x) => `<div class="feed"><span style="flex:1;font-weight:700">${esc(x.tenDonVi)}</span>${editBtn('XepLoai', x.id)}</div>`).join('')}</div></div>` : ''; }).join('') : '<div class="empty">Chưa có kết quả xếp loại.</div>'}
      </section>
      <section class="card"><div style="display:flex;justify-content:space-between;gap:10px"><h2>CHỈ TIÊU CÔNG TÁC NĂM ${esc(nam)}</h2>${addBtn('ChiTieu', 'Thêm chỉ tiêu')}</div><div class="desc">Tiến độ thực hiện</div>
        ${ct.length ? `<div style="display:flex;flex-direction:column;gap:14px">${ct.map((c) => { const p = num(c.mucTieu) ? Math.min(100, Math.round((num(c.ketQua) / num(c.mucTieu)) * 100)) : 0; return `<div><div class="kv" style="margin-bottom:6px"><span>${esc(c.ten)} ${editBtn('ChiTieu', c.id)}</span><b>${fmtNum(c.ketQua || 0)}/${fmtNum(c.mucTieu)} ${esc(c.donViTinh || '')} · ${p}%</b></div><div class="bar" style="height:9px"><i style="width:${p}%;background:${esc(c.mau || '#1D5FD1')}"></i></div></div>`; }).join('')}</div>` : '<div class="empty">Chưa nhập chỉ tiêu.</div>'}
      </section>
      <section class="card honor">${honorInner(true)}</section>`;
  });

  // ======================================================================
  // BẢN ĐỒ SỐ
  // ======================================================================
  LT.route('ban-do', () => {
    const qp = new URLSearchParams((location.hash.split('?')[1]) || '');
    const focus = qp.get('p');
    const cat = LT._mapCat || 'all';
    const q = (LT._mapQ || '').toLowerCase();
    const all = LT.data('BanDo');
    const pts = all.filter((p) => (cat === 'all' || p.loai === cat) && (!q || (p.ten + ' ' + (p.diaChi || '')).toLowerCase().includes(q)));
    const cats = LT_SCHEMA.BanDo.fields[1].opts;
    LT.onAfter((root) => {
      const r = LT.renderMap(root.querySelector('#bigMap'), pts);
      root.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { LT._mapCat = b.dataset.cat; LT.rerender(); }));
      const qi = root.querySelector('#mapQ');
      qi.onchange = () => { LT._mapQ = qi.value; LT.rerender(); };
      root.querySelectorAll('[data-mp]').forEach((el) => (el.onclick = () => {
        const p = all.find((x) => x.id === el.dataset.mp);
        root.querySelectorAll('.mp').forEach((x) => x.classList.remove('on')); el.classList.add('on');
        if (r && p && p.toaDo) { r.map.setView([p.toaDo.lat, p.toaDo.lng], 17); r.markers[p.id] && r.markers[p.id].openPopup(); root.querySelector('#bigMap').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }));
      if (focus) { const el = root.querySelector(`[data-mp="${CSS.escape(focus)}"]`); if (el) setTimeout(() => el.click(), 300); }
    });
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 4. Tài nguyên &amp; Bản đồ số › <b>Bản đồ số Tuổi trẻ</b></div>
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="toolbar"><input class="in" id="mapQ" type="search" placeholder="Tìm công trình thanh niên, cơ sở Đoàn…" value="${esc(LT._mapQ || '')}" aria-label="Tìm địa điểm">${addBtn('BanDo', 'Thêm địa điểm')}</div>
        <div class="pills"><button type="button" class="pill ${cat === 'all' ? 'on' : ''}" data-cat="all">Tất cả (${all.length})</button>${cats.map((c) => { const n = all.filter((p) => p.loai === c.v).length; return n ? `<button type="button" class="pill ${cat === c.v ? 'on' : ''}" data-cat="${c.v}"><span style="color:${MAP_COLORS[c.v]}">●</span> ${esc(c.l)} (${n})</button>` : ''; }).join('')}</div>
      </div>
      <div class="row">
        <div style="flex:3 1 520px"><div id="bigMap" class="map"></div></div>
        <div style="flex:1 1 280px" class="map-side">${pts.length ? pts.map((p) => `<div class="mp" data-mp="${esc(p.id)}" tabindex="0" role="button"><div style="display:flex;justify-content:space-between;gap:6px"><b>${esc(p.ten)}</b>${editBtn('BanDo', p.id)}</div><span class="tag" style="background:${MAP_COLORS[p.loai] || '#475569'}1A;color:${MAP_COLORS[p.loai] || '#475569'}">${esc(banDoLabel(p.loai))}</span> <small class="muted">${esc(p.diaChi || '')}</small>${!p.toaDo ? '<div class="small err">Chưa có tọa độ</div>' : ''}</div>`).join('') : '<div class="empty">Không có địa điểm phù hợp.</div>'}</div>
      </div>`;
  });

  // ======================================================================
  // VĂN BẢN
  // ======================================================================
  LT.route('van-ban', () => {
    const cat = LT._vbCat || 'all';
    const q = (LT._vbQ || '').toLowerCase();
    const all = LT.data('VanBan');
    const xs = all.filter((v) => (cat === 'all' || v.loai === cat) && (!q || (v.ten + ' ' + (v.soHieu || '')).toLowerCase().includes(q)));
    const cats = LT_SCHEMA.VanBan.fields[3].opts;
    LT.onAfter((root) => {
      root.querySelectorAll('[data-vb]').forEach((b) => (b.onclick = () => { LT._vbCat = b.dataset.vb; LT.rerender(); }));
      const i = root.querySelector('#vbQ'); i.onchange = () => { LT._vbQ = i.value; LT.rerender(); };
    });
    after();
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 4. Tài nguyên &amp; Bản đồ số › <b>Văn bản &amp; Biểu mẫu</b></div>
      <div class="page-h"><div><h1>Kho Văn bản công khai</h1><p>Kế hoạch, hướng dẫn, thông báo và biểu mẫu của Đoàn phường</p></div><div class="toolbar"><input class="in" id="vbQ" type="search" placeholder="Tìm văn bản…" value="${esc(LT._vbQ || '')}" aria-label="Tìm văn bản">${addBtn('VanBan', 'Thêm văn bản')}</div></div>
      <div class="pills"><button type="button" class="pill ${cat === 'all' ? 'on' : ''}" data-vb="all">Tất cả (${all.length})</button>${cats.map((c) => `<button type="button" class="pill ${cat === c.v ? 'on' : ''}" data-vb="${c.v}">${esc(c.l)}</button>`).join('')}</div>
      <section class="card">${xs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Số hiệu</th><th>Trích yếu</th><th>Loại</th><th>Ngày</th><th></th></tr></thead><tbody>${xs.map((v) => { const u = safeUrl((v.tep && v.tep.url) || v.url); return `<tr><td style="white-space:nowrap">${esc(v.soHieu || '—')}</td><td><b>${esc(v.ten)}</b> ${editBtn('VanBan', v.id)}</td><td><span class="tag gr">${esc(optLabel(cats, v.loai))}</span></td><td style="white-space:nowrap">${fmtDate(v.ngayBanHanh)}</td><td>${u ? `<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">${icon('download', 14)} Xem / Tải</a>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Chưa có văn bản phù hợp.</div>'}</section>`;
  });

  // ======================================================================
  // GÓP Ý & LIÊN HỆ
  // ======================================================================
  LT.route('lien-he', () => {
    const qp = new URLSearchParams((location.hash.split('?')[1]) || '');
    const dk = qp.get('dk') || '';
    const cds = LT.data('ChienDich').filter((c) => c.trangThai !== 'da_ket_thuc');
    LT.onAfter((root) => {
      const wire = (fid, action, fields, okMsg) => {
        const f = root.querySelector('#' + fid);
        f.onsubmit = async (e) => {
          e.preventDefault();
          const rec = {}; fields.forEach((k) => (rec[k] = (f.elements[k] && f.elements[k].value || '').trim()));
          rec.website = f.elements.website.value;
          const err = f.querySelector('.err'); err.textContent = '';
          if (!rec.hoTen) { err.textContent = 'Vui lòng nhập họ tên'; return; }
          const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
          try { await LT.api(action, { record: rec }); f.reset(); LT.toast(okMsg, 'ok'); } catch (ex) { err.textContent = ex.message; }
          btn.disabled = false;
        };
      };
      wire('gyForm', 'gopY', ['hoTen', 'lienHe', 'chuDe', 'noiDung'], 'Cảm ơn bạn! Góp ý đã được gửi tới Đoàn phường.');
      wire('dkForm', 'dangKy', ['hoTen', 'soDienThoai', 'donVi', 'hoatDongId', 'ghiChu'], 'Đăng ký thành công! Đoàn phường sẽ liên hệ với bạn.');
      if (dk) root.querySelector('#dkForm').scrollIntoView({ block: 'start' });
    });
    const trap = '<input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">';
    return `<div class="crumb"><a href="#/">Trang chủ</a> › 3. Truyền thông › <b>Góp ý &amp; Liên hệ</b></div>
      <div class="row">
        <section class="card"><h2>LIÊN HỆ ĐOÀN PHƯỜNG</h2><div class="desc">Đoàn TNCS Hồ Chí Minh phường Long Trường</div>
          <div style="display:flex;flex-direction:column;gap:10px;font-size:14px">
            <div>${icon('pin', 16)} ${esc(LT.cfg('diaChi'))}</div>
            <div>✉ <a href="mailto:${esc(LT.cfg('email'))}">${esc(LT.cfg('email'))}</a></div>
            ${LT.cfg('soDienThoai') ? `<div>📞 <a href="tel:${esc(LT.cfg('soDienThoai'))}">${esc(LT.cfg('soDienThoai'))}</a></div>` : ''}
            <div><a href="${esc(safeUrl(LT.cfg('fanpage')))}" target="_blank" rel="noopener">${icon('ext', 14)} Fanpage Đoàn phường Long Trường</a></div>
          </div>
          <div style="margin-top:16px;border-radius:14px;overflow:hidden;border:1px solid var(--line)"><iframe title="Bản đồ trụ sở Đoàn phường" src="https://maps.google.com/maps?q=${encodeURIComponent(LT.cfg('diaChi'))}&output=embed" width="100%" height="260" style="border:0;display:block" loading="lazy"></iframe></div>
        </section>
        <section class="card"><h2>GỬI GÓP Ý, KIẾN NGHỊ</h2><div class="desc">Ý kiến của đoàn viên, thanh niên và người dân</div>
          <form id="gyForm" class="form" style="grid-template-columns:1fr;position:relative">${trap}
            <div class="fld"><label for="gy1">Họ và tên <span class="req">*</span></label><input class="in" id="gy1" name="hoTen" required maxlength="100"></div>
            <div class="fld"><label for="gy2">Số điện thoại hoặc email</label><input class="in" id="gy2" name="lienHe" maxlength="100"></div>
            <div class="fld"><label for="gy3">Chủ đề</label><input class="in" id="gy3" name="chuDe" maxlength="150"></div>
            <div class="fld"><label for="gy4">Nội dung <span class="req">*</span></label><textarea class="in" id="gy4" name="noiDung" rows="5" required maxlength="3000"></textarea></div>
            <div class="err" role="alert"></div><div><button class="btn" type="submit">${icon('send', 15)} Gửi góp ý</button></div>
          </form></section>
      </div>
      <section class="card"><h2>ĐĂNG KÝ THAM GIA TÌNH NGUYỆN</h2><div class="desc">Đăng ký tham gia chiến dịch, hoạt động của tuổi trẻ Long Trường</div>
        <form id="dkForm" class="form" style="position:relative">${trap}
          <div class="fld"><label for="dk1">Họ và tên <span class="req">*</span></label><input class="in" id="dk1" name="hoTen" required maxlength="100"></div>
          <div class="fld"><label for="dk2">Số điện thoại <span class="req">*</span></label><input class="in" id="dk2" name="soDienThoai" type="tel" required maxlength="20"></div>
          <div class="fld"><label for="dk3">Đơn vị / Trường / Nơi ở</label><input class="in" id="dk3" name="donVi" maxlength="150"></div>
          <div class="fld"><label for="dk4">Đăng ký tham gia</label><select class="in" id="dk4" name="hoatDongId"><option value="">Hoạt động chung của Đoàn phường</option>${cds.map((c) => `<option value="${esc(c.id)}" ${c.id === dk ? 'selected' : ''}>${esc(c.ten)}</option>`).join('')}</select></div>
          <div class="fld full"><label for="dk5">Ghi chú (kỹ năng, thời gian có thể tham gia…)</label><textarea class="in" id="dk5" name="ghiChu" rows="3" maxlength="1000"></textarea></div>
          <div class="err full" role="alert"></div><div><button class="btn r" type="submit">${icon('heart', 15)} Đăng ký</button></div>
        </form></section>`;
  });
})();
