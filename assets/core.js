/* Lõi ứng dụng: kết nối máy chủ, trạng thái, điều hướng, tiện ích giao diện, biểu mẫu, tải tệp, trợ lý. */
(function () {
  const CONF = window.LT_CONFIG || {};
  const DEMO = !CONF.apiUrl;
  const LT = (window.LT = {
    DEMO, pub: {}, priv: null, session: null, routes: [], after: [], cur: '',
    cfgDefault: {
      tenTrang: 'CỔNG THÔNG TIN TUỔI TRẺ PHƯỜNG LONG TRƯỜNG - TP. HỒ CHÍ MINH',
      khauHieu: 'Nền tảng số quản lý, điều hành công tác Đoàn – Hội – Đội phường Long Trường, TP. Hồ Chí Minh',
      theTieuDe: 'TUỔI TRẺ PHƯỜNG LONG TRƯỜNG',
      theKhauHieu: 'Đoàn kết – Khát vọng – Tiên phong – Sáng tạo – Hội nhập',
      phuongCham: 'Tuổi trẻ phường Long Trường: Đoàn kết – Khát vọng – Tiên phong – Sáng tạo – Hội nhập',
      tinChay: '',
      diaChi: 'Số 893 Nguyễn Duy Trinh, Khu phố 13, phường Long Trường, TP. Hồ Chí Minh',
      email: 'doanphuonglongtruong@gmail.com',
      soDienThoai: '',
      fanpage: 'https://www.facebook.com/doanphuonglongtruong',
      namTongKet: new Date().getFullYear(),
      thongBaoXepLoaiUrl: '',
      cheDoTheoDoi: ['tong_ket', 'vinh_danh', 'thuong_truc', 'chien_dich', 'ban_do'],
      soLieu: {}
    }
  });

  // ====================== KẾT NỐI ======================
  const TOKEN_KEY = 'lt_token', USER_KEY = 'lt_user', PUB_KEY = 'lt_pub_v1';

  LT.api = async function (action, payload = {}) {
    const body = Object.assign({ action }, payload);
    if (LT.session && LT.session.token && !body.token) body.token = LT.session.token;
    let res;
    if (DEMO) {
      res = await window.LT_DEMO.handle(body);
    } else {
      const r = await fetch(CONF.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
      if (!r.ok) throw new Error('Không kết nối được máy chủ (' + r.status + ')');
      res = await r.json();
    }
    if (!res || res.ok === false) {
      const msg = (res && res.error) || 'Có lỗi xảy ra';
      if (/hết hạn|đăng nhập/.test(msg) && LT.session) { clearSession(); renderChrome(); }
      throw new Error(msg);
    }
    return res;
  };

  LT.loadPublic = async function (force) {
    if (!force) {
      try { const c = JSON.parse(localStorage.getItem(PUB_KEY) || 'null'); if (c) LT.pub = c; } catch (e) { /* bỏ qua */ }
    }
    try {
      let data;
      if (DEMO) data = (await window.LT_DEMO.handle({ action: 'public' })).data;
      else {
        const r = await fetch(CONF.apiUrl + (CONF.apiUrl.includes('?') ? '&' : '?') + 'action=public&t=' + Date.now());
        const j = await r.json();
        if (!j.ok) throw new Error(j.error);
        data = j.data;
      }
      LT.pub = data || {};
      try { localStorage.setItem(PUB_KEY, JSON.stringify(LT.pub)); } catch (e) { /* đầy bộ nhớ */ }
    } catch (e) {
      if (!Object.keys(LT.pub).length) throw e;
      toast('Đang hiển thị dữ liệu đã lưu — chưa kết nối được máy chủ', 'err');
    }
    return LT.pub;
  };

  LT.loadPrivate = async function () {
    if (!LT.session) { LT.priv = null; return; }
    const r = await LT.api('bundle');
    LT.priv = r.data || {};
  };

  /** Lấy danh sách bản ghi: ưu tiên dữ liệu nội bộ (đầy đủ hơn) nếu đã đăng nhập. */
  LT.data = function (name) {
    const src = (LT.priv && LT.priv[name]) || LT.pub[name] || [];
    const sch = window.LT_SCHEMA[name];
    const arr = src.slice();
    if (sch && sch.sort) arr.sort(sch.sort);
    return arr;
  };
  LT.find = (name, id) => LT.data(name).find((r) => r.id === id);

  LT.cfg = function (k) {
    const rec = (LT.pub.CauHinh || []).find((r) => r.id === 'chung') || {};
    const v = rec[k];
    return v === undefined || v === '' ? LT.cfgDefault[k] : v;
  };

  // ====================== PHIÊN ĐĂNG NHẬP ======================
  function restoreSession() {
    try {
      const t = localStorage.getItem(TOKEN_KEY), u = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
      if (t && u) LT.session = { token: t, user: u };
    } catch (e) { /* bỏ qua */ }
  }
  function clearSession() {
    LT.session = null; LT.priv = null;
    localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY);
  }
  LT.role = () => (LT.session ? LT.session.user.role : 'guest');
  LT.is = (...roles) => roles.includes(LT.role());
  LT.isAdmin = () => LT.role() === 'admin';
  LT.user = () => (LT.session ? LT.session.user : null);

  async function doLogin(username, password) {
    const r = await LT.api('login', { username, password });
    LT.session = { token: r.token, user: r.user };
    localStorage.setItem(TOKEN_KEY, r.token);
    localStorage.setItem(USER_KEY, JSON.stringify(r.user));
    await LT.loadPrivate();
    renderChrome();
    return r.user;
  }

  LT.openLogin = function () {
    if (LT.session) return openUserMenu();
    const m = modal('Phân quyền & Đăng nhập hệ thống', `
      <form id="loginForm" class="form" style="grid-template-columns:1fr" autocomplete="on">
        ${DEMO ? `<div class="demo-bar">Bản xem thử: nhập một trong các tên <b>admin</b>, <b>kp13</b>, <b>btv</b>, <b>ctv</b> và mật khẩu bất kỳ.</div>` : ''}
        <div class="fld"><label for="lgU">Tên đăng nhập</label><input class="in" id="lgU" name="username" autocomplete="username" required></div>
        <div class="fld"><label for="lgP">Mật khẩu</label><input class="in" id="lgP" name="password" type="password" autocomplete="current-password" required></div>
        <div class="err" id="lgErr" role="alert"></div>
      </form>`, [
      { t: 'Đóng', cls: 'ghost', close: true },
      { t: 'Đăng nhập', submit: 'loginForm' }
    ], 'sm');
    const f = m.querySelector('#loginForm');
    f.querySelector('#lgU').focus();
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = m.querySelector('[data-submit]');
      btn.disabled = true; btn.textContent = 'Đang kiểm tra…';
      try {
        const u = await doLogin(f.username.value, f.password.value);
        closeModal();
        toast('Xin chào ' + u.hoTen, 'ok');
        if (u.doiMatKhau) LT._pendingPw = true;
        if (location.hash !== '#/ban-lam-viec') location.hash = '#/ban-lam-viec';
        else route();
      } catch (err) {
        m.querySelector('#lgErr').textContent = err.message;
        btn.disabled = false; btn.textContent = 'Đăng nhập';
      }
    };
  };

  LT.openChangePassword = function (forced) {
    const m = modal(forced ? 'Đổi mật khẩu lần đầu' : 'Đổi mật khẩu', `
      <form id="pwForm" class="form" style="grid-template-columns:1fr">
        ${forced ? '<div class="demo-bar">Đây là mật khẩu tạm. Vui lòng đặt mật khẩu mới để bảo vệ tài khoản.</div>' : ''}
        <div class="fld"><label for="pw0">Mật khẩu hiện tại</label><input class="in" id="pw0" type="password" autocomplete="current-password" required></div>
        <div class="fld"><label for="pw1">Mật khẩu mới</label><input class="in" id="pw1" type="password" autocomplete="new-password" required minlength="8"><div class="hint">Ít nhất 8 ký tự, gồm cả chữ và số.</div></div>
        <div class="fld"><label for="pw2">Nhập lại mật khẩu mới</label><input class="in" id="pw2" type="password" autocomplete="new-password" required></div>
        <div class="err" id="pwErr" role="alert"></div>
      </form>`, [{ t: forced ? 'Để sau' : 'Hủy', cls: 'ghost', close: true }, { t: 'Lưu mật khẩu', submit: 'pwForm' }], 'sm');
    const f = m.querySelector('#pwForm');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const p1 = f.querySelector('#pw1').value;
      if (p1 !== f.querySelector('#pw2').value) { m.querySelector('#pwErr').textContent = 'Hai mật khẩu mới không khớp'; return; }
      try {
        await LT.api('changePassword', { oldPassword: f.querySelector('#pw0').value, newPassword: p1 });
        LT.session.user.doiMatKhau = false;
        localStorage.setItem(USER_KEY, JSON.stringify(LT.session.user));
        closeModal(); toast('Đã đổi mật khẩu', 'ok');
      } catch (err) { m.querySelector('#pwErr').textContent = err.message; }
    };
  };

  function openUserMenu() {
    const u = LT.user();
    const m = modal('Tài khoản', `
      <div style="display:flex;flex-direction:column;gap:6px">
        <b style="font-size:16px">${esc(u.hoTen)}</b>
        <span class="muted small">${esc(u.username)} · ${esc(LT_ROLES[u.role] || u.role)}${u.unitId ? ' · ' + esc(unitName(u.unitId)) : ''}</span>
      </div>`, [
      { t: 'Đổi mật khẩu', cls: 'ghost', on: () => { closeModal(); LT.openChangePassword(); } },
      { t: 'Bàn làm việc', cls: 'ghost', on: () => { closeModal(); location.hash = '#/ban-lam-viec'; } },
      { t: 'Đăng xuất', cls: 'r', on: async () => {
        try { await LT.api('logout'); } catch (e) { /* bỏ qua */ }
        clearSession(); closeModal(); renderChrome(); location.hash = '#/'; route(); toast('Đã đăng xuất');
      } }
    ], 'sm');
    return m;
  }

  // ====================== TIỆN ÍCH ======================
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u)) return u;
    if (/^#\//.test(u)) return u;
    if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return 'https://' + u;
    return '';
  };
  const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
  const fmtNum = (v) => (v === '' || v == null ? '—' : num(v).toLocaleString('vi-VN'));
  const host = (u) => { try { return new URL(safeUrl(u)).host.replace(/^www\./, ''); } catch (e) { return u; } };

  /** Văn bản thuần → HTML an toàn: tách đoạn, gạch đầu dòng, tự nhận link. */
  function prose(text) {
    const link = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, (m) => `<a href="${m}" target="_blank" rel="noopener">${m}</a>`);
    return String(text || '').split(/\n{2,}/).map((block) => {
      const lines = block.split('\n');
      if (lines.every((l) => /^\s*[-•]\s+/.test(l))) return '<ul>' + lines.map((l) => '<li>' + link(l.replace(/^\s*[-•]\s+/, '')) + '</li>').join('') + '</ul>';
      return '<p>' + lines.map(link).join('<br>') + '</p>';
    }).join('');
  }

  const ICONS = {
    home: '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    star: '<polygon points="12,2 15,9 22,9.3 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9.3 9,9"/>',
    award: '<circle cx="12" cy="8" r="7"/><path d="M8.2 13.9L7 23l5-3 5 3-1.2-9.1"/>',
    task: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    vote: '<path d="M9 12l2 2 4-4"/><rect x="3" y="3" width="18" height="18" rx="2"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    key: '<path d="M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
    org: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-3h14v3"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    desk: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>'
  };
  const icon = (n, s = 18, extra = '') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${ICONS[n] || ''}</svg>`;

  let toastTimer;
  function toast(msg, type) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), type === 'err' ? 6000 : 3200);
  }

  /** Hộp thoại. buttons: [{t, cls, close, submit:'formId', on}] */
  function modal(title, body, buttons = [], size = '') {
    closeModal();
    const root = document.getElementById('modalRoot');
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="mdT">
      <div class="modal-h"><h3 id="mdT">${esc(title)}</h3><button type="button" class="ibtn" data-x aria-label="Đóng" style="width:36px;height:36px">✕</button></div>
      <div class="modal-b">${body}</div>
      ${buttons.length ? '<div class="modal-f"></div>' : ''}</div>`;
    root.appendChild(bg);
    const foot = bg.querySelector('.modal-f');
    buttons.forEach((b) => {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.cls || '');
      el.textContent = b.t;
      if (b.submit) { el.type = 'submit'; el.setAttribute('form', b.submit); el.dataset.submit = '1'; } else el.type = 'button';
      if (b.close) el.onclick = closeModal;
      if (b.on) el.onclick = b.on;
      foot.appendChild(el);
    });
    bg.querySelector('[data-x]').onclick = closeModal;
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) closeModal(); });
    document.addEventListener('keydown', escClose);
    return bg;
  }
  function escClose(e) { if (e.key === 'Escape') closeModal(); }
  function closeModal() {
    document.getElementById('modalRoot').innerHTML = '';
    document.removeEventListener('keydown', escClose);
  }
  function confirmBox(msg, okText = 'Đồng ý', cls = 'r') {
    return new Promise((res) => {
      modal('Xác nhận', `<p style="margin:0">${esc(msg)}</p>`, [
        { t: 'Hủy', cls: 'ghost', on: () => { closeModal(); res(false); } },
        { t: okText, cls, on: () => { closeModal(); res(true); } }
      ], 'sm');
    });
  }
  function lightbox(src) {
    const d = document.createElement('div');
    d.className = 'lightbox';
    d.innerHTML = `<img src="${esc(safeUrl(src))}" alt="">`;
    d.onclick = () => d.remove();
    document.body.appendChild(d);
  }

  // ====================== TẢI TỆP ======================
  function readAsDataURL(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }
  async function compressImage(file, max = 1600, q = 0.82) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { dataUrl: await readAsDataURL(file), type: file.type, name: file.name };
    const url = await readAsDataURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const keepPng = file.type === 'image/png' && file.size < 400000;
    const type = keepPng ? 'image/png' : 'image/jpeg';
    return { dataUrl: c.toDataURL(type, q), type, name: file.name.replace(/\.\w+$/, '') + (keepPng ? '.png' : '.jpg') };
  }
  async function uploadFile(file, folder) {
    if (file.size > 15 * 1024 * 1024) throw new Error('Tệp quá lớn (tối đa 15 MB)');
    const isImg = /^image\//.test(file.type);
    const p = isImg ? await compressImage(file) : { dataUrl: await readAsDataURL(file), type: file.type, name: file.name };
    const base64 = p.dataUrl.split(',')[1];
    const r = await LT.api('upload', { name: p.name, mimeType: p.type, data: base64, folder: folder || 'Chung' });
    return { url: r.url, name: r.name || file.name };
  }

  // ====================== BIỂU MẪU ======================
  function optionsFor(f) {
    if (Array.isArray(f.opts)) return f.opts;
    if (typeof f.opts === 'string') {
      const sch = window.LT_SCHEMA[f.opts];
      return LT.data(f.opts).map((r) => ({ v: r.id, l: r[sch.title] || r.ten || r.id }));
    }
    return [];
  }
  function fieldVisible(f) { return !f.adminOnly || LT.isAdmin(); }

  function renderField(f, val, isNew) {
    const id = 'f_' + f.k;
    const lab = `<label for="${id}">${esc(f.l)}${f.req ? ' <span class="req">*</span>' : ''}</label>`;
    const hint = f.hint ? `<div class="hint">${esc(f.hint)}</div>` : '';
    const v = val == null ? '' : val;
    const wide = ['textarea', 'images', 'multi', 'latlng', 'list'].includes(f.t) || f.full;
    let inner = '';
    switch (f.t) {
      case 'textarea':
        inner = `<textarea class="in" id="${id}" name="${f.k}" rows="${f.rows || 4}" ${f.req ? 'required' : ''}>${esc(v)}</textarea>`; break;
      case 'date': case 'time': case 'number': case 'color':
        inner = `<input class="in" id="${id}" name="${f.k}" type="${f.t}" value="${esc(v)}" ${f.req ? 'required' : ''} ${f.t === 'number' ? 'step="any"' : ''}>`; break;
      case 'url':
        inner = `<input class="in" id="${id}" name="${f.k}" type="url" value="${esc(v)}" placeholder="https://" ${f.req ? 'required' : ''}>`; break;
      case 'bool':
        return `<div class="fld"><label class="chk" style="margin-top:28px"><input type="checkbox" name="${f.k}" ${v === true || v === 'true' ? 'checked' : ''}> ${esc(f.l)}</label>${hint}</div>`;
      case 'select':
        inner = `<select class="in" id="${id}" name="${f.k}" ${f.req ? 'required' : ''}><option value="">— Chọn —</option>${optionsFor(f).map((o) => `<option value="${esc(o.v)}" ${String(o.v) === String(v) ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`; break;
      case 'multi': {
        const arr = Array.isArray(v) ? v : (v ? [v] : []);
        const all = f.all ? `<label><input type="checkbox" name="${f.k}" value="all" ${arr.includes('all') ? 'checked' : ''}> <b>Tất cả đơn vị</b></label>` : '';
        inner = `<div class="multi" id="${id}" data-multi="${f.k}">${all}${optionsFor(f).map((o) => `<label><input type="checkbox" name="${f.k}" value="${esc(o.v)}" ${arr.includes(o.v) ? 'checked' : ''}> ${esc(o.l)}</label>`).join('')}</div>`; break;
      }
      case 'list':
        inner = `<textarea class="in" id="${id}" name="${f.k}" rows="4" data-list>${esc((Array.isArray(v) ? v : []).join('\n'))}</textarea>`; break;
      case 'image': case 'images': case 'file': {
        const multi = f.t === 'images';
        const items = multi ? (Array.isArray(v) ? v : []) : (v ? [v] : []);
        const accept = f.t === 'file' ? '' : 'accept="image/*"';
        inner = `<div class="up" data-up="${f.k}" data-kind="${f.t}">
          <div class="up-items" style="display:contents">${items.map((it) => thumb(it, f.t)).join('')}</div>
          <label class="btn ghost sm" style="cursor:pointer">${icon('plus', 14)} ${f.t === 'file' ? 'Chọn tệp' : (multi ? 'Thêm ảnh' : 'Chọn ảnh')}<input type="file" ${accept} ${multi ? 'multiple' : ''} hidden></label>
          ${f.t !== 'images' ? `<input class="in" style="flex:1;min-width:200px" data-up-url placeholder="hoặc dán link" value="${esc(typeof v === 'string' ? v : (v && v.url) || '')}">` : ''}
        </div>`;
        break;
      }
      case 'latlng': {
        const s = v && v.lat ? `${v.lat}, ${v.lng}` : '';
        inner = `<div style="display:flex;gap:8px;flex-wrap:wrap"><input class="in" id="${id}" name="${f.k}" value="${esc(s)}" placeholder="10.7969, 106.8221" style="flex:1;min-width:200px" data-latlng><button type="button" class="btn ghost sm" data-pick="${f.k}">${icon('pin', 14)} Chọn trên bản đồ</button></div><div class="map sm hidden" data-pickmap="${f.k}" style="margin-top:8px"></div>`;
        break;
      }
      default:
        inner = `<input class="in" id="${id}" name="${f.k}" value="${esc(v)}" ${f.req ? 'required' : ''} ${f.lockEdit && !isNew ? 'readonly' : ''}>`;
    }
    return `<div class="fld ${wide ? 'full' : ''}">${lab}${inner}${hint}</div>`;
  }
  function thumb(it, kind) {
    const url = typeof it === 'string' ? it : (it && it.url) || '';
    const name = typeof it === 'string' ? '' : (it && it.name) || '';
    const data = esc(JSON.stringify(kind === 'file' ? { url, name } : url));
    if (kind === 'file') return `<span class="tag gr" data-item='${data}' style="display:inline-flex;gap:6px;align-items:center">${icon('file', 12)} ${esc(name || host(url) || 'Tệp')} <button type="button" data-rm style="border:0;background:none;cursor:pointer" aria-label="Bỏ tệp">✕</button></span>`;
    return `<div class="th" data-item='${data}'><img src="${esc(safeUrl(url))}" alt=""><button type="button" data-rm aria-label="Bỏ ảnh">✕</button></div>`;
  }

  /** Dựng biểu mẫu từ định nghĩa bảng. */
  LT.formHtml = function (name, rec, formId = 'recForm') {
    const sch = window.LT_SCHEMA[name];
    const isNew = !rec || !rec.id;
    const r = rec || {};
    return `<form id="${formId}" class="form" novalidate>${sch.fields.filter(fieldVisible).map((f) => {
      let v = r[f.k];
      if (v === undefined && isNew && f.def !== undefined) v = typeof f.def === 'function' ? f.def() : f.def;
      return renderField(f, v, isNew);
    }).join('')}<div class="err full" data-err role="alert"></div></form>`;
  };

  /** Gắn sự kiện tải tệp, chọn tọa độ… cho biểu mẫu vừa dựng. */
  LT.wireForm = function (root, folder) {
    root.querySelectorAll('[data-up]').forEach((box) => {
      const kind = box.dataset.kind;
      const items = box.querySelector('.up-items');
      const inp = box.querySelector('input[type=file]');
      const urlIn = box.querySelector('[data-up-url]');
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { b.closest('[data-item]').remove(); if (urlIn) urlIn.value = ''; } });
      inp.onchange = async () => {
        const files = [...inp.files];
        inp.value = '';
        for (const file of files) {
          const ph = document.createElement('span');
          ph.className = 'tag o'; ph.textContent = 'Đang tải ' + file.name + '…';
          items.appendChild(ph);
          try {
            const up = await uploadFile(file, folder);
            const val = kind === 'file' ? { url: up.url, name: up.name } : up.url;
            if (kind !== 'images') items.innerHTML = '';
            const tmp = document.createElement('div'); tmp.innerHTML = thumb(val, kind);
            items.appendChild(tmp.firstElementChild);
            if (urlIn) urlIn.value = up.url;
          } catch (err) { toast(err.message, 'err'); }
          ph.remove();
        }
      };
    });
    root.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.pick;
        const box = root.querySelector(`[data-pickmap="${k}"]`);
        const inp = root.querySelector(`[name="${k}"]`);
        box.classList.toggle('hidden');
        if (box._map || !window.L) return;
        const cur = parseLatLng(inp.value);
        const m = L.map(box).setView(cur ? [cur.lat, cur.lng] : CONF.mapCenter, cur ? 17 : CONF.mapZoom);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
        let mk = cur ? L.marker([cur.lat, cur.lng]).addTo(m) : null;
        m.on('click', (e) => {
          const s = e.latlng.lat.toFixed(6) + ', ' + e.latlng.lng.toFixed(6);
          inp.value = s;
          if (mk) mk.setLatLng(e.latlng); else mk = L.marker(e.latlng).addTo(m);
        });
        box._map = m;
        setTimeout(() => m.invalidateSize(), 50);
      };
    });
  };

  function parseLatLng(s) {
    s = String(s || '');
    let m = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{2,3}\.\d+)/);
    if (!m) return null;
    const lat = Number(m[1]), lng = Number(m[2]);
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { lat, lng };
  }

  /** Đọc biểu mẫu thành bản ghi. */
  LT.readForm = function (form, name) {
    const sch = window.LT_SCHEMA[name];
    const out = {};
    const errs = [];
    sch.fields.filter(fieldVisible).forEach((f) => {
      let v;
      const el = form.elements[f.k];
      switch (f.t) {
        case 'bool': v = !!(el && el.checked); break;
        case 'number': v = el && el.value !== '' ? Number(el.value) : ''; break;
        case 'multi': v = [...form.querySelectorAll(`input[name="${f.k}"]:checked`)].map((c) => c.value); break;
        case 'list': v = (el.value || '').split('\n').map((s) => s.trim()).filter(Boolean); break;
        case 'image': case 'file': {
          const box = form.querySelector(`[data-up="${f.k}"]`);
          const it = box.querySelector('[data-item]');
          const urlIn = box.querySelector('[data-up-url]');
          if (it) v = JSON.parse(it.dataset.item);
          else v = urlIn && urlIn.value.trim() ? (f.t === 'file' ? { url: urlIn.value.trim(), name: '' } : urlIn.value.trim()) : '';
          if (f.t === 'file' && v && urlIn && urlIn.value.trim() && v.url !== urlIn.value.trim()) v = { url: urlIn.value.trim(), name: '' };
          if (f.t === 'image' && urlIn && urlIn.value.trim()) v = urlIn.value.trim();
          break;
        }
        case 'images': v = [...form.querySelectorAll(`[data-up="${f.k}"] [data-item]`)].map((i) => JSON.parse(i.dataset.item)); break;
        case 'latlng': v = el.value.trim() ? parseLatLng(el.value) : ''; if (el.value.trim() && !v) errs.push('Tọa độ không đọc được'); break;
        default: v = el ? el.value.trim() : '';
      }
      if (f.t === 'url' && v && !safeUrl(v)) errs.push(f.l + ': đường link không hợp lệ');
      const empty = v === '' || v == null || (Array.isArray(v) && !v.length);
      if (f.req && empty) errs.push('Chưa nhập: ' + f.l);
      out[f.k] = empty ? '' : v;
    });
    return { rec: out, errs };
  };

  /** Mở hộp thoại thêm / sửa một bản ghi. onSaved(item) */
  LT.editRecord = function (name, rec, onSaved, extra = {}) {
    const sch = window.LT_SCHEMA[name];
    const isNew = !rec || !rec.id;
    const m = modal((isNew ? 'Thêm ' : 'Sửa ') + sch.ten.toLowerCase(), LT.formHtml(name, Object.assign({}, extra.preset || {}, rec || {})), [
      ...(!isNew && extra.canDelete !== false ? [{ t: 'Xóa', cls: 'r', on: async () => {
        if (!(await confirmBox('Xóa mục này? Thao tác không thể hoàn tác.'))) return;
        try { await LT.api('remove', { collection: name, id: rec.id }); toast('Đã xóa', 'ok'); await refreshAfterWrite(name); onSaved && onSaved(null); } catch (e) { toast(e.message, 'err'); }
      } }] : []),
      { t: 'Hủy', cls: 'ghost', close: true },
      { t: isNew ? 'Thêm mới' : 'Lưu thay đổi', submit: 'recForm' }
    ]);
    const form = m.querySelector('#recForm');
    LT.wireForm(form, sch.ten);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const { rec: data, errs } = LT.readForm(form, name);
      const errBox = form.querySelector('[data-err]');
      if (errs.length) { errBox.textContent = errs.join(' · '); return; }
      if (extra.validate) { const msg = extra.validate(data); if (msg) { errBox.textContent = msg; return; } }
      Object.assign(data, extra.preset || {});
      if (!isNew) data.id = rec.id;
      const btn = m.querySelector('[data-submit]');
      btn.disabled = true; btn.textContent = 'Đang lưu…';
      try {
        const r = await LT.api('save', { collection: name, record: data });
        closeModal();
        toast('Đã lưu', 'ok');
        await refreshAfterWrite(name);
        onSaved && onSaved(r.item);
      } catch (err) {
        errBox.textContent = err.message;
        btn.disabled = false; btn.textContent = isNew ? 'Thêm mới' : 'Lưu thay đổi';
      }
    };
    return m;
  };

  async function refreshAfterWrite(name) {
    const sch = window.LT_SCHEMA[name];
    try {
      if (LT.session) await LT.loadPrivate();
      if (!sch || ['CauHinh', 'TinBai', 'LichCongTac', 'NhanSu', 'DonVi', 'ChienDich', 'VinhDanh', 'XepLoai', 'ChiTieu', 'BanDo', 'VanBan', 'LienKet', 'HoatDong'].includes(name)) await LT.loadPublic(true);
    } catch (e) { /* giữ dữ liệu cũ */ }
  }
  LT.refreshAfterWrite = refreshAfterWrite;

  // ====================== KHUNG TRANG ======================
  LT.navGroups = function () {
    const r = LT.role();
    const inn = !!LT.session;
    const admin = r === 'admin';
    const count = (LT.pub.BanDo || []).length;
    const g = [
      { t: '1. BÀN LÀM VIỆC & GIẢI QUYẾT CÔNG VIỆC', items: [
        ['#/', 'home', 'Tổng quan'],
        ['#/lich', 'calendar', 'Lịch công tác'],
        inn && ['#/ban-lam-viec', 'desk', 'Bàn làm việc'],
        inn && r !== 'ctv' && ['#/nhiem-vu', 'task', 'Nhiệm vụ được giao'],
        inn && ['admin', 'btv', 'coso'].includes(r) && ['#/bao-cao', 'report', 'Báo cáo định kỳ'],
        inn && ['admin', 'btv', 'bch', 'ubkt'].includes(r) && ['#/bieu-quyet', 'vote', 'Biểu quyết, lấy ý kiến']
      ] },
      { t: '2. TỔ CHỨC & PHONG TRÀO', items: [
        ['#/to-chuc', 'org', 'Tổ chức bộ máy'],
        ['#/chien-dich', 'flag', 'Chiến dịch & Phong trào'],
        ['#/thi-dua', 'award', 'Thi đua – Khen thưởng'],
        inn && ['admin', 'btv', 'coso'].includes(r) && ['#/cham-diem', 'target', 'Chấm điểm thi đua'],
        inn && ['admin', 'coso'].includes(r) && ['#/hoat-dong', 'activity', 'Hoạt động & Điểm danh'],
        inn && ['admin', 'btv', 'bch', 'coso'].includes(r) && ['#/doan-vien', 'users', 'Đoàn viên – Hội viên'],
        inn && ['admin', 'btv', 'ubkt'].includes(r) && ['#/kiem-tra', 'shield', 'Kiểm tra, giám sát']
      ] },
      { t: '3. TRUYỀN THÔNG', items: [
        ['#/tin', 'news', 'Tin tức hoạt động'],
        ['#/lien-he', 'chat', 'Góp ý & Liên hệ']
      ] },
      { t: '4. TÀI NGUYÊN & BẢN ĐỒ SỐ', items: [
        ['#/ban-do', 'pin', 'Bản đồ số Tuổi trẻ', count],
        ['#/van-ban', 'file', 'Văn bản & Biểu mẫu']
      ] }
    ];
    if (admin) g.push({ t: '5. QUẢN TRỊ HỆ THỐNG', items: [
      ['#/quan-tri', 'edit', 'Quản lý nội dung'],
      ['#/tai-khoan', 'key', 'Tài khoản & Phân quyền'],
      ['#/cai-dat', 'gear', 'Cấu hình chung'],
      ['#/nhat-ky', 'clock', 'Nhật ký thao tác']
    ] });
    if (r === 'ctv') g[2].items.push(['#/quan-tri/TinBai', 'edit', 'Viết tin bài']);
    return g.map((x) => ({ t: x.t, items: x.items.filter(Boolean) }));
  };

  function renderChrome() {
    document.getElementById('siteName').textContent = LT.cfg('tenTrang');
    document.getElementById('siteSlogan').textContent = LT.cfg('khauHieu');
    document.getElementById('cardTitle').textContent = LT.cfg('theTieuDe');
    document.getElementById('cardSlogan').textContent = LT.cfg('theKhauHieu');
    document.getElementById('footSlogan').textContent = LT.cfg('khauHieu') + '.';
    const em = LT.cfg('email');
    document.getElementById('footContact').innerHTML = `${esc(LT.cfg('diaChi'))}${em ? ' · Email: <a href="mailto:' + esc(em) + '">' + esc(em) + '</a>' : ''}${LT.cfg('soDienThoai') ? ' · ĐT: ' + esc(LT.cfg('soDienThoai')) : ''}`;
    document.getElementById('yr').textContent = new Date().getFullYear();
    const u = LT.user();
    document.getElementById('userName').textContent = u ? u.hoTen : 'Khách xem công khai';
    document.getElementById('userRole').textContent = u ? (LT_ROLES[u.role] || u.role) : 'Chế độ xem công khai';
    document.getElementById('userDot').className = 'dot ' + (u ? 'b' : 'y');
    document.getElementById('loginBtn').setAttribute('aria-label', u ? 'Tài khoản' : 'Đăng nhập hệ thống');
    renderNav();
  }
  LT.renderChrome = renderChrome;

  function renderNav() {
    const cur = '#/' + LT.cur;
    document.getElementById('nav').innerHTML = LT.navGroups().map((g) => `<div class="grp">${esc(g.t)}</div>` + g.items.map(([href, ic, label, badge]) => {
      const on = href === cur || (href !== '#/' && cur.startsWith(href + '/')) || (href === '#/' && LT.cur === '');
      return `<a href="${href}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''} title="${esc(label)}">${icon(ic)}<span>${esc(label)}</span>${badge ? `<span class="badge">${badge}</span>` : ''}</a>`;
    }).join('')).join('');
  }

  // ====================== ĐIỀU HƯỚNG ======================
  LT.route = function (pattern, fn) { LT.routes.push({ re: new RegExp('^' + pattern.replace(/:\w+/g, '([^/]+)') + '$'), fn }); };
  LT.onAfter = (fn) => LT.after.push(fn);

  async function route() {
    const path = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('?')[0].replace(/\/$/, '');
    LT.cur = path;
    document.body.classList.remove('side-open');
    closeModal();
    const main = document.getElementById('main');
    const hit = LT.routes.map((r) => ({ r, m: path.match(r.re) })).find((x) => x.m);
    renderNav();
    LT.after = [];
    if (LT._map) { try { LT._map.remove(); } catch (e) { /* bỏ qua */ } LT._map = null; }
    let html;
    try {
      html = hit ? await hit.r.fn(...hit.m.slice(1)) : `<div class="card"><h2>Không tìm thấy trang</h2><p><a href="#/">Về trang Tổng quan</a></p></div>`;
    } catch (e) {
      html = `<div class="card"><h2>Không mở được trang</h2><p class="err">${esc(e.message)}</p></div>`;
    }
    if (html === null) return; // trang tự xử lý
    main.innerHTML = (DEMO ? `<div class="demo-bar"><b>Bản xem thử.</b> Dữ liệu là mẫu và chỉ lưu trên trình duyệt này. Khi kết nối máy chủ Google, dữ liệu thật sẽ thay thế.</div>` : '') + html;
    LT.after.forEach((fn) => { try { fn(main); } catch (e) { console.error(e); } });
    if (LT._pendingPw) { LT._pendingPw = false; LT.openChangePassword(true); }
    if (LT._scrollTop !== false) window.scrollTo(0, 0);
    LT._scrollTop = true;
  }
  LT.go = route;
  LT.rerender = () => { LT._scrollTop = false; route(); };

  // ====================== TRỢ LÝ ======================
  function openAssistant() {
    let box = document.getElementById('aiBox');
    if (box) { box.remove(); return; }
    box = document.createElement('div');
    box.id = 'aiBox'; box.className = 'ai'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Trợ lý Công tác Đoàn');
    box.innerHTML = `<div class="ai-h"><div><b>Trợ lý Công tác Đoàn</b><small>Tra cứu thông tin Tuổi trẻ Long Trường</small></div><button type="button" aria-label="Đóng trợ lý">✕</button></div>
      <div class="ai-q">${['Lịch tuần này', 'Thường trực Đoàn phường', 'Chiến dịch đang diễn ra', 'Văn bản mới', 'Liên hệ Đoàn phường'].map((q) => `<button type="button">${q}</button>`).join('')}</div>
      <div class="ai-m" aria-live="polite"><div class="msg bot">Xin chào! Mình là Trợ lý Công tác Đoàn phường Long Trường. Bạn có thể hỏi về lịch công tác, tin tức, chiến dịch, văn bản hoặc cách liên hệ.</div></div>
      <form class="ai-f"><input placeholder="Nhập câu hỏi…" aria-label="Câu hỏi" maxlength="500"><button type="submit" aria-label="Gửi">${icon('send', 16)}</button></form>`;
    document.body.appendChild(box);
    const msgs = box.querySelector('.ai-m');
    const add = (html, who) => { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
    const ask = async (q) => {
      q = q.trim(); if (!q) return;
      add(esc(q), 'me');
      const wait = add('Đang tìm…', 'bot');
      let ans = null;
      if (!DEMO) { try { const r = await LT.api('askAssistant', { question: q }); ans = r.answer ? esc(r.answer).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') : null; } catch (e) { /* dùng tìm kiếm nội bộ */ } }
      wait.innerHTML = ans || localAnswer(q);
      msgs.scrollTop = msgs.scrollHeight;
    };
    box.querySelector('.ai-h button').onclick = () => box.remove();
    box.querySelectorAll('.ai-q button').forEach((b) => (b.onclick = () => ask(b.textContent)));
    const f = box.querySelector('form');
    f.onsubmit = (e) => { e.preventDefault(); const i = f.querySelector('input'); ask(i.value); i.value = ''; };
    f.querySelector('input').focus();
  }

  /** Trả lời bằng tìm kiếm trong dữ liệu công khai (không cần AI). */
  function localAnswer(q) {
    const s = q.toLowerCase().normalize('NFC');
    const out = [];
    const nd = (x) => String(x || '').toLowerCase();
    if (/lịch|tuần|họp|hôm nay/.test(s)) {
      const t = today();
      const items = LT.data('LichCongTac').filter((l) => l.ngay >= t).sort((a, b) => (a.ngay + (a.gioBatDau || '')).localeCompare(b.ngay + (b.gioBatDau || ''))).slice(0, 6);
      out.push(items.length ? '<b>Lịch sắp tới:</b>\n' + items.map((l) => `• ${fmtDate(l.ngay)} ${esc(l.gioBatDau || '')} — ${esc(l.tieuDe)}${l.diaDiem ? ' (' + esc(l.diaDiem) + ')' : ''}`).join('\n') : 'Chưa có lịch công tác sắp tới.');
      out.push('<a href="#/lich">Xem toàn bộ lịch</a>');
    } else if (/thường trực|bí thư|cán bộ|ban chấp hành|bch/.test(s)) {
      const ns = LT.data('NhanSu').filter((n) => (n.nhom || []).includes('thuong_truc'));
      out.push(ns.length ? '<b>Thường trực Đoàn phường:</b>\n' + ns.map((n) => `• ${esc(n.hoTen)} — ${esc(n.chucVu)}${n.soDienThoai ? ' · ' + esc(n.soDienThoai) : ''}`).join('\n') : 'Chưa cập nhật danh sách Thường trực.');
      out.push('<a href="#/to-chuc">Xem tổ chức bộ máy</a>');
    } else if (/chiến dịch|tình nguyện|phong trào|mùa hè|xuân/.test(s)) {
      const cd = LT.data('ChienDich').filter((c) => c.trangThai !== 'da_ket_thuc');
      out.push(cd.length ? '<b>Chiến dịch:</b>\n' + cd.map((c) => `• ${esc(c.ten)}${c.tuNgay ? ' (' + fmtDate(c.tuNgay) + ' – ' + fmtDate(c.denNgay) + ')' : ''}`).join('\n') : 'Hiện chưa có chiến dịch đang diễn ra.');
      out.push('<a href="#/chien-dich">Xem chiến dịch</a> · <a href="#/lien-he">Đăng ký tình nguyện</a>');
    } else if (/văn bản|biểu mẫu|kế hoạch|hướng dẫn|mẫu/.test(s)) {
      const vb = LT.data('VanBan').slice(0, 6);
      out.push(vb.length ? '<b>Văn bản mới:</b>\n' + vb.map((v) => `• ${esc(v.ten)}${v.soHieu ? ' (' + esc(v.soHieu) + ')' : ''}`).join('\n') : 'Chưa có văn bản công khai.');
      out.push('<a href="#/van-ban">Kho văn bản</a>');
    } else if (/liên hệ|email|điện thoại|địa chỉ|ở đâu/.test(s)) {
      out.push(`<b>Đoàn phường Long Trường</b>\n${esc(LT.cfg('diaChi'))}\nEmail: <a href="mailto:${esc(LT.cfg('email'))}">${esc(LT.cfg('email'))}</a>\nFanpage: <a href="${esc(LT.cfg('fanpage'))}" target="_blank" rel="noopener">facebook.com/doanphuonglongtruong</a>`);
    } else {
      const words = s.split(/\s+/).filter((w) => w.length > 2);
      const hit = (txt) => words.filter((w) => nd(txt).includes(w)).length;
      const pool = [
        ...LT.data('TinBai').map((t) => ({ s: hit(t.tieuDe + ' ' + t.tomTat), h: `<a href="#/tin/${esc(t.id)}">${esc(t.tieuDe)}</a>` })),
        ...LT.data('VanBan').map((v) => ({ s: hit(v.ten), h: `<a href="#/van-ban">${esc(v.ten)}</a>` })),
        ...LT.data('LichCongTac').map((l) => ({ s: hit(l.tieuDe), h: `${fmtDate(l.ngay)} — ${esc(l.tieuDe)}` }))
      ].filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
      out.push(pool.length ? '<b>Mình tìm thấy:</b>\n' + pool.map((p) => '• ' + p.h).join('\n') : 'Mình chưa tìm thấy thông tin phù hợp. Bạn có thể gửi câu hỏi qua <a href="#/lien-he">Góp ý & Liên hệ</a> hoặc email ' + esc(LT.cfg('email')) + '.');
    }
    return out.join('\n\n');
  }

  // ====================== ĐỒNG HỒ & KHỞI ĐỘNG ======================
  const DOW = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  LT.dow = DOW;
  function tick() {
    const d = new Date();
    document.getElementById('clk').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    document.getElementById('clkDate').textContent = `${DOW[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  LT.start = async function () {
    restoreSession();
    tick(); setInterval(tick, 1000);
    document.getElementById('menuBtn').onclick = () => document.body.classList.toggle('side-open');
    document.getElementById('miniBtn').onclick = () => {
      if (window.innerWidth <= 960) return document.body.classList.remove('side-open');
      document.body.classList.toggle('side-mini');
      try { localStorage.setItem('lt_mini', document.body.classList.contains('side-mini') ? '1' : ''); } catch (e) { /* bỏ qua */ }
    };
    if (localStorage.getItem('lt_mini')) document.body.classList.add('side-mini');
    document.addEventListener('click', (e) => { if (document.body.classList.contains('side-open') && !e.target.closest('.side') && !e.target.closest('#menuBtn')) document.body.classList.remove('side-open'); });
    document.getElementById('loginBtn').onclick = LT.openLogin;
    document.getElementById('userChip').onclick = LT.openLogin;
    document.getElementById('setBtn').onclick = openDisplaySettings;
    document.getElementById('fab').onclick = openAssistant;
    document.getElementById('main').addEventListener('click', (e) => {
      const img = e.target.closest('[data-zoom]');
      if (img) lightbox(img.dataset.zoom || img.src);
    });
    window.addEventListener('hashchange', route);
    try { await LT.loadPublic(); } catch (e) {
      document.getElementById('main').innerHTML = `<div class="card"><h2>Chưa kết nối được máy chủ</h2><p class="err">${esc(e.message)}</p><button class="btn" onclick="location.reload()">Thử lại</button></div>`;
      return;
    }
    if (LT.session) { try { await LT.loadPrivate(); } catch (e) { clearSession(); } }
    renderChrome();
    route();
  };

  function openDisplaySettings() {
    const big = document.documentElement.style.fontSize === '17px';
    modal('Cài đặt hiển thị', `<div style="display:flex;flex-direction:column;gap:12px">
      <label class="chk"><input type="checkbox" id="dsBig" ${big ? 'checked' : ''}> Chữ lớn hơn (dễ đọc)</label>
      <label class="chk"><input type="checkbox" id="dsMini" ${document.body.classList.contains('side-mini') ? 'checked' : ''}> Thu gọn menu bên trái</label>
      <button type="button" class="btn ghost" id="dsRefresh">${icon('clock', 16)} Tải lại dữ liệu mới nhất</button></div>`, [{ t: 'Xong', close: true }], 'sm');
    document.getElementById('dsBig').onchange = (e) => { document.documentElement.style.fontSize = e.target.checked ? '17px' : ''; document.body.style.zoom = e.target.checked ? '1.08' : ''; };
    document.getElementById('dsMini').onchange = (e) => document.body.classList.toggle('side-mini', e.target.checked);
    document.getElementById('dsRefresh').onclick = async () => { closeModal(); await LT.loadPublic(true); if (LT.session) await LT.loadPrivate(); renderChrome(); route(); toast('Đã cập nhật dữ liệu', 'ok'); };
  }

  Object.assign(LT, { esc, safeUrl, num, fmtNum, host, prose, icon, toast, modal, closeModal, confirmBox, lightbox, uploadFile, parseLatLng, localAnswer });
})();
