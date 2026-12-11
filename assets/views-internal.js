/* Các trang nội bộ (cần đăng nhập) và trang quản trị. */
(function () {
  const { esc, safeUrl, num, fmtNum, icon, toast, modal, closeModal, confirmBox } = LT;

  function need(roles) {
    if (!LT.session) return `<div class="card" style="max-width:560px"><h2>Cần đăng nhập</h2><p class="muted">Mục này dành cho cán bộ Đoàn – Hội – Đội. Vui lòng đăng nhập để tiếp tục.</p><button class="btn" type="button" onclick="LT.openLogin()">${icon('key', 16)} Đăng nhập</button></div>`;
    if (roles && !LT.is(...roles)) return `<div class="card" style="max-width:560px"><h2>Không có quyền truy cập</h2><p class="muted">Tài khoản của bạn không được phân quyền xem mục này.</p><a class="btn ghost" href="#/ban-lam-viec">Về Bàn làm việc</a></div>`;
    return '';
  }
  const crumb = (grp, name) => `<div class="crumb"><a href="#/">Trang chủ</a> › ${esc(grp)} › <b>${esc(name)}</b></div>`;
  const fileLink = (f, label = 'Tệp') => { const u = safeUrl(f && (f.url || f)); return u ? `<a class="btn ghost sm" href="${esc(u)}" target="_blank" rel="noopener">${icon('download', 13)} ${esc((f && f.name) || label)}</a>` : ''; };
  const today = () => window.today();
  const unitsFor = (nv) => { const ds = nv.donViNhan || []; return ds.includes('all') ? LT.data('DonVi') : LT.data('DonVi').filter((u) => ds.includes(u.id)); };
  const reportsOf = (nv) => LT.data('BaoCao').filter((b) => b.nhiemVuId === nv.id);
  const dueTag = (d, done) => {
    if (done) return '<span class="tag g">Đã hoàn thành</span>';
    if (!d) return '';
    const n = Math.round((new Date(d) - new Date(today())) / 86400000);
    if (n < 0) return `<span class="tag r">Quá hạn ${-n} ngày</span>`;
    if (n === 0) return '<span class="tag r">Hạn hôm nay</span>';
    if (n <= 3) return `<span class="tag o">Còn ${n} ngày</span>`;
    return `<span class="tag gr">Còn ${n} ngày</span>`;
  };

  function toCsv(rows, cols) {
    const q = (v) => '"' + String(v == null ? '' : (typeof v === 'object' ? (v.url || JSON.stringify(v)) : v)).replace(/"/g, '""') + '"';
    return '﻿' + [cols.map((c) => q(c[1])).join(','), ...rows.map((r) => cols.map((c) => q(typeof c[0] === 'function' ? c[0](r) : r[c[0]])).join(','))].join('\r\n');
  }
  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  LT.exportCsv = function (name) {
    const sch = LT_SCHEMA[name];
    const cols = sch.fields.map((f) => [f.t === 'select' && typeof f.opts === 'string' ? (r) => { const x = LT.find(f.opts, r[f.k]); return x ? x[LT_SCHEMA[f.opts].title] : r[f.k]; } : f.t === 'select' ? (r) => optLabel(f.opts, r[f.k]) || r[f.k] : f.k, f.l]);
    download(name + '-' + today() + '.csv', toCsv(LT.data(name), cols));
  };

  // ---------------- Danh sách quản trị dùng chung ----------------
  LT.adminList = function (name, opts = {}) {
    const sch = LT_SCHEMA[name];
    const q = ((LT._q || {})[name] || '').toLowerCase();
    let rows = opts.rows || LT.data(name);
    if (opts.filter) rows = rows.filter(opts.filter);
    if (q) rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
    const canAdd = !sch.noAdd && opts.canAdd !== false;
    LT.onAfter((root) => {
      const box = root.querySelector(`[data-list="${name}"]`);
      if (!box) return;
      const qi = box.querySelector('[data-q]');
      if (qi) qi.onchange = () => { LT._q = Object.assign(LT._q || {}, { [name]: qi.value }); LT.rerender(); };
      const add = box.querySelector('[data-new]');
      if (add) add.onclick = () => LT.editRecord(name, null, LT.rerender, { preset: opts.preset });
      const ex = box.querySelector('[data-csv]');
      if (ex) ex.onclick = () => LT.exportCsv(name);
      box.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => {
        const r = LT.find(name, b.dataset.open);
        if (opts.onOpen) return opts.onOpen(r);
        LT.editRecord(name, r, LT.rerender, { preset: opts.preset, canDelete: opts.canDelete });
      }));
      if (opts.wire) opts.wire(box);
    });
    const thumbOf = (r) => { const u = r.anhBia || r.anh || (Array.isArray(r.anhKhac) && r.anhKhac[0]); const one = Array.isArray(u) ? u[0] : u; return one ? `<img class="th" src="${esc(safeUrl(one))}" alt="" loading="lazy">` : ''; };
    return `<section class="card" data-list="${name}">
      <div class="toolbar" style="margin-bottom:14px;justify-content:space-between">
        <div class="toolbar"><input class="in" data-q type="search" placeholder="Tìm trong ${esc(sch.ten.toLowerCase())}…" value="${esc((LT._q || {})[name] || '')}" aria-label="Tìm kiếm"><span class="small muted">${rows.length} mục</span></div>
        <div class="toolbar">${opts.extraButtons || ''}${LT.isAdmin() || opts.csv ? `<button type="button" class="btn ghost sm" data-csv>${icon('download', 14)} Xuất Excel (CSV)</button>` : ''}${canAdd ? `<button type="button" class="btn sm" data-new>${icon('plus', 14)} Thêm mới</button>` : ''}</div>
      </div>
      <div class="adm-list">${rows.length ? rows.map((r) => `<div class="adm-i">${thumbOf(r)}<div class="tt"><b>${esc(r[sch.title] || r.ten || '(chưa đặt tên)')}</b><small>${esc((sch.sub && sch.sub(r)) || '')}</small></div>${opts.badge ? opts.badge(r) : ''}${opts.actions ? opts.actions(r) : ''}<button type="button" class="btn ghost sm" data-open="${esc(r.id)}">${opts.openLabel || (icon('edit', 14) + ' Sửa')}</button></div>`).join('') : '<div class="empty">Chưa có dữ liệu.</div>'}</div>
    </section>`;
  };

  // ======================================================================
  // BÀN LÀM VIỆC
  // ======================================================================
  LT.route('ban-lam-viec', () => {
    const g = need(); if (g) return g;
    const u = LT.user();
    const r = LT.role();
    const t = today();
    const tbs = LT.data('ThongBao').filter((x) => !x.unitId || x.unitId === u.unitId || r === 'admin').slice(0, 6);
    const nvs = LT.data('NhiemVu').filter((n) => n.trangThai !== 'hoan_thanh');
    const myNv = r === 'coso' ? nvs.filter((n) => !LT.data('BaoCao').some((b) => b.nhiemVuId === n.id && b.unitId === u.unitId)) : nvs;
    const cards = [];
    if (r === 'admin') {
      const c = (n, f) => (LT.data(n).filter(f || (() => true))).length;
      cards.push(['Góp ý mới', c('GopY', (x) => x.trangThai === 'moi'), '#/quan-tri/GopY', 'chat', '#1D5FD1']);
      cards.push(['Đăng ký tình nguyện mới', c('DangKy', (x) => x.trangThai === 'moi'), '#/quan-tri/DangKy', 'heart', '#DC2626']);
      cards.push(['Tin bài chờ duyệt', c('TinBai', (x) => x.trangThai === 'cho_duyet'), '#/quan-tri/TinBai', 'news', '#F59E0B']);
      cards.push(['Báo cáo chờ duyệt', c('BaoCao', (x) => !x.trangThaiDuyet || x.trangThaiDuyet === 'cho_duyet'), '#/bao-cao', 'report', '#7C3AED']);
      cards.push(['Nhiệm vụ quá hạn', nvs.filter((n) => n.hanChot && n.hanChot < t).length, '#/nhiem-vu', 'task', '#B91C1C']);
    }
    if (r === 'coso') {
      cards.push(['Nhiệm vụ cần thực hiện', myNv.length, '#/nhiem-vu', 'task', '#1D5FD1']);
      cards.push(['Báo cáo đã nộp', LT.data('BaoCao').length, '#/bao-cao', 'report', '#16A34A']);
      cards.push(['Hoạt động của đơn vị', LT.data('HoatDong').filter((h) => h.unitId === u.unitId).length, '#/hoat-dong', 'activity', '#F59E0B']);
    }
    if (['btv', 'bch', 'ubkt'].includes(r)) {
      const voted = LT.data('PhieuBau').filter((p) => p.taiKhoanId === u.id).map((p) => p.bieuQuyetId);
      cards.push(['Biểu quyết chờ ý kiến', LT.data('BieuQuyet').filter((b) => b.trangThai === 'dang_mo' && !voted.includes(b.id) && (b.doiTuong !== 'btv' || r === 'btv')).length, '#/bieu-quyet', 'vote', '#7C3AED']);
    }
    if (r === 'ctv') cards.push(['Tin bài của tôi', LT.data('TinBai').filter((x) => x.createdBy === u.username).length, '#/quan-tri/TinBai', 'news', '#1D5FD1']);
    const lich = LT.data('LichCongTac').filter((l) => l.ngay >= t).sort((a, b) => (a.ngay + (a.gioBatDau || '')).localeCompare(b.ngay + (b.gioBatDau || ''))).slice(0, 5);
    return `${crumb('1. Bàn làm việc', 'Bàn làm việc')}
      <section class="hero"><div class="hero-top"><span class="k">${esc(LT_ROLES[r] || r)}${u.unitId ? ' · ' + esc(unitName(u.unitId)) : ''}</span><h1>Xin chào, ${esc(u.hoTen)}!</h1></div></section>
      ${cards.length ? `<div class="grid" style="--min:220px">${cards.map(([l, n, h, ic, c]) => `<a class="stat" href="${h}" style="color:var(--ink)"><span class="ic" style="background:${c}">${icon(ic, 22)}</span><div><div class="l">${esc(l.toUpperCase())}</div><div class="v" style="color:${c}">${n}</div></div></a>`).join('')}</div>` : ''}
      <div class="row">
        <section class="card"><h2>${r === 'coso' ? 'NHIỆM VỤ ĐƠN VỊ CẦN THỰC HIỆN' : 'NHIỆM VỤ ĐANG TRIỂN KHAI'}</h2><div class="desc">Sắp xếp theo hạn hoàn thành</div>
          ${myNv.length ? myNv.slice(0, 6).map((n) => `<div class="li"><div><b>${esc(n.tieuDe)}</b><div class="small muted">Hạn ${fmtDate(n.hanChot)}</div></div>${dueTag(n.hanChot)}</div>`).join('') : '<div class="empty">Không có nhiệm vụ tồn đọng.</div>'}
          ${r !== 'ctv' ? '<a class="lnk" href="#/nhiem-vu">Xem tất cả nhiệm vụ →</a>' : ''}
        </section>
        <section class="card"><h2>THÔNG BÁO</h2><div class="desc">Thông báo nội bộ và nhắc việc</div>
          ${tbs.length ? tbs.map((x) => `<div class="li"><div><b>${esc(x.tieuDe)}</b><div class="small muted" style="white-space:pre-line">${esc(x.noiDung || '')}</div></div><span class="small muted" style="white-space:nowrap">${fmtDateTime(x.createdAt)}</span></div>`).join('') : '<div class="empty">Chưa có thông báo.</div>'}
          ${LT.isAdmin() ? '<a class="lnk" href="#/quan-tri/ThongBao">Gửi thông báo →</a>' : ''}
        </section>
      </div>
      <section class="card"><h2>LỊCH SẮP TỚI</h2><div class="desc">Lịch công tác của Đoàn phường</div>
        ${lich.length ? lich.map((l) => `<div class="li"><div><b>${esc(l.tieuDe)}</b><div class="small muted">${esc([l.gioBatDau, l.diaDiem].filter(Boolean).join(' · '))}</div></div><span class="tag">${LT.dow[new Date(l.ngay).getDay()]} ${fmtDate(l.ngay)}</span></div>`).join('') : '<div class="empty">Chưa có lịch sắp tới.</div>'}
      </section>`;
  });

  // ======================================================================
  // NHIỆM VỤ
  // ======================================================================
  LT.route('nhiem-vu', () => {
    const g = need(['admin', 'btv', 'bch', 'ubkt', 'coso']); if (g) return g;
    const admin = LT.isAdmin();
    const u = LT.user();
    const show = LT._nvShow || 'dang';
    let nvs = LT.data('NhiemVu');
    nvs = nvs.filter((n) => (show === 'dang' ? n.trangThai !== 'hoan_thanh' : n.trangThai === 'hoan_thanh'));
    LT.onAfter((root) => {
      root.querySelectorAll('[data-nvshow]').forEach((b) => (b.onclick = () => { LT._nvShow = b.dataset.nvshow; LT.rerender(); }));
      const add = root.querySelector('#nvAdd'); if (add) add.onclick = () => LT.editRecord('NhiemVu', null, LT.rerender);
      root.querySelectorAll('[data-nv]').forEach((b) => (b.onclick = () => openTask(b.dataset.nv)));
      root.querySelectorAll('[data-nop]').forEach((b) => (b.onclick = () => submitReport(b.dataset.nop)));
    });
    return `${crumb('1. Bàn làm việc', 'Nhiệm vụ')}
      <div class="page-h"><div><h1>${admin ? 'Giao việc &amp; theo dõi tiến độ' : 'Nhiệm vụ được giao'}</h1><p>${admin ? 'Giao nhiệm vụ cho cơ sở, theo dõi tình hình nộp báo cáo' : 'Các nhiệm vụ Đoàn phường giao cho đơn vị'}</p></div>${admin ? `<button type="button" class="btn" id="nvAdd">${icon('plus', 15)} Giao nhiệm vụ mới</button>` : ''}</div>
      <div class="pills"><button type="button" class="pill ${show === 'dang' ? 'on' : ''}" data-nvshow="dang">Đang thực hiện</button><button type="button" class="pill ${show === 'xong' ? 'on' : ''}" data-nvshow="xong">Đã kết thúc</button></div>
      <section class="card">${nvs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nhiệm vụ</th><th>Hạn</th><th>Mức độ</th><th>${admin || LT.is('btv') ? 'Tiến độ nộp' : 'Tình trạng'}</th><th></th></tr></thead><tbody>${nvs.map((n) => {
        const units = unitsFor(n); const reps = reportsOf(n);
        const done = new Set(reps.map((r) => r.unitId));
        const mine = u.unitId && done.has(u.unitId);
        const md = { khan: '<span class="tag r">Khẩn</span>', quan_trong: '<span class="tag o">Quan trọng</span>' }[n.mucDo] || '<span class="tag gr">Bình thường</span>';
        const prog = admin || LT.is('btv') ? `<div style="display:flex;gap:8px;align-items:center"><div class="bar" style="width:90px"><i style="width:${units.length ? Math.round(([...done].filter((x) => units.some((uu) => uu.id === x)).length / units.length) * 100) : 0}%"></i></div><span class="small"><b>${[...done].filter((x) => units.some((uu) => uu.id === x)).length}</b>/${units.length}</span></div>` : (LT.is('coso') ? (mine ? '<span class="tag g">Đã nộp</span>' : dueTag(n.hanChot)) : dueTag(n.hanChot));
        return `<tr><td><b>${esc(n.tieuDe)}</b>${n.noiDung ? `<div class="small muted" style="max-width:520px">${esc(String(n.noiDung).slice(0, 140))}${String(n.noiDung).length > 140 ? '…' : ''}</div>` : ''}</td><td style="white-space:nowrap">${fmtDate(n.hanChot)}<br>${n.trangThai !== 'hoan_thanh' ? dueTag(n.hanChot) : ''}</td><td>${md}</td><td>${prog}</td><td style="white-space:nowrap"><button type="button" class="btn ghost sm" data-nv="${esc(n.id)}">Chi tiết</button>${LT.is('coso') && n.canBaoCao !== false && n.trangThai !== 'hoan_thanh' ? ` <button type="button" class="btn sm" data-nop="${esc(n.id)}">${mine ? 'Nộp bổ sung' : 'Nộp báo cáo'}</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div>` : '<div class="empty">Không có nhiệm vụ.</div>'}</section>`;
  });

  function openTask(id) {
    const n = LT.find('NhiemVu', id); if (!n) return;
    const admin = LT.isAdmin();
    const units = unitsFor(n); const reps = reportsOf(n);
    const statusRows = (admin || LT.is('btv')) ? `<h3 style="font-size:15px;margin:16px 0 8px">Tình hình thực hiện của đơn vị</h3><div class="tbl-wrap"><table class="tbl" style="min-width:480px"><thead><tr><th>Đơn vị</th><th>Báo cáo</th><th>Duyệt</th></tr></thead><tbody>${units.map((uu) => { const rp = reps.filter((r) => r.unitId === uu.id); return `<tr><td>${esc(uu.ten)}</td><td>${rp.length ? rp.map((r) => `${fmtDateTime(r.createdAt)} ${fileLink(r.tepDinhKem, 'Tệp')}`).join('<br>') : '<span class="tag r">Chưa nộp</span>'}</td><td>${rp.length ? rp.map((r) => ({ da_duyet: '<span class="tag g">Đã duyệt</span>', bo_sung: '<span class="tag o">Bổ sung</span>' }[r.trangThaiDuyet] || '<span class="tag gr">Chờ duyệt</span>')).join('<br>') : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '';
    const btns = [{ t: 'Đóng', cls: 'ghost', close: true }];
    if (admin) {
      btns.unshift({ t: 'Sửa nhiệm vụ', on: () => { closeModal(); LT.editRecord('NhiemVu', n, LT.rerender); } });
      if (n.trangThai !== 'hoan_thanh') btns.unshift({ t: 'Kết thúc nhiệm vụ', cls: 'g', on: async () => { await LT.api('save', { collection: 'NhiemVu', record: { id: n.id, trangThai: 'hoan_thanh' } }); closeModal(); await LT.refreshAfterWrite('NhiemVu'); LT.rerender(); toast('Đã kết thúc nhiệm vụ', 'ok'); } });
    }
    modal(n.tieuDe, `<div style="display:flex;flex-direction:column;gap:8px">
      <div class="small">${dueTag(n.hanChot, n.trangThai === 'hoan_thanh')} <span class="muted">Hạn ${fmtDate(n.hanChot)} · Giao cho: ${(n.donViNhan || []).includes('all') ? 'Tất cả đơn vị' : units.map((x) => esc(x.ten)).join(', ')}</span></div>
      <div class="prose" style="font-size:14.5px">${LT.prose(n.noiDung || '')}</div>${fileLink(n.tepDinhKem, 'Văn bản kèm theo')}${statusRows}</div>`, btns);
  }

  function submitReport(nvId) {
    const n = LT.find('NhiemVu', nvId);
    LT.editRecord('BaoCao', null, LT.rerender, { preset: { nhiemVuId: nvId, ky: 'nhiem_vu', tieuDe: 'Báo cáo: ' + (n ? n.tieuDe : '') } });
  }

  // ======================================================================
  // BÁO CÁO
  // ======================================================================
  LT.route('bao-cao', () => {
    const g = need(['admin', 'btv', 'coso']); if (g) return g;
    const admin = LT.isAdmin();
    const st = LT._bcSt || 'all';
    const filter = (r) => st === 'all' || (st === 'cho' ? (!r.trangThaiDuyet || r.trangThaiDuyet === 'cho_duyet') : r.trangThaiDuyet === st);
    const badge = (r) => ({ da_duyet: '<span class="tag g">Đã duyệt</span>', bo_sung: '<span class="tag o">Cần bổ sung</span>' }[r.trangThaiDuyet] || '<span class="tag gr">Chờ duyệt</span>');
    LT.onAfter((root) => root.querySelectorAll('[data-bcst]').forEach((b) => (b.onclick = () => { LT._bcSt = b.dataset.bcst; LT.rerender(); })));
    return `${crumb('1. Bàn làm việc', 'Báo cáo định kỳ')}
      <div class="page-h"><div><h1>Báo cáo định kỳ</h1><p>${admin ? 'Tiếp nhận, duyệt báo cáo quý, 6 tháng, năm và báo cáo theo nhiệm vụ của cơ sở' : 'Báo cáo quý, 6 tháng, năm và báo cáo theo nhiệm vụ của đơn vị'}</p></div></div>
      <div class="pills">${[['all', 'Tất cả'], ['cho', 'Chờ duyệt'], ['da_duyet', 'Đã duyệt'], ['bo_sung', 'Cần bổ sung']].map(([k, l]) => `<button type="button" class="pill ${st === k ? 'on' : ''}" data-bcst="${k}">${l}</button>`).join('')}</div>
      ${LT.adminList('BaoCao', { filter, badge, canAdd: LT.is('admin', 'coso'), csv: true, openLabel: admin ? 'Duyệt / Sửa' : 'Xem / Sửa', actions: (r) => fileLink(r.tepDinhKem, 'Tệp'), canDelete: true })}`;
  });

  // ======================================================================
  // BIỂU QUYẾT
  // ======================================================================
  LT.route('bieu-quyet', () => {
    const g = need(['admin', 'btv', 'bch', 'ubkt']); if (g) return g;
    const u = LT.user(); const r = LT.role();
    const list = LT.data('BieuQuyet');
    const votes = LT.data('PhieuBau');
    LT.onAfter((root) => {
      const add = root.querySelector('#bqAdd'); if (add) add.onclick = () => LT.editRecord('BieuQuyet', null, LT.rerender);
      root.querySelectorAll('[data-bqedit]').forEach((b) => (b.onclick = () => LT.editRecord('BieuQuyet', LT.find('BieuQuyet', b.dataset.bqedit), LT.rerender)));
      root.querySelectorAll('[data-vote]').forEach((b) => (b.onclick = async () => {
        const [id, ch] = [b.dataset.vote, b.dataset.ch];
        const md = modal('Xác nhận biểu quyết', `<p style="margin:0 0 10px">Đồng chí chọn: <b>${esc(ch)}</b></p><div class="fld"><label for="vYk">Ý kiến${/khác/i.test(ch) ? ' (bắt buộc)' : ' (không bắt buộc)'}</label><textarea class="in" id="vYk" rows="3" maxlength="1000"></textarea></div><div class="err" id="vErr"></div>`, [
          { t: 'Hủy', cls: 'ghost', close: true },
          { t: 'Biểu quyết', on: async () => {
            const yKien = md.querySelector('#vYk').value.trim();
            if (/khác/i.test(ch) && !yKien) { md.querySelector('#vErr').textContent = 'Vui lòng ghi ý kiến'; return; }
            try { await LT.api('vote', { bieuQuyetId: id, luaChon: ch, yKien }); closeModal(); await LT.loadPrivate(); toast('Đã ghi nhận biểu quyết', 'ok'); LT.rerender(); } catch (e) { md.querySelector('#vErr').textContent = e.message; }
          } }
        ], 'sm');
      }));
    });
    return `${crumb('1. Bàn làm việc', 'Biểu quyết, lấy ý kiến')}
      <div class="page-h"><div><h1>Biểu quyết, lấy ý kiến trực tuyến</h1><p>Lấy ý kiến Ban Thường vụ, Ban Chấp hành Đoàn phường</p></div>${LT.isAdmin() ? `<button type="button" class="btn" id="bqAdd">${icon('plus', 15)} Tạo phiên biểu quyết</button>` : ''}</div>
      ${list.length ? list.map((b) => {
        const opts = b.luaChon && b.luaChon.length ? b.luaChon : ['Đồng ý', 'Không đồng ý', 'Ý kiến khác'];
        const vs = votes.filter((v) => v.bieuQuyetId === b.id);
        const mine = vs.find((v) => v.taiKhoanId === u.id);
        const eligible = r === 'admin' || b.doiTuong !== 'btv' || r === 'btv';
        const open = b.trangThai === 'dang_mo' && (!b.hanChot || b.hanChot >= today());
        return `<section class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><span class="tag ${open ? 'g' : 'gr'}">${open ? 'Đang mở' : 'Đã đóng'}</span> <span class="tag">${b.doiTuong === 'btv' ? 'Ban Thường vụ' : 'Ban Chấp hành'}</span> <span class="small muted">Hạn ${fmtDate(b.hanChot) || '—'}</span></div>${LT.isAdmin() ? `<button type="button" class="btn ghost sm" data-bqedit="${esc(b.id)}">${icon('edit', 14)} Sửa</button>` : ''}</div>
          <h2 style="text-transform:none;font-size:19px;margin:10px 0 6px">${esc(b.tieuDe)}</h2><div class="prose" style="font-size:14.5px">${LT.prose(b.noiDung || '')}</div>${fileLink(b.tep, 'Tài liệu')}
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin:14px 0">${opts.map((o) => `<button type="button" class="btn ${mine && mine.luaChon === o ? '' : 'ghost'}" ${open && eligible ? '' : 'disabled'} data-vote="${esc(b.id)}" data-ch="${esc(o)}">${mine && mine.luaChon === o ? '✓ ' : ''}${esc(o)}</button>`).join('')}</div>
          ${mine ? `<div class="small muted">Đồng chí đã biểu quyết: <b>${esc(mine.luaChon)}</b>${open ? ' (có thể đổi trước khi đóng)' : ''}</div>` : (eligible ? '' : '<div class="small muted">Phiên này dành cho Ban Thường vụ.</div>')}
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">${opts.map((o) => { const c = vs.filter((v) => v.luaChon === o).length; const p = vs.length ? Math.round((c / vs.length) * 100) : 0; return `<div><div class="kv"><span>${esc(o)}</span><b>${c} phiếu · ${p}%</b></div><div class="bar" style="height:8px"><i style="width:${p}%"></i></div></div>`; }).join('')}</div>
          <details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:700">Danh sách đã biểu quyết (${vs.length})</summary><div class="small" style="margin-top:8px">${vs.map((v) => `${esc(v.hoTen)}: <b>${esc(v.luaChon)}</b>${v.yKien ? ' — ' + esc(v.yKien) : ''}`).join('<br>') || 'Chưa có.'}</div></details>
        </section>`;
      }).join('') : '<div class="empty">Chưa có phiên biểu quyết.</div>'}`;
  });

  // ======================================================================
  // CHẤM ĐIỂM THI ĐUA
  // ======================================================================
  LT.route('cham-diem', () => {
    const g = need(['admin', 'btv', 'coso']); if (g) return g;
    const years = [...new Set(LT.data('TieuChi').map((t) => String(t.nam)))].sort().reverse();
    const yr = LT._cdYear || years[0] || String(new Date().getFullYear());
    const tcs = LT.data('TieuChi').filter((t) => String(t.nam) === yr);
    const max = tcs.reduce((a, t) => a + num(t.diemToiDa), 0);
    const u = LT.user();
    LT.onAfter((root) => {
      root.querySelectorAll('[data-cdyr]').forEach((b) => (b.onclick = () => { LT._cdYear = b.dataset.cdyr; LT.rerender(); }));
      root.querySelectorAll('[data-score]').forEach((b) => (b.onclick = () => openScore(b.dataset.score, yr)));
    });
    let body;
    if (LT.is('coso')) {
      const cd = LT.data('ChamDiem').find((c) => c.unitId === u.unitId && String(c.nam) === yr);
      body = `<section class="card"><h2>ĐƠN VỊ TỰ CHẤM ĐIỂM NĂM ${esc(yr)}</h2><div class="desc">${esc(unitName(u.unitId))} · Bộ tiêu chí ${tcs.length} nội dung, tổng ${max} điểm</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center"><div class="stat" style="flex:0 0 auto"><div><div class="l">TỰ CHẤM</div><div class="v" style="color:var(--blue)">${cd ? fmtNum(cd.tongTuCham) : '—'}<span class="small muted">/${max}</span></div></div></div>
        <div class="stat" style="flex:0 0 auto"><div><div class="l">THẨM ĐỊNH</div><div class="v" style="color:var(--green)">${cd && cd.tongThamDinh !== undefined && cd.tongThamDinh !== '' ? fmtNum(cd.tongThamDinh) : '—'}</div><div class="s">${cd && cd.xepLoai ? esc(xepLoaiLabel(cd.xepLoai)) : 'Chưa thẩm định'}</div></div></div>
        <button type="button" class="btn" data-score="${esc(u.unitId)}" ${tcs.length ? '' : 'disabled'}>${icon('edit', 15)} ${cd ? 'Cập nhật bảng điểm' : 'Bắt đầu tự chấm'}</button></div>
        ${cd && cd.nhanXetThamDinh ? `<div class="demo-bar" style="margin-top:14px"><b>Nhận xét của Thường trực:</b> ${esc(cd.nhanXetThamDinh)}</div>` : ''}</section>`;
    } else {
      const units = LT.data('DonVi');
      const cds = LT.data('ChamDiem').filter((c) => String(c.nam) === yr);
      body = `<section class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h2>TỔNG HỢP CHẤM ĐIỂM NĂM ${esc(yr)}</h2><div class="desc">${tcs.length} tiêu chí · tổng ${max} điểm · ${cds.length}/${units.length} đơn vị đã nộp</div></div>${LT.isAdmin() ? `<div class="toolbar"><a class="btn ghost sm" href="#/quan-tri/TieuChi">${icon('list', 14)} Quản lý bộ tiêu chí</a><button type="button" class="btn o sm" id="cdPublish">${icon('award', 14)} Công bố xếp loại lên Bảng vàng</button></div>` : ''}</div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Đơn vị</th><th class="n">Tự chấm</th><th class="n">Thẩm định</th><th>Xếp loại</th><th></th></tr></thead><tbody>${units.map((uu) => { const c = cds.find((x) => x.unitId === uu.id); return `<tr><td><b>${esc(uu.ten)}</b></td><td class="n">${c ? fmtNum(c.tongTuCham) : '<span class="tag r">Chưa nộp</span>'}</td><td class="n">${c && c.tongThamDinh !== '' && c.tongThamDinh != null ? '<b>' + fmtNum(c.tongThamDinh) + '</b>' : '—'}</td><td>${c && c.xepLoai ? esc(xepLoaiLabel(c.xepLoai)) : ''}</td><td>${LT.isAdmin() ? `<button type="button" class="btn ghost sm" data-score="${esc(uu.id)}">${c ? 'Thẩm định' : 'Chấm thay'}</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div></section>`;
      LT.onAfter((root) => {
        const pb = root.querySelector('#cdPublish');
        if (pb) pb.onclick = async () => {
          const ready = cds.filter((c) => c.xepLoai);
          if (!ready.length) return toast('Chưa có đơn vị nào được xếp loại', 'err');
          if (!(await confirmBox(`Công bố ${ready.length} kết quả xếp loại năm ${yr} lên trang công khai?`, 'Công bố', 'o'))) return;
          const existing = LT.data('XepLoai').filter((x) => String(x.nam) === yr);
          for (const c of ready) {
            const ex = existing.find((x) => x.unitId === c.unitId);
            await LT.api('save', { collection: 'XepLoai', record: { id: ex ? ex.id : undefined, unitId: c.unitId, tenDonVi: unitName(c.unitId), nam: Number(yr), xepLoai: c.xepLoai } });
          }
          await LT.refreshAfterWrite('XepLoai'); toast('Đã công bố lên Bảng vàng', 'ok'); LT.rerender();
        };
      });
    }
    return `${crumb('2. Tổ chức & Phong trào', 'Chấm điểm thi đua')}
      <div class="page-h"><div><h1>Chấm điểm thi đua</h1><p>Cơ sở tự chấm theo bộ tiêu chí, Thường trực thẩm định và xếp loại</p></div></div>
      ${years.length > 1 ? `<div class="pills">${years.map((y) => `<button type="button" class="pill ${y === yr ? 'on' : ''}" data-cdyr="${esc(y)}">Năm ${esc(y)}</button>`).join('')}</div>` : ''}
      ${tcs.length ? body : `<div class="card"><div class="empty">Chưa có bộ tiêu chí năm ${esc(yr)}. ${LT.isAdmin() ? '<a href="#/quan-tri/TieuChi">Nhập bộ tiêu chí</a>' : 'Thường trực sẽ cập nhật bộ tiêu chí.'}</div></div>`}`;
  });

  function openScore(unitId, yr) {
    const tcs = LT.data('TieuChi').filter((t) => String(t.nam) === String(yr));
    const cd = LT.data('ChamDiem').find((c) => c.unitId === unitId && String(c.nam) === String(yr)) || {};
    const admin = LT.isAdmin();
    const d = cd.diem || {}, mc = cd.minhChung || {}, td = cd.diemThamDinh || {};
    let group = '';
    const rows = tcs.map((t) => {
      const gh = t.nhom && t.nhom !== group ? `<tr><td colspan="${admin ? 5 : 4}" style="background:#F5F8FD;font-weight:800">${esc(t.nhom)}</td></tr>` : '';
      group = t.nhom || group;
      return `${gh}<tr><td>${esc(t.ten)}${t.huongDan ? `<div class="small muted">${esc(t.huongDan)}</div>` : ''}</td><td class="n">${fmtNum(t.diemToiDa)}</td>
        <td><input class="in" style="width:86px" type="number" step="0.25" min="0" max="${esc(t.diemToiDa)}" data-d="${esc(t.id)}" value="${esc(d[t.id] ?? '')}" ${admin && cd.id && cd.createdBy !== LT.user().username ? '' : ''} aria-label="Điểm tự chấm"></td>
        <td><input class="in" style="min-width:160px" data-mc="${esc(t.id)}" value="${esc(mc[t.id] || '')}" placeholder="Link minh chứng" aria-label="Minh chứng"></td>
        ${admin ? `<td><input class="in" style="width:86px" type="number" step="0.25" min="0" max="${esc(t.diemToiDa)}" data-td="${esc(t.id)}" value="${esc(td[t.id] ?? '')}" aria-label="Điểm thẩm định"></td>` : ''}</tr>`;
    }).join('');
    const m = modal(`Bảng điểm thi đua ${yr} — ${unitName(unitId)}`, `<div class="tbl-wrap"><table class="tbl" style="min-width:${admin ? 760 : 620}px"><thead><tr><th>Tiêu chí</th><th class="n">Tối đa</th><th>Tự chấm</th><th>Minh chứng</th>${admin ? '<th>Thẩm định</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>
      <div style="display:flex;gap:16px;margin-top:12px;flex-wrap:wrap" class="small"><span>Tổng tự chấm: <b id="sumD">0</b></span>${admin ? '<span>Tổng thẩm định: <b id="sumT">0</b></span>' : ''}</div>
      ${admin ? `<div class="form" style="margin-top:14px"><div class="fld"><label for="xl">Xếp loại</label><select class="in" id="xl"><option value="">— Chưa xếp loại —</option>${LT_SCHEMA.XepLoai.fields[3].opts.map((o) => `<option value="${o.v}" ${cd.xepLoai === o.v ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select></div><div class="fld full"><label for="nx">Nhận xét thẩm định</label><textarea class="in" id="nx" rows="3">${esc(cd.nhanXetThamDinh || '')}</textarea></div></div>` : ''}
      <div class="err" id="scErr"></div>`, [{ t: 'Hủy', cls: 'ghost', close: true }, { t: 'Lưu bảng điểm', on: save }]);
    m.querySelector('.modal').style.maxWidth = '980px';
    const sum = (attr) => [...m.querySelectorAll(`[${attr}]`)].reduce((a, i) => a + num(i.value), 0);
    const upd = () => { m.querySelector('#sumD').textContent = sum('data-d'); const s = m.querySelector('#sumT'); if (s) s.textContent = sum('data-td'); };
    m.addEventListener('input', upd); upd();
    async function save() {
      const obj = (attr) => Object.fromEntries([...m.querySelectorAll(`[${attr}]`)].filter((i) => i.value !== '').map((i) => [i.getAttribute(attr), attr === 'data-mc' ? i.value.trim() : num(i.value)]));
      const over = tcs.find((t) => num((m.querySelector(`[data-d="${CSS.escape(t.id)}"]`) || {}).value) > num(t.diemToiDa) || num((m.querySelector(`[data-td="${CSS.escape(t.id)}"]`) || {}).value) > num(t.diemToiDa));
      if (over) { m.querySelector('#scErr').textContent = 'Điểm vượt quá điểm tối đa ở tiêu chí: ' + over.ten; return; }
      const rec = { id: cd.id, unitId, nam: Number(yr), diem: obj('data-d'), minhChung: obj('data-mc'), tongTuCham: sum('data-d'), trangThai: 'da_nop' };
      if (admin) { const t = obj('data-td'); rec.diemThamDinh = t; rec.tongThamDinh = Object.keys(t).length ? sum('data-td') : ''; rec.xepLoai = m.querySelector('#xl').value; rec.nhanXetThamDinh = m.querySelector('#nx').value; }
      try { await LT.api('save', { collection: 'ChamDiem', record: rec }); closeModal(); await LT.loadPrivate(); toast('Đã lưu bảng điểm', 'ok'); LT.rerender(); } catch (e) { m.querySelector('#scErr').textContent = e.message; }
    }
  }

  // ======================================================================
  // HOẠT ĐỘNG & ĐIỂM DANH
  // ======================================================================
  LT.route('hoat-dong', () => {
    const g = need(['admin', 'coso']); if (g) return g;
    const u = LT.user();
    const rows = LT.isAdmin() ? LT.data('HoatDong') : LT.data('HoatDong').filter((h) => h.unitId === u.unitId);
    const actions = (h) => `${h.formUrl ? `<a class="btn ghost sm" href="${esc(safeUrl(h.formUrl))}" target="_blank" rel="noopener">Form</a><button type="button" class="btn ghost sm" data-qr="${esc(h.id)}">QR</button><span class="tag g">${fmtNum(h.soLuotDiemDanh || 0)} lượt</span><button type="button" class="btn ghost sm" data-sync="${esc(h.id)}" aria-label="Cập nhật lượt điểm danh">↻</button>` : `<button type="button" class="btn ghost sm" data-form="${esc(h.id)}">${icon('list', 13)} Tạo điểm danh</button>`}`;
    return `${crumb('2. Tổ chức & Phong trào', 'Hoạt động & Điểm danh')}
      <div class="page-h"><div><h1>Hoạt động &amp; Điểm danh</h1><p>Cập nhật hoạt động, tạo Google Form điểm danh kèm mã QR, tự đếm lượt tham gia</p></div></div>
      ${LT.adminList('HoatDong', { rows, actions, csv: true, preset: LT.is('coso') ? { unitId: u.unitId } : undefined, wire: (box) => {
        box.querySelectorAll('[data-form]').forEach((b) => (b.onclick = async () => { b.disabled = true; b.textContent = 'Đang tạo…'; try { const r = await LT.api('createAttendanceForm', { hoatDongId: b.dataset.form }); await LT.refreshAfterWrite('HoatDong'); LT.rerender(); showQr(r.formUrl); } catch (e) { toast(e.message, 'err'); b.disabled = false; b.textContent = 'Tạo điểm danh'; } }));
        box.querySelectorAll('[data-sync]').forEach((b) => (b.onclick = async () => { try { const r = await LT.api('syncAttendance', { hoatDongId: b.dataset.sync }); await LT.refreshAfterWrite('HoatDong'); LT.rerender(); toast('Đã có ' + r.soLuotDiemDanh + ' lượt điểm danh', 'ok'); } catch (e) { toast(e.message, 'err'); } }));
        box.querySelectorAll('[data-qr]').forEach((b) => (b.onclick = () => showQr(LT.find('HoatDong', b.dataset.qr).formUrl)));
      } })}`;
  });
  function showQr(url) {
    const qr = 'https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=10&data=' + encodeURIComponent(url);
    modal('Mã QR điểm danh', `<div style="text-align:center"><img src="${esc(qr)}" alt="Mã QR điểm danh" width="300" height="300" style="border-radius:12px;border:1px solid var(--line)"><p class="small muted" style="word-break:break-all">${esc(url)}</p><p class="small">Chiếu mã này cho người tham gia quét bằng điện thoại. Lượt điểm danh tự cập nhật mỗi giờ.</p></div>`, [{ t: 'Mở ảnh QR để in', cls: 'ghost', on: () => window.open(qr, '_blank') }, { t: 'Đóng', close: true }], 'sm');
  }

  // ======================================================================
  // ĐOÀN VIÊN – HỘI VIÊN – ĐỘI VIÊN
  // ======================================================================
  LT.route('doan-vien', () => {
    const g = need(['admin', 'btv', 'bch', 'coso']); if (g) return g;
    const loai = LT._dvLoai || 'all';
    const unit = LT._dvUnit || 'all';
    const all = LT.data('DoanVien');
    const filter = (r) => (loai === 'all' || (r.loai || 'doan_vien') === loai) && (unit === 'all' || r.unitId === unit);
    const canWrite = LT.is('admin', 'coso');
    LT.onAfter((root) => {
      root.querySelectorAll('[data-dvl]').forEach((b) => (b.onclick = () => { LT._dvLoai = b.dataset.dvl; LT.rerender(); }));
      const s = root.querySelector('#dvUnit'); if (s) s.onchange = () => { LT._dvUnit = s.value; LT.rerender(); };
      const im = root.querySelector('#dvImport'); if (im) im.onclick = importMembers;
    });
    const cnt = (k) => all.filter((r) => (r.loai || 'doan_vien') === k && r.trangThai !== 'da_chuyen').length;
    return `${crumb('2. Tổ chức & Phong trào', 'Đoàn viên – Hội viên – Đội viên')}
      <div class="page-h"><div><h1>Quản lý Đoàn viên – Hội viên – Đội viên</h1><p>Thông tin cá nhân chỉ hiển thị trong hệ thống nội bộ, không công khai</p></div></div>
      <div class="grid" style="--min:200px">${[['doan_vien', 'ĐOÀN VIÊN', '#1D5FD1'], ['hoi_vien', 'HỘI VIÊN', '#16A34A'], ['doi_vien', 'ĐỘI VIÊN', '#DC2626']].map(([k, l, c]) => `<div class="stat"><div><div class="l">${l} ĐANG SINH HOẠT</div><div class="v" style="color:${c}">${fmtNum(cnt(k))}</div></div></div>`).join('')}</div>
      <div class="card" style="padding:14px;display:flex;gap:12px;flex-wrap:wrap;align-items:center"><div class="pills">${[['all', 'Tất cả'], ...LT_OPTS.LOAI_DV.map((o) => [o.v, o.l])].map(([k, l]) => `<button type="button" class="pill ${loai === k ? 'on' : ''}" data-dvl="${k}">${esc(l)}</button>`).join('')}</div>
        ${LT.is('coso') ? '' : `<select class="in" id="dvUnit" style="max-width:280px" aria-label="Lọc theo đơn vị"><option value="all">Tất cả đơn vị</option>${LT.data('DonVi').map((u) => `<option value="${esc(u.id)}" ${unit === u.id ? 'selected' : ''}>${esc(u.ten)}</option>`).join('')}</select>`}</div>
      ${LT.adminList('DoanVien', { filter, canAdd: canWrite, csv: true, preset: LT.is('coso') ? { unitId: LT.user().unitId } : undefined, extraButtons: canWrite ? `<button type="button" class="btn ghost sm" id="dvImport">${icon('download', 14)} Nhập từ Excel</button>` : '', openLabel: canWrite ? undefined : 'Xem', canDelete: canWrite })}`;
  });

  function importMembers() {
    const m = modal('Nhập danh sách từ Excel', `<div style="display:flex;flex-direction:column;gap:10px">
      <p class="small" style="margin:0">Trong Excel, chọn các cột theo đúng thứ tự: <b>Họ và tên · Ngày sinh · Giới tính · Đối tượng (Đoàn viên/Hội viên/Đội viên) · Số điện thoại · Nghề nghiệp/Trường</b>, sao chép (Ctrl+C) rồi dán vào ô dưới.</p>
      ${LT.isAdmin() ? `<div class="fld"><label for="imU">Đơn vị sinh hoạt</label><select class="in" id="imU">${LT.data('DonVi').map((u) => `<option value="${esc(u.id)}">${esc(u.ten)}</option>`).join('')}</select></div>` : ''}
      <textarea class="in" id="imTxt" rows="10" placeholder="Nguyễn Văn A	15/03/2001	Nam	Đoàn viên	0901234567	Sinh viên"></textarea><div class="small muted" id="imInfo"></div><div class="err" id="imErr"></div></div>`, [{ t: 'Hủy', cls: 'ghost', close: true }, { t: 'Nhập dữ liệu', on: run }]);
    const ta = m.querySelector('#imTxt');
    const parse = () => ta.value.split(/\r?\n/).map((l) => l.split('\t')).filter((c) => c[0] && c[0].trim() && !/^họ/i.test(c[0].trim()));
    ta.oninput = () => (m.querySelector('#imInfo').textContent = parse().length + ' dòng hợp lệ');
    async function run() {
      const rows = parse();
      if (!rows.length) return;
      const unitId = LT.isAdmin() ? m.querySelector('#imU').value : LT.user().unitId;
      const dmy = (s) => { const x = String(s || '').trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return x ? `${x[3]}-${pad(x[2])}-${pad(x[1])}` : (/^\d{4}-\d{2}-\d{2}$/.test(String(s).trim()) ? String(s).trim() : ''); };
      const loai = (s) => /hội/i.test(s) ? 'hoi_vien' : /đội/i.test(s) ? 'doi_vien' : 'doan_vien';
      const btn = m.querySelector('.modal-f .btn:last-child'); btn.disabled = true;
      let ok = 0;
      for (const c of rows) {
        try {
          await LT.api('save', { collection: 'DoanVien', record: { hoTen: c[0].trim(), ngaySinh: dmy(c[1]), gioiTinh: /nữ/i.test(c[2] || '') ? 'nu' : (c[2] ? 'nam' : ''), loai: loai(c[3] || ''), soDienThoai: (c[4] || '').trim(), ngheNghiep: (c[5] || '').trim(), unitId, trangThai: 'dang_sinh_hoat' } });
          ok++; btn.textContent = `Đã nhập ${ok}/${rows.length}…`;
        } catch (e) { m.querySelector('#imErr').textContent = e.message; break; }
      }
      closeModal(); await LT.loadPrivate(); toast(`Đã nhập ${ok} người`, 'ok'); LT.rerender();
    }
  }

  // ======================================================================
  // KIỂM TRA, GIÁM SÁT & KHEN THƯỞNG
  // ======================================================================
  LT.route('kiem-tra', () => {
    const g = need(['admin', 'btv', 'ubkt']); if (g) return g;
    const tab = LT._ktTab || 'kt';
    LT.onAfter((root) => root.querySelectorAll('[data-kt]').forEach((b) => (b.onclick = () => { LT._ktTab = b.dataset.kt; LT.rerender(); })));
    return `${crumb('2. Tổ chức & Phong trào', 'Kiểm tra, giám sát')}
      <div class="page-h"><div><h1>Kiểm tra, giám sát &amp; Khen thưởng</h1><p>Hồ sơ Ủy ban Kiểm tra và hồ sơ khen thưởng</p></div></div>
      <div class="pills"><button type="button" class="pill ${tab === 'kt' ? 'on' : ''}" data-kt="kt">Kiểm tra, giám sát</button><button type="button" class="pill ${tab === 'khen' ? 'on' : ''}" data-kt="khen">Khen thưởng</button></div>
      ${tab === 'kt' ? LT.adminList('KiemTra', { canAdd: LT.is('admin', 'ubkt'), csv: true, actions: (r) => fileLink(r.tep, 'Hồ sơ') }) : LT.adminList('KhenThuong', { canAdd: LT.isAdmin(), csv: true, actions: (r) => fileLink(r.tep, 'Quyết định') })}`;
  });

  // ======================================================================
  // QUẢN TRỊ NỘI DUNG
  // ======================================================================
  const CONTENT = [
    ['TinBai', 'Tin bài'], ['LichCongTac', 'Lịch công tác'], ['NhanSu', 'Nhân sự'], ['DonVi', 'Đơn vị trực thuộc'],
    ['ChienDich', 'Chiến dịch'], ['HoatDong', 'Hoạt động'], ['VinhDanh', 'Góc vinh danh'], ['XepLoai', 'Xếp loại thi đua'],
    ['ChiTieu', 'Chỉ tiêu năm'], ['BanDo', 'Bản đồ số'], ['VanBan', 'Văn bản'], ['LienKet', 'Liên kết'],
    ['GopY', 'Góp ý'], ['DangKy', 'Đăng ký tình nguyện'], ['ThongBao', 'Thông báo nội bộ'], ['NhiemVu', 'Nhiệm vụ'],
    ['TieuChi', 'Bộ tiêu chí thi đua'], ['KhenThuong', 'Khen thưởng'], ['KiemTra', 'Kiểm tra, giám sát'], ['BieuQuyet', 'Biểu quyết']
  ];
  LT.route('quan-tri', () => {
    const g = need(['admin']); if (g) return g;
    return `${crumb('5. Quản trị hệ thống', 'Quản lý nội dung')}
      <div class="page-h"><div><h1>Quản lý nội dung</h1><p>Thêm, sửa, xóa mọi nội dung trên cổng thông tin. Thay đổi hiển thị công khai ngay sau khi lưu.</p></div></div>
      <div class="grid" style="--min:230px">${CONTENT.map(([k, l]) => { const s = LT_SCHEMA[k]; const n = LT.data(k).length; const pend = k === 'TinBai' ? LT.data(k).filter((x) => x.trangThai === 'cho_duyet').length : (k === 'GopY' || k === 'DangKy') ? LT.data(k).filter((x) => x.trangThai === 'moi').length : 0; return `<a class="quick" href="#/quan-tri/${k}"><span class="ic" style="background:var(--blueSoft);color:var(--blue)">${icon(s.icon, 20)}</span><span style="flex:1"><b>${esc(l)}</b><small>${n} mục</small></span>${pend ? `<span class="tag r">${pend} mới</span>` : ''}</a>`; }).join('')}</div>`;
  });

  LT.route('quan-tri/:name', (name) => {
    const sch = LT_SCHEMA[name];
    if (!sch) return '<div class="card">Không có mục này.</div>';
    const isCtvNews = name === 'TinBai' && LT.is('ctv', 'coso');
    const g = need(isCtvNews ? ['admin', 'ctv', 'coso'] : ['admin']); if (g) return g;
    const opts = {};
    if (name === 'TinBai') {
      const st = LT._tbSt || 'all';
      opts.filter = (r) => st === 'all' || r.trangThai === st;
      opts.badge = (r) => ({ da_dang: '<span class="tag g">Đã đăng</span>', cho_duyet: '<span class="tag o">Chờ duyệt</span>', an: '<span class="tag gr">Ẩn</span>' }[r.trangThai] || '');
      if (LT.isAdmin()) opts.actions = (r) => r.trangThai === 'cho_duyet' ? `<button type="button" class="btn g sm" data-approve="${esc(r.id)}">Duyệt đăng</button>` : '';
      if (!LT.isAdmin()) opts.filter = (r) => r.createdBy === LT.user().username;
      opts.wire = (box) => box.querySelectorAll('[data-approve]').forEach((b) => (b.onclick = async () => { await LT.api('save', { collection: 'TinBai', record: { id: b.dataset.approve, trangThai: 'da_dang' } }); await LT.refreshAfterWrite('TinBai'); toast('Đã đăng tin', 'ok'); LT.rerender(); }));
      LT.onAfter((root) => root.querySelectorAll('[data-tbst]').forEach((b) => (b.onclick = () => { LT._tbSt = b.dataset.tbst; LT.rerender(); })));
    }
    if (name === 'GopY' || name === 'DangKy') opts.badge = (r) => (r.trangThai === 'moi' ? '<span class="tag r">Mới</span>' : '<span class="tag g">Đã xử lý</span>');
    if (['VanBan', 'KiemTra', 'KhenThuong'].includes(name)) opts.actions = (r) => fileLink(r.tep, 'Tệp');
    const st = LT._tbSt || 'all';
    return `${crumb(LT.isAdmin() ? '5. Quản trị hệ thống' : '3. Truyền thông', sch.ten)}
      <div class="page-h"><div><h1>${esc(sch.ten)}</h1><p>${isCtvNews ? 'Bài viết của bạn sẽ được Thường trực duyệt trước khi đăng công khai.' : 'Bấm "Sửa" để chỉnh nội dung, "Thêm mới" để tạo mục mới.'}</p></div>${LT.isAdmin() ? '<a class="btn ghost sm" href="#/quan-tri">← Tất cả mục</a>' : ''}</div>
      ${name === 'TinBai' && LT.isAdmin() ? `<div class="pills">${[['all', 'Tất cả'], ['cho_duyet', 'Chờ duyệt'], ['da_dang', 'Đã đăng'], ['an', 'Ẩn']].map(([k, l]) => `<button type="button" class="pill ${st === k ? 'on' : ''}" data-tbst="${k}">${l}</button>`).join('')}</div>` : ''}
      ${LT.adminList(name, opts)}`;
  });

  // ======================================================================
  // TÀI KHOẢN
  // ======================================================================
  LT.route('tai-khoan', () => {
    const g = need(['admin']); if (g) return g;
    const showTemp = (u, p) => modal('Mật khẩu tạm', `<p style="margin:0 0 10px">Gửi cho <b>${esc(u)}</b> thông tin đăng nhập sau. Mật khẩu chỉ hiển thị <b>một lần</b>, người dùng sẽ phải đổi khi đăng nhập lần đầu.</p><div style="background:var(--bg);border-radius:12px;padding:14px;font-size:16px;font-family:ui-monospace,monospace">Tên đăng nhập: <b>${esc(u)}</b><br>Mật khẩu tạm: <b>${esc(p)}</b></div>`, [{ t: 'Sao chép', cls: 'ghost', on: () => { navigator.clipboard && navigator.clipboard.writeText(`Tên đăng nhập: ${u}\nMật khẩu tạm: ${p}\nĐăng nhập tại: ${location.origin + location.pathname}`); toast('Đã sao chép', 'ok'); } }, { t: 'Đã ghi lại', close: true }], 'sm');
    return `${crumb('5. Quản trị hệ thống', 'Tài khoản & Phân quyền')}
      <div class="page-h"><div><h1>Tài khoản &amp; Phân quyền</h1><p>Mỗi cơ sở một tài khoản. Hệ thống tự tạo mật khẩu tạm; mật khẩu được mã hóa, quản trị viên cũng không xem được.</p></div></div>
      <section class="card"><h2>QUYỀN CỦA TỪNG VAI TRÒ</h2><div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Vai trò</th><th>Được làm</th></tr></thead><tbody>
        <tr><td><b>Thường trực / Quản trị</b></td><td>Toàn quyền: mọi nội dung, tài khoản, giao việc, duyệt báo cáo, thẩm định thi đua, cấu hình.</td></tr>
        <tr><td><b>Ủy viên BTV</b></td><td>Xem nhiệm vụ, báo cáo, chấm điểm, đoàn viên; biểu quyết BTV và BCH.</td></tr>
        <tr><td><b>Ủy viên BCH</b></td><td>Xem nhiệm vụ, danh sách đoàn viên; biểu quyết BCH.</td></tr>
        <tr><td><b>Ủy ban Kiểm tra</b></td><td>Quản lý hồ sơ kiểm tra, giám sát; biểu quyết BCH.</td></tr>
        <tr><td><b>Cơ sở</b></td><td>Nhận nhiệm vụ, nộp báo cáo, tự chấm thi đua, cập nhật hoạt động – điểm danh, quản lý đoàn viên của đơn vị mình, gửi tin bài (chờ duyệt).</td></tr>
        <tr><td><b>Cộng tác viên truyền thông</b></td><td>Viết tin bài, tải ảnh (chờ Thường trực duyệt).</td></tr>
      </tbody></table></div></section>
      ${LT.adminList('TaiKhoan', {
        badge: (r) => (r.khoa ? '<span class="tag r">Đã khóa</span>' : ''),
        actions: (r) => `<button type="button" class="btn ghost sm" data-reset="${esc(r.tenDangNhap)}">Cấp lại mật khẩu</button>`,
        wire: (box) => {
          box.querySelectorAll('[data-reset]').forEach((b) => (b.onclick = async () => {
            if (!(await confirmBox(`Cấp lại mật khẩu tạm cho "${b.dataset.reset}"? Mật khẩu cũ sẽ hết hiệu lực.`, 'Cấp lại', 'o'))) return;
            try { const r = await LT.api('resetPassword', { username: b.dataset.reset }); showTemp(b.dataset.reset, r.matKhauTam); } catch (e) { toast(e.message, 'err'); }
          }));
          const add = box.querySelector('[data-new]');
          if (add) add.onclick = () => LT.editRecord('TaiKhoan', null, (item) => { LT.rerender(); if (item && item.matKhauTam) setTimeout(() => showTemp(item.tenDangNhap, item.matKhauTam), 50); }, { validate: (d) => (d.vaiTro === 'coso' && !d.unitId ? 'Tài khoản Cơ sở phải chọn đơn vị' : (!/^[a-z0-9._-]{3,30}$/.test(d.tenDangNhap || '') ? 'Tên đăng nhập 3–30 ký tự: chữ thường không dấu, số, dấu chấm, gạch' : '')) });
        }
      })}`;
  });

  // ======================================================================
  // CẤU HÌNH CHUNG
  // ======================================================================
  LT.route('cai-dat', () => {
    const g = need(['admin']); if (g) return g;
    const v = (k) => { const x = LT.cfg(k); return x == null ? '' : x; };
    const sl = LT.cfg('soLieu') || {};
    const views = [['tong_ket', 'Tổng kết & Vinh danh Thi đua'], ['vinh_danh', 'Góc Vinh danh'], ['thuong_truc', 'Thường trực Đoàn phường'], ['chien_dich', 'Chiến dịch trọng điểm'], ['ban_do', 'Bản đồ Công trình']];
    const cur = LT.cfg('cheDoTheoDoi') || [];
    const nums = [['coSoDoan', 'Đoàn cơ sở'], ['chiDoan', 'Chi đoàn'], ['lienDoi', 'Liên đội'], ['chiDoi', 'Chi đội'], ['chiHoi', 'Chi hội'], ['clb', 'CLB / Đội / Nhóm'], ['doanVien', 'Đoàn viên'], ['hoiVien', 'Hội viên'], ['doiVien', 'Đội viên']];
    LT.onAfter((root) => {
      const f = root.querySelector('#cfgForm');
      f.onsubmit = async (e) => {
        e.preventDefault();
        const rec = { id: 'chung' };
        ['tenTrang', 'khauHieu', 'theTieuDe', 'theKhauHieu', 'phuongCham', 'tinChay', 'diaChi', 'email', 'soDienThoai', 'fanpage', 'thongBaoXepLoaiUrl'].forEach((k) => (rec[k] = f.elements[k].value.trim()));
        rec.namTongKet = Number(f.elements.namTongKet.value) || new Date().getFullYear();
        rec.cheDoTheoDoi = [...f.querySelectorAll('input[name=cheDo]:checked')].map((c) => c.value);
        rec.soLieu = {};
        nums.forEach(([k]) => { const x = f.elements['sl_' + k].value; if (x !== '') rec.soLieu[k] = Number(x); });
        const btn = f.querySelector('[type=submit]'); btn.disabled = true;
        try { await LT.api('save', { collection: 'CauHinh', record: rec }); await LT.loadPublic(true); LT.renderChrome(); toast('Đã lưu cấu hình', 'ok'); } catch (ex) { toast(ex.message, 'err'); }
        btn.disabled = false;
      };
      const rm = root.querySelector('#sendRem'); if (rm) rm.onclick = async () => { try { await LT.api('sendTestReminder'); toast('Đã chạy nhắc việc', 'ok'); } catch (e) { toast(e.message, 'err'); } };
      const dr = root.querySelector('#demoReset'); if (dr) dr.onclick = async () => { if (await confirmBox('Xóa toàn bộ dữ liệu xem thử và khôi phục dữ liệu mẫu ban đầu?')) { window.LT_DEMO.reset(); localStorage.removeItem('lt_pub_v1'); location.reload(); } };
    });
    const tf = (k, l, hint, type = 'text') => `<div class="fld"><label for="c_${k}">${esc(l)}</label><input class="in" id="c_${k}" name="${k}" type="${type}" value="${esc(v(k))}">${hint ? `<div class="hint">${esc(hint)}</div>` : ''}</div>`;
    return `${crumb('5. Quản trị hệ thống', 'Cấu hình chung')}
      <div class="page-h"><div><h1>Cấu hình chung</h1><p>Tên trang, khẩu hiệu, thông tin liên hệ, số liệu hiển thị ở trang Tổng quan</p></div></div>
      <form id="cfgForm" class="card" style="display:flex;flex-direction:column;gap:18px">
        <div><h2>NHẬN DIỆN</h2><div class="form" style="margin-top:12px">
          <div class="fld full"><label for="c_tenTrang">Tên trang (đầu trang)</label><input class="in" id="c_tenTrang" name="tenTrang" value="${esc(v('tenTrang'))}"></div>
          <div class="fld full"><label for="c_khauHieu">Dòng mô tả dưới tên trang</label><input class="in" id="c_khauHieu" name="khauHieu" value="${esc(v('khauHieu'))}"></div>
          ${tf('theTieuDe', 'Thẻ cuối menu trái — tiêu đề')}${tf('theKhauHieu', 'Thẻ cuối menu trái — khẩu hiệu')}
          <div class="fld full"><label for="c_phuongCham">Phương châm (khối giới thiệu ở Tổng quan)</label><input class="in" id="c_phuongCham" name="phuongCham" value="${esc(v('phuongCham'))}"></div>
          <div class="fld full"><label for="c_tinChay">Dòng TIN NỔI BẬT chạy chữ</label><input class="in" id="c_tinChay" name="tinChay" value="${esc(v('tinChay'))}"><div class="hint">Để trống: tự hiện lịch công tác sắp tới gần nhất.</div></div>
        </div></div>
        <div><h2>LIÊN HỆ</h2><div class="form" style="margin-top:12px">${tf('diaChi', 'Địa chỉ trụ sở')}${tf('email', 'Email')}${tf('soDienThoai', 'Số điện thoại (không bắt buộc)')}${tf('fanpage', 'Fanpage Facebook', '', 'url')}</div></div>
        <div><h2>TRANG TỔNG QUAN</h2><div class="form" style="margin-top:12px">
          ${tf('namTongKet', 'Năm tổng kết đang hiển thị', 'Bảng vàng và chỉ tiêu lấy theo năm này', 'number')}
          ${tf('thongBaoXepLoaiUrl', 'Link Thông báo kết luận xếp loại thi đua', 'Nút "Xem Thông báo gốc" ở Bảng vàng', 'url')}
          <div class="fld full"><label>Nút "Chọn giao diện theo dõi" (bỏ chọn để ẩn)</label><div class="multi">${views.map(([k, l]) => `<label><input type="checkbox" name="cheDo" value="${k}" ${cur.includes(k) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div></div>
        </div></div>
        <div><h2>SỐ LIỆU THỐNG KÊ</h2><div class="desc">Để trống = hệ thống tự đếm từ danh sách Đơn vị trực thuộc. Nhập số = hiển thị đúng số đã nhập.</div>
          <div class="form" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">${nums.map(([k, l]) => `<div class="fld"><label for="sl_${k}">${esc(l)}</label><input class="in" id="sl_${k}" name="sl_${k}" type="number" min="0" value="${esc(sl[k] ?? '')}"></div>`).join('')}</div></div>
        <div class="toolbar"><button class="btn" type="submit">Lưu cấu hình</button>${LT.DEMO ? '<button type="button" class="btn ghost" id="demoReset">Khôi phục dữ liệu xem thử</button>' : '<button type="button" class="btn ghost" id="sendRem">Chạy nhắc việc ngay (gửi email)</button>'}</div>
      </form>`;
  });

  // ======================================================================
  // NHẬT KÝ
  // ======================================================================
  LT.route('nhat-ky', () => {
    const g = need(['admin']); if (g) return g;
    const rows = (LT.priv && LT.priv.NhatKy || []).slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 300);
    const nm = { dang_nhap: 'Đăng nhập', them: 'Thêm', sua: 'Sửa', xoa: 'Xóa', tai_tep: 'Tải tệp', doi_mat_khau: 'Đổi mật khẩu', cap_lai_mat_khau: 'Cấp lại mật khẩu', tao_diem_danh: 'Tạo điểm danh' };
    return `${crumb('5. Quản trị hệ thống', 'Nhật ký thao tác')}
      <div class="page-h"><div><h1>Nhật ký thao tác</h1><p>300 thao tác gần nhất trên hệ thống</p></div></div>
      <section class="card">${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Thao tác</th><th>Chi tiết</th></tr></thead><tbody>${rows.map((r) => `<tr><td style="white-space:nowrap">${fmtDateTime(r.createdAt)}</td><td>${esc(r.createdBy)}</td><td>${esc(nm[r.thaoTac] || r.thaoTac)}</td><td class="small">${esc(r.chiTiet || '')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có nhật ký.</div>'}</section>`;
  });
})();
