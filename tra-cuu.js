/* Trang tra cứu: TMCG, bản vẽ, mô hình 3D. Dữ liệu: assets/hoa-sen/tra-cuu-data.js */
(() => {
  'use strict';
  const D = window.HSH_DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Định dạng ----------
  const nf0 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
  const nfq = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
  const money = v => nf0.format(Math.round(v));
  const short = v => {
    if (v >= 1e9) return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(v / 1e9)} tỷ`;
    if (v >= 1e6) return `${nf0.format(v / 1e6)} triệu`;
    return money(v);
  };
  // Bỏ dấu tiếng Việt, giữ đúng 1 ký tự cho mỗi ký tự gốc để tô sáng đúng vị trí
  const fold1 = c => (c === 'đ' || c === 'Đ') ? 'd' : c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().charAt(0) || c;
  const fold = s => [...String(s ?? '')].map(fold1).join('');
  const terms = q => fold(q).split(/\s+/).filter(Boolean);
  // Cả cụm từ trước ("xà gồ" không khớp "xây ... gồm"); không có kết quả mới tách từng từ
  const phrase = q => { const f = fold(q).trim().replace(/\s+/g, ' '); return f ? [f] : []; };
  // Gõ có dấu thì so có dấu ("tôn" không ra "bê tông"); gõ không dấu thì so không dấu
  const hasMarks = q => /[^\u0000-\u007f]/.test(q);
  const low = s => String(s ?? '').toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
  const mark = (text, ts) => {
    if (!ts.length) return esc(text);
    const chars = [...text], f = chars.map(fold1).join('');
    const hit = new Array(chars.length).fill(false);
    ts.forEach(t => { let i = f.indexOf(t); while (i >= 0) { for (let k = i; k < i + t.length; k++) hit[k] = true; i = f.indexOf(t, i + 1); } });
    let out = '', on = false;
    chars.forEach((c, i) => { if (hit[i] !== on) { out += hit[i] ? '<mark>' : '</mark>'; on = hit[i]; } out += esc(c); });
    return out + (on ? '</mark>' : '');
  };

  const markExact = (text, q, re) => {
    const t = String(text).normalize('NFC'), l = t.toLowerCase();
    if (l.length !== t.length) return esc(t);
    const isL = c => /[\p{L}\p{N}]/u.test(c || '');
    const wholeAt = k => !isL(l[k - 1]) && !isL(l[k + q.length]);
    const anyWhole = re && re.test(l);
    let out = '', i = 0, k;
    while ((k = l.indexOf(q, i)) >= 0) {
      const on = !anyWhole || wholeAt(k);
      out += esc(t.slice(i, k)) + (on ? `<mark>${esc(t.slice(k, k + q.length))}</mark>` : esc(t.slice(k, k + q.length)));
      i = k + q.length;
    }
    return out + esc(t.slice(i));
  };
  // ---------- Chỉ mục ----------
  const secs = D.sections;
  const secById = new Map(), subById = new Map();
  secs.forEach(s => { secById.set(s.id, s); s.subs.forEach(b => subById.set(b.id, { ...b, sec: s })); });
  const items = D.items;
  const itemById = new Map(items.map(i => [i.id, i]));
  items.forEach(i => { i._raw = low(`${i.stt} ${i.name} ${i.code} ${i.brand} ${i.note} ${i.vnote} ${i.ctx || ''}`); i._hay = fold(`${i.stt} ${i.name} ${i.code} ${i.brand} ${i.note} ${i.vnote} ${i.ctx || ''}`).replace(/\s+/g, " "); });
  const drawings = D.drawings;
  const drById = new Map(drawings.map(d => [d.id, d]));
  drawings.forEach(d => { d._hay = fold(`${d.title} ${d.page} trang ${d.page} ${D.groups[d.group]} ${d.scale} ${d.note}`); });
  const itemsForDrawing = id => items.filter(i => !i.label && i.dr.includes(id)).sort((a, b) => b.amt - a.amt);
  const groupName = d => D.groups[d.group];
  const pathOf = it => { const s = secById.get(it.sec); const b = it.sub && subById.get(it.sub); return `${s.code}. ${cap(s.name)}${b ? ` / ${b.code}. ${cap(b.name)}` : ''}`; };
  const cap = s => {
    const t = s.charAt(0) + s.slice(1).toLowerCase();
    return t.replace(/\bmep\b/g, 'MEP').replace(/hoa sen home/gi, 'Hoa Sen Home').replace(/\bhoa sen\b/gi, 'Hoa Sen').replace(/\bpccc\b/g, 'PCCC').replace(/\bnv\b/g, 'NV');
  };
  const isHSH = i => /hoa sen/i.test(`${i.note} ${i.brand}`);

  // =====================================================================
  // TMCG
  // =====================================================================
  const st = { scope: 'all', q: '', f: { hsh: false, '3d': false }, open: null };
  $('#tmcgTotal').textContent = `${money(D.project.total)} đ`;
  const vatFull = `${money(D.project.total * (1 + D.project.vat))} đ`, vatShort = short(D.project.total * (1 + D.project.vat));
  const syncVat = () => { $('#tmcgVat').textContent = matchMedia('(max-width: 820px)').matches ? vatShort : vatFull; };
  syncVat(); matchMedia('(max-width: 820px)').addEventListener('change', syncVat);
  $('#tmcgFile').href = D.project.tmcgFile;

  const scopeTotal = D.project.total;
  const secBtn = (id, code, name, val, cls = '') => `
    <li><button type="button" class="sec-btn ${cls}" data-scope="${id}">
      <span class="code">${esc(code)}</span><span class="name">${esc(name)}</span><span class="val">${short(val)}</span>
      <span class="bar"><i style="width:${Math.max(1.5, (val / scopeTotal) * 100).toFixed(1)}%"></i></span>
    </button></li>`;
  $('#secList').innerHTML = secBtn('all', '', 'Tất cả hạng mục', scopeTotal, 'all') + secs.map(s =>
    secBtn(s.id, s.code, cap(s.name), s.total) + s.subs.map(b => secBtn(b.id, b.code, cap(b.name), b.total, 'sub')).join('')).join('');
  $('#secSelect').innerHTML = `<option value="all">Tất cả hạng mục (${short(scopeTotal)})</option>` + secs.map(s =>
    `<option value="${s.id}">${esc(`${s.code}. ${cap(s.name)}`)} (${short(s.total)})</option>` +
    s.subs.map(b => `<option value="${b.id}">   ${esc(`${b.code}. ${cap(b.name)}`)} (${short(b.total)})</option>`).join('')).join('');

  const inScope = i => st.scope === 'all' || i.sec === st.scope || i.sub === st.scope;

  function renderTMCG() {
    let ts = phrase(st.q);
    const searching = ts.length || st.f.hsh || st.f['3d'];
    const exact = hasMarks(st.q) ? low(st.q).trim() : '';
    const pass = (i, t) => !i.label && (exact ? i._raw.includes(exact) : t.every(x => i._hay.includes(x))) && (!st.f.hsh || isHSH(i)) && (!st.f['3d'] || i.l3.length);
    // Ưu tiên khớp nguyên từ ("tôn" không lấy "tông"); không có mới khớp một phần
    const wordRe = q => new RegExp(`(^|[^\\p{L}\\p{N}])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u');
    const wre = exact ? wordRe(exact) : (ts.length ? wordRe(ts[0]) : null);
    const passW = i => !i.label && (exact ? wre.test(i._raw) : wre.test(i._hay)) && (!st.f.hsh || isHSH(i)) && (!st.f['3d'] || i.l3.length);
    let rows = items.filter(i => inScope(i) && (searching ? (wre ? passW(i) : pass(i, ts)) : true));
    if (searching && wre && !rows.some(i => !i.label)) rows = items.filter(i => inScope(i) && pass(i, ts));
    const markText = (t) => exact ? markExact(t, exact, wre) : mark(t, ts);
    if (searching && !rows.length && exact) { const e0 = exact; rows = items.filter(i => inScope(i) && !i.label && i._hay.includes(fold(e0).trim()) && (!st.f.hsh || isHSH(i)) && (!st.f['3d'] || i.l3.length)); }
    if (searching && !rows.length && terms(st.q).length > 1) { ts = terms(st.q); rows = items.filter(i => inScope(i) && !i.label && ts.every(x => i._hay.includes(x)) && (!st.f.hsh || isHSH(i)) && (!st.f['3d'] || i.l3.length)); }
    const real = rows.filter(i => !i.label);
    const sum = real.reduce((a, i) => a + i.amt, 0);
    let html = '', lastG = '';
    for (const i of rows) {
      const g = i.sub || i.sec;
      if (g !== lastG) {
        lastG = g;
        const s = secById.get(i.sec), b = i.sub && subById.get(i.sub);
        const gsum = real.filter(x => (x.sub || x.sec) === g).reduce((a, x) => a + x.amt, 0);
        html += `<tr class="grp"><td colspan="5">${esc(b ? `${s.code}.${b.code}  ${cap(b.name)}` : `${s.code}  ${cap(s.name)}`)}</td><td class="num">${money(gsum)}</td></tr>`;
      }
      if (i.label) { html += `<tr class="lbl"><td></td><td colspan="5">${esc(i.name)}</td></tr>`; continue; }
      const subl = [i.code, i.brand].filter(Boolean).join(', ');
      html += `<tr class="item" data-id="${i.id}" tabindex="0" aria-selected="${st.open === i.id}">
        <td class="stt">${esc(i.stt)}</td>
        <td class="nm">${markText(i.name)}${i.l3.length ? '<span class="tag3d" title="Có trên mô hình 3D">3D</span>' : ''}${subl ? `<span class="sub-line">${markText(subl)}</span>` : ''}</td>
        <td class="u">${esc(i.unit)}</td>
        <td class="q num">${nfq.format(i.qty)}<span class="mobile-unit"> ${esc(i.unit)}</span></td>
        <td class="num">${money(i.pt)}</td>
        <td class="amt num">${money(i.amt)}</td></tr>`;
    }
    $('#boqBody').innerHTML = html;
    $('#boqEmpty').hidden = real.length > 0;
    const scopeName = st.scope === 'all' ? 'tất cả hạng mục' : (secById.get(st.scope) ? cap(secById.get(st.scope).name) : cap(subById.get(st.scope).name));
    $('#resultLine').innerHTML = `<b>${real.length}</b> dòng trong ${esc(scopeName.toLowerCase())}, cộng <b>${money(sum)} đ</b>`;
    $$('.sec-btn').forEach(b => b.setAttribute('aria-current', String(b.dataset.scope === st.scope)));
    $('#secSelect').value = st.scope;
  }
  // Ẩn ĐVT riêng trên màn hình lớn (đã có cột ĐVT)
  const mq = matchMedia('(max-width: 820px)');
  const unitCss = document.createElement('style');
  const syncUnit = () => { unitCss.textContent = mq.matches ? '' : '.mobile-unit{display:none}'; };
  document.head.append(unitCss); syncUnit(); mq.addEventListener('change', syncUnit);

  $('#secList').addEventListener('click', e => { const b = e.target.closest('.sec-btn'); if (!b) return; st.scope = b.dataset.scope; renderTMCG(); $('.pane').scrollIntoView({ block: 'start' }); });
  $('#secSelect').addEventListener('change', e => { st.scope = e.target.value; renderTMCG(); });
  let qTimer;
  $('#q').addEventListener('input', e => { clearTimeout(qTimer); qTimer = setTimeout(() => { st.q = e.target.value; renderTMCG(); }, 90); });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#qd').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $$('.filters .chip').forEach(c => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true'; c.setAttribute('aria-pressed', String(on)); st.f[c.dataset.f] = on; renderTMCG();
  }));
  $('#boqBody').addEventListener('click', e => { const r = e.target.closest('tr.item'); if (r) openItem(+r.dataset.id); });
  $('#boqBody').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr.item')) { e.preventDefault(); openItem(+e.target.dataset.id); } });

  // ---------- Chi tiết dòng ----------
  const drawer = $('#drawer');
  function thumbBtn(d) {
    return `<button type="button" class="thumb" data-dr="${d.id}"><img src="${d.thumb}" alt="" loading="lazy"><span><b>${esc(groupName(d))}, trang ${d.page}</b>${esc(d.title)}</span></button>`;
  }
  function openItem(id, { push = true } = {}) {
    const i = itemById.get(id); if (!i) return;
    st.open = id;
    $$('#boqBody tr.item').forEach(r => r.setAttribute('aria-selected', String(+r.dataset.id === id)));
    $('#dSec').textContent = `${pathOf(i)}, dòng ${i.row} trong file TMCG`;
    const kv = [['Mã hiệu, quy cách', i.code], ['Nhãn hiệu', i.brand], ['Ghi chú', i.note], ['Ghi chú nhà thầu', i.vnote], ['Thuộc nhóm', i.ctx]].filter(x => x[1]);
    const drs = i.dr.map(x => drById.get(x)).filter(Boolean);
    $('#dBody').innerHTML = `
      <h2 class="d-title" id="dTitle">${esc(i.stt ? `${i.stt}. ` : '')}${esc(i.name)}</h2>
      <dl class="figure">
        <div><dt>Khối lượng</dt><dd>${nfq.format(i.qty)} ${esc(i.unit)}</dd></div>
        <div><dt>Đơn giá tổng hợp</dt><dd>${money(i.pt)} đ</dd></div>
        <div><dt>Vật tư</dt><dd>${money(i.pm)} đ</dd></div>
        <div><dt>Nhân công</dt><dd>${money(i.pl)} đ</dd></div>
        <div class="big"><dt>Thành tiền chưa VAT</dt><dd>${money(i.amt)} đ</dd></div>
      </dl>
      ${kv.length ? `<dl class="kv">${kv.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${i.l3.length ? `<button type="button" class="btn" id="dTo3d"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5"/></svg>Xem phần này trên mô hình 3D</button>` : ''}
      ${drs.length ? `<p class="block-title">Bản vẽ liên quan <small>${drs.length} trang</small></p><div class="thumbs">${drs.map(thumbBtn).join('')}</div>
      <p class="hint">Bản vẽ được gợi ý theo nội dung công việc. Đối chiếu lại trên bản vẽ trước khi đo bóc.</p>` : ''}`;
    const wasOpen = !drawer.hidden;
    drawer.hidden = false; $('#scrim').hidden = false;
    $('#dBody').scrollTop = 0;
    if (mq.matches) document.body.style.overflow = 'hidden';
    $('#dTo3d')?.addEventListener('click', () => { closeDrawer(); show3D({ id: `tmcg-${i.id}`, name: i.name, layers: i.l3, items: [i.id], dr: i.dr }); });
    if (push) { setHash(`tmcg/${id}`, wasOpen); if (!wasOpen) st.pushed = true; }
    if (!mq.matches) $('#dClose').focus({ preventScroll: true });
  }
  function closeDrawer(fromRoute = false) {
    if (drawer.hidden) return;
    drawer.hidden = true; $('#scrim').hidden = true;
    if (viewer.hidden) document.body.style.overflow = '';
    const prev = st.open; st.open = null;
    $$('#boqBody tr.item[aria-selected="true"]').forEach(r => r.setAttribute('aria-selected', 'false'));
    if (!fromRoute && location.hash.startsWith('#tmcg/')) { if (st.pushed) { quiet = true; history.back(); setTimeout(() => { quiet = false; }, 50); } else setHash('tmcg', true); }
    st.pushed = false;
    $(`#boqBody tr.item[data-id="${prev}"]`)?.focus({ preventScroll: true });
  }
  $('#dClose').addEventListener('click', () => closeDrawer());
  $('#scrim').addEventListener('click', () => closeDrawer());
  // Vuốt xuống ở đầu ngăn kéo để đóng (điện thoại)
  { let y0 = null; const head = $('.drawer-head');
    head.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
    head.addEventListener('touchmove', e => { if (y0 === null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) drawer.style.transform = `translateY(${dy}px)`; }, { passive: true });
    head.addEventListener('touchend', e => { const dy = (e.changedTouches[0].clientY - (y0 ?? 0)); drawer.style.transform = ''; y0 = null; if (dy > 90) closeDrawer(); });
  }
  drawer.addEventListener('click', e => { const t = e.target.closest('.thumb'); if (t) openViewer([t.dataset.dr], 0, { list: [...$$('.thumb', drawer)].map(x => x.dataset.dr) }); });

  // ---------- Điều khoản ----------
  const terms_ = $('#terms');
  $('#tBody').innerHTML = `<dl>${D.terms.map(t => `<dt>${esc(t.head)}</dt><dd>${esc(t.text)}</dd>`).join('')}</dl>`;
  $('#btnTerms').addEventListener('click', () => terms_.showModal());
  $('#tClose').addEventListener('click', () => terms_.close());

  // =====================================================================
  // BẢN VẼ
  // =====================================================================
  const ds = { g: 'all', q: '' };
  const counts = drawings.reduce((a, d) => (a[d.group] = (a[d.group] || 0) + 1, a), {});
  $('#drGroups').innerHTML = [['all', 'Tất cả', drawings.length], ...Object.entries(D.groups).map(([k, v]) => [k, v, counts[k] || 0])]
    .map(([k, v, n]) => `<button type="button" role="tab" data-g="${k}" aria-selected="${k === 'all'}">${esc(v)}<small>${n}</small></button>`).join('');
  let shownDrawings = drawings;
  function renderSheets() {
    const ts = phrase(ds.q);
    shownDrawings = drawings.filter(d => (ds.g === 'all' || d.group === ds.g) && ts.every(t => d._hay.includes(t)));
    $('#sheets').innerHTML = shownDrawings.map((d, k) => `
      <button type="button" class="sheet" data-k="${k}">
        <span class="paper"><img src="${d.thumb}" alt="" loading="lazy" decoding="async"></span>
        <span class="cap"><span class="pg">${d.page}</span><span class="t">${mark(d.title, ts)}</span>
        <span class="m"><span class="hide-sm">${esc(groupName(d))}${d.scale ? ', ' : ''}</span>${d.scale ? `tỷ lệ ${esc(d.scale)}` : ''}</span></span>
      </button>`).join('');
    $('#sheetsEmpty').hidden = shownDrawings.length > 0;
    $$('#drGroups button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.g === ds.g)));
  }
  $('#drGroups').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ds.g = b.dataset.g; renderSheets(); });
  $('#qd').addEventListener('input', e => { ds.q = e.target.value; renderSheets(); });
  $('#sheets').addEventListener('click', e => { const b = e.target.closest('.sheet'); if (b) openViewer(shownDrawings.map(d => d.id), +b.dataset.k); });

  // ---------- Viewer (phóng to, kéo, chụm 2 ngón) ----------
  const viewer = $('#viewer'), vp = $('#viewport'), img = $('#vImg');
  const vs = { list: [], k: 0, s: 1, x: 0, y: 0, fit: 1, returnFocus: null, ext: null };
  const PERSP = [
    { id: 'persp-canopy', title: 'Phối cảnh mặt tiền, canopy vươn 7 m', img: './assets/hoa-sen/thumbs/persp-canopy-lg.jpg', thumb: './assets/hoa-sen/thumbs/persp-canopy.jpg', meta: 'Phối cảnh dựng theo bản vẽ duyệt' },
    { id: 'persp-canopy-dim', title: 'Phối cảnh mặt tiền có kích thước', img: './assets/hoa-sen/thumbs/persp-canopy-dim-lg.jpg', thumb: './assets/hoa-sen/thumbs/persp-canopy-dim.jpg', meta: 'Phối cảnh dựng theo bản vẽ duyệt' },
    { id: 'persp-mat-dung', title: 'Phối cảnh mặt đứng Hoa Sen Home', img: './assets/hoa-sen/thumbs/persp-mat-dung-lg.jpg', thumb: './assets/hoa-sen/thumbs/persp-mat-dung.jpg', meta: 'Ảnh phối cảnh' },
    { id: 'persp-khung', title: 'Khung thép trong mô hình 3D', img: './assets/hoa-sen/thumbs/persp-khung-thep-lg.jpg', thumb: './assets/hoa-sen/thumbs/persp-khung-thep.jpg', meta: 'Ảnh chụp mô hình 3D' }
  ];
  const perspById = new Map(PERSP.map(p => [p.id, p]));
  const CAM_PDF = './assets/hoa-sen/docs/Layout%20camera%20Phu%20Ly%20-%20phuong%20an%20di%20cap%20mang.pdf';
  const EXTRA = new Map([
    ['x-cam-layout', { id: 'x-cam-layout', title: 'Layout camera cửa hàng, bản đã ký duyệt', group: 'Camera', img: './assets/hoa-sen/camera-layout-duyet.jpg', thumb: './assets/hoa-sen/thumbs/camera-layout-duyet.jpg', pdf: './assets/hoa-sen/docs/Ban%20duyet%20-%20Layout%20camera%20Phu%20Ly.pdf', page: 1, meta: 'Có vị trí nguồn điện chờ, cấp thoát nước chờ, camera, Wifi, Switch' }],
    ['x-cam-cap-1', { id: 'x-cam-cap-1', title: 'Phương án đi cáp camera và mạng', group: 'Camera', img: './assets/hoa-sen/camera-di-cap-1.jpg', thumb: './assets/hoa-sen/thumbs/camera-di-cap-1.jpg', pdf: CAM_PDF, page: 1, meta: 'Tuyến ống PVC và cáp Cat6a về tủ mạng quầy lễ tân' }],
    ['x-cam-cap-2', { id: 'x-cam-cap-2', title: 'Bảng cáp và trình tự thi công mạng', group: 'Camera', img: './assets/hoa-sen/camera-di-cap-2.jpg', thumb: './assets/hoa-sen/thumbs/camera-di-cap-2.jpg', pdf: CAM_PDF, page: 2, meta: 'Sơ đồ nguyên lý, chiều dài từng sợi, cách đi' }]
  ]);
  const entry = id => drById.get(id) || perspById.get(id) || EXTRA.get(id);

  function applyT() {
    img.style.transform = `translate(${vs.x}px, ${vs.y}px) scale(${vs.s})`;
    $('#vZoom').textContent = `${Math.round((vs.s / vs.fit) * 100)}%`;
  }
  function fitImage() {
    const r = vp.getBoundingClientRect(), w = img.naturalWidth || 1, h = img.naturalHeight || 1;
    vs.fit = vs.s = Math.min(r.width / w, r.height / h) * 0.98;
    vs.x = (r.width - w * vs.s) / 2; vs.y = (r.height - h * vs.s) / 2; applyT();
  }
  function zoomAt(f, cx, cy) {
    const ns = Math.min(Math.max(vs.s * f, vs.fit * 0.8), vs.fit * 8);
    vs.x = cx - (cx - vs.x) * (ns / vs.s); vs.y = cy - (cy - vs.y) * (ns / vs.s); vs.s = ns; applyT();
  }
  function showViewer() {
    const id = vs.list[vs.k], e = entry(id), isDr = drById.has(id);
    $('#vTitle').textContent = isDr ? `Trang ${e.page}: ${e.title}` : e.title;
    $('#vMeta').textContent = isDr ? `${groupName(e)}, ${e.source}${e.scale ? `, tỷ lệ ${e.scale}` : ''}` : e.meta;
    $('#vPdf').hidden = !e.pdf; if (e.pdf) $('#vPdf').href = `${e.pdf}#page=${e.page}`;
    img.alt = e.title;
    img.onload = fitImage; img.src = e.img;
    if (img.complete && img.naturalWidth) fitImage();
    $('#vPrev').hidden = vs.k === 0; $('#vNext').hidden = vs.k >= vs.list.length - 1;
    const rel = isDr ? itemsForDrawing(id) : [];
    $('#vInfo').innerHTML = isDr ? (rel.length ? `<h3>Công việc TMCG liên quan</h3><p>${rel.length} dòng, cộng ${money(rel.reduce((a, i) => a + i.amt, 0))} đ. Bấm để xem chi tiết.</p>
      <ul class="rel-list">${rel.slice(0, 60).map(i => `<li><button type="button" data-id="${i.id}"><span class="rn">${esc(i.name)}</span><span class="ra">${short(i.amt)}</span><span class="rs">${esc(nfq.format(i.qty))} ${esc(i.unit)}, ${esc(pathOf(i))}</span></button></li>`).join('')}</ul>`
      : `<h3>Công việc TMCG liên quan</h3><p>Trang này chưa gắn với dòng TMCG nào (bìa, danh mục hoặc ghi chú chung).</p>`) : '';
    viewer.classList.toggle('with-info', isDr && $('#vInfoBtn').getAttribute('aria-pressed') === 'true');
    $('#vInfoBtn').hidden = !isDr;
    if (isDr && !vs.ext) { setHash(`ban-ve/${id}`, vs.pushed); vs.pushed = true; }
  }
  function openViewer(list, k, opt = {}) {
    vs.list = opt.list || list; vs.k = opt.list ? Math.max(0, opt.list.indexOf(list[k])) : k; vs.ext = opt.ext || null;
    vs.pushed = !!opt.fromRoute;
    vs.returnFocus = document.activeElement;
    viewer.hidden = false; document.body.style.overflow = 'hidden';
    showViewer(); if (!mq.matches) $('#vClose').focus();
  }
  function closeViewer(fromRoute = false) {
    if (viewer.hidden) return;
    viewer.hidden = true; document.body.style.overflow = drawer.hidden || !mq.matches ? '' : 'hidden';
    img.removeAttribute('src');
    if (!fromRoute && location.hash.startsWith('#ban-ve/')) {
      if (vs.pushed && !vs.landed) { quiet = true; history.back(); setTimeout(() => { quiet = false; }, 50); } else setHash(lastView === 'ban-ve' ? 'ban-ve' : lastView, true);
    }
    vs.pushed = false; vs.landed = false;
    vs.returnFocus?.focus?.({ preventScroll: true });
  }
  const step = d => { const k = vs.k + d; if (k < 0 || k >= vs.list.length) return; vs.k = k; showViewer(); };
  $('#vPrev').addEventListener('click', () => step(-1));
  $('#vNext').addEventListener('click', () => step(1));
  $('#vClose').addEventListener('click', () => closeViewer());
  $('#vInfoBtn').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); viewer.classList.toggle('with-info', on); requestAnimationFrame(fitImage); });
  $$('[data-z]', viewer).forEach(b => b.addEventListener('click', () => {
    const z = +b.dataset.z, r = vp.getBoundingClientRect();
    if (!z) fitImage(); else zoomAt(z > 0 ? 1.4 : 1 / 1.4, r.width / 2, r.height / 2);
  }));
  $('#vInfo').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (!b) return; closeViewer(); go('tmcg'); openItem(+b.dataset.id); });
  vp.addEventListener('wheel', e => { e.preventDefault(); const r = vp.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  vp.addEventListener('dblclick', e => { const r = vp.getBoundingClientRect(); if (vs.s > vs.fit * 1.5) fitImage(); else zoomAt(2.5, e.clientX - r.left, e.clientY - r.top); });
  const ptrs = new Map(); let pinch = null;
  vp.addEventListener('pointerdown', e => { vp.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); vp.classList.add('dragging'); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; } });
  vp.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const r = vp.getBoundingClientRect();
    if (ptrs.size === 2 && pinch) {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch.d = d; return;
    }
    vs.x += e.clientX - p.x; vs.y += e.clientY - p.y; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); applyT();
  });
  let lastTap = 0;
  vp.addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch') return;
    const now = Date.now();
    if (now - lastTap < 300) { const r = vp.getBoundingClientRect(); if (vs.s > vs.fit * 1.5) fitImage(); else zoomAt(2.5, e.clientX - r.left, e.clientY - r.top); lastTap = 0; } else lastTap = now;
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) vp.classList.remove('dragging'); };
  vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
  addEventListener('resize', () => { if (!viewer.hidden) fitImage(); });
  // Màn hình nhỏ: ưu tiên chỗ cho bản vẽ, danh sách TMCG mở bằng nút
  if (mq.matches) $('#vInfoBtn').setAttribute('aria-pressed', 'false');

  // =====================================================================
  // THEO DÕI THI CÔNG
  // =====================================================================
  const TD_KEY = 'hsh_theo_doi_v1';
  let tdState = {};
  try { tdState = JSON.parse(localStorage.getItem(TD_KEY) || '{}') || {}; } catch (e) { tdState = {}; }
  const tdSave = () => { try { localStorage.setItem(TD_KEY, JSON.stringify(tdState)); } catch (e) { /* bộ nhớ đầy hoặc chế độ riêng tư */ } };
  const aluArea = { C2: 2 * (0.8 + 0.7), C1: (() => { const r = (0.25 ** 2 + 0.18 ** 2) / 0.36; return 0.5 + 0.84 + 2 * r * Math.asin(0.25 / r); })(), C3: Math.PI * 0.5 };
  const ALU_TYPE = { C2: 'C2, Alu đỏ EV3001, 700×800', C1: 'C1, Alu bạc EV3010, 600×500 mặt cong', C3: 'C3, Alu bạc EV3010, tròn Ø500' };
  const aluRow = (id, where, t, h, extra = '') => ({ id, name: where, sub: `${ALU_TYPE[t]}${extra}`, val: `${nfq.format(aluArea[t] * h)} m²`, dot: t === 'C2' ? 'do' : 'bac' });
  const TD = [
    { id: 'dien', name: 'Điện nước chờ', states: ['Chưa làm', 'Đang đi ống', 'Đã xong'],
      intro: 'Mặt bằng cơ điện trong TKTC và layout cửa hàng có đánh dấu nguồn điện chờ, cấp thoát nước chờ cho kệ trưng bày. Đánh dấu từng bản vẽ khi đi xong ống, dây chờ.',
      sheets: ['design-55', 'design-53', 'x-cam-layout', 'design-59', 'design-60', 'design-61', 'design-56', 'design-52', 'design-57', 'design-58', 'design-62', 'design-64', 'design-66', 'design-67', 'design-69'] },
    { id: 'cam', name: 'Camera và mạng', states: ['Chưa kéo', 'Đã kéo cáp', 'Đã bấm đầu, test'],
      intro: 'Mỗi thiết bị 1 sợi Cat6a FTP riêng chạy về tủ mạng ở quầy lễ tân, trong ống PVC, không đi chung dây điện. Chiều dài đã cộng dư 5 m tại thiết bị và 2 m tại tủ.',
      listTitle: 'Từng sợi cáp',
      list: [['CAM 1', 'Camera dome, tường hồi trái, khu kệ gạch', 27], ['CAM 5', 'Camera dome, tường hồi trái, khu lavabo', 32], ['CAM 2', 'Camera dome, góc trên phải trục E, cạnh quầy', 20], ['CAM 3', 'Camera dome, cột mặt tiền, góc kệ bồn cầu', 32], ['CAM 6', 'Camera thân, tường trục C, nhìn gian truyền thống', 42], ['CAM 7', 'Camera thân, cột trục B, nhìn cửa cuốn', 39], ['CAM 4', 'Camera thân, cột trục A, cửa cuốn xây mới', 49], ['WIFI 01', 'Bộ phát Wifi ốp trần giữa cửa hàng', 21], ['TIVI', 'Tivi treo tường trục E, cần thêm ổ điện', 15]]
        .map(([id, sub, m]) => ({ id, name: id, sub, val: `${m} m` })),
      sheets: ['x-cam-layout', 'x-cam-cap-1', 'x-cam-cap-2', 'design-55'] },
    { id: 'alu', name: 'Cột ốp Alu mới', states: ['Chưa làm', 'Xong khung xương', 'Đã ốp Alu'], model: 'alu',
      intro: 'Vị trí và màu theo mặt bằng nâng cấp (TKTC tr.4), chi tiết ốp C1, C2 (tr.12) và C3, cột đỡ canopy (tr.13). Diện tích là ước tính theo chu vi tiết diện nhân chiều cao, chưa tính mí và hao hụt.',
      listTitle: 'Từng cột',
      list: [aluRow("1-E'", "Trục 1 × E'", 'C2', 4.5, ', cột thép xây mới'), aluRow('1-E', 'Trục 1 × E', 'C2', 4.5), aluRow('1-D', 'Trục 1 × D', 'C3', 4.5), aluRow('1-C', 'Trục 1 × C', 'C2', 4.5), aluRow('1-B', 'Trục 1 × B', 'C1', 4.5), aluRow('1-A', 'Trục 1 × A', 'C1', 4.5), aluRow("1-A'", "Trục 1 × A'", 'C2', 4.5, ', cột thép xây mới'),
        aluRow("s-E'", "Cột đỡ canopy ngoài sân × E'", 'C3', 4.97), aluRow('s-C', 'Cột đỡ canopy ngoài sân × C', 'C3', 4.97), aluRow("s-A'", "Cột đỡ canopy ngoài sân × A'", 'C3', 4.97)],
      sheets: ['design-4', 'design-12', 'design-13', 'design-7', 'design-22'] }
  ];
  let tdCur = TD[0];
  const tdGet = (sec, id) => tdState[`${sec}:${id}`] || 0;
  const stBtn = (sec, id) => { const v = tdGet(sec.id, id); return `<button type="button" class="st st-${v}" data-sec="${sec.id}" data-id="${esc(id)}" aria-label="Trạng thái: ${esc(sec.states[v])}. Bấm để đổi">${esc(sec.states[v])}</button>`; };
  const tdProgress = sec => {
    const keys = [...(sec.list || []).map(r => r.id), ...(sec.list ? [] : sec.sheets)];
    const done = keys.filter(k => tdGet(sec.id, k) === 2).length, doing = keys.filter(k => tdGet(sec.id, k) === 1).length;
    return { done, doing, total: keys.length };
  };
  function renderTabsTD() {
    $('#tdTabs').innerHTML = TD.map(sec => { const p = tdProgress(sec); return `<button type="button" role="tab" data-td="${sec.id}" aria-selected="${sec === tdCur}">${esc(sec.name)}<small>${p.done}/${p.total}</small></button>`; }).join('');
  }
  function renderTD() {
    const sec = tdCur, p = tdProgress(sec);
    const cards = sec.sheets.map(id => entry(id)).filter(Boolean);
    const cardHtml = cards.map((d, k) => `
      <div class="td-card">
        <button type="button" class="sheet" data-k="${k}">
          <span class="paper"><img src="${d.thumb}" alt="" loading="lazy" decoding="async"></span>
          <span class="cap"><span class="pg">${d.page && drById.has(d.id) ? d.page : ''}</span><span class="t">${esc(d.title)}</span>
          <span class="m">${esc(drById.has(d.id) ? groupName(d) : d.group)}${d.scale ? `, tỷ lệ ${esc(d.scale)}` : ''}</span></span>
        </button>
        ${sec.list ? '' : stBtn(sec, d.id)}
      </div>`).join('');
    $('#tdBody').innerHTML = `
      <div class="td-intro">
        <p>${esc(sec.intro)}</p>
        <div class="td-prog" aria-label="Tiến độ ${esc(sec.name)}">
          <span class="bar"><i class="d" style="width:${(p.done / p.total * 100).toFixed(1)}%"></i><i class="g" style="width:${(p.doing / p.total * 100).toFixed(1)}%"></i></span>
          <span><b>${p.done}</b>/${p.total} xong${p.doing ? `, ${p.doing} đang làm` : ''}</span>
        </div>
        ${sec.model ? `<button type="button" class="btn" id="tdTo3d"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5"/></svg>Xem cột ốp Alu trên mô hình 3D</button>` : ''}
      </div>
      <div class="td-grid${sec.list ? ' has-list' : ''}">
        ${sec.list ? `<div class="td-list"><h2>${esc(sec.listTitle)}</h2><ul>${sec.list.map(r => `
          <li><span class="li-main">${r.dot ? `<i class="dot ${r.dot}" aria-hidden="true"></i>` : ''}<b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span><span class="li-val">${esc(r.val)}</span>${stBtn(sec, r.id)}</li>`).join('')}</ul></div>` : ''}
        <div class="td-sheets"><h2>Bản vẽ ${sec.list ? 'kèm theo' : 'cần theo dõi'}</h2><div class="sheets">${cardHtml}</div></div>
      </div>`;
    $('#tdTo3d')?.addEventListener('click', () => show3D(MG.find(g => g.id === sec.model)));
  }
  $('#tdTabs').addEventListener('click', e => { const b = e.target.closest('button[data-td]'); if (!b) return; tdCur = TD.find(x => x.id === b.dataset.td); renderTabsTD(); renderTD(); setHash(`theo-doi/${tdCur.id}`, true); });
  $('#tdBody').addEventListener('click', e => {
    const st = e.target.closest('.st');
    if (st) {
      const sec = TD.find(x => x.id === st.dataset.sec), key = `${sec.id}:${st.dataset.id}`;
      const v = ((tdState[key] || 0) + 1) % sec.states.length;
      if (v) tdState[key] = v; else delete tdState[key];
      tdSave(); renderTabsTD(); renderTD();
      $(`#tdBody .st[data-id="${CSS.escape(st.dataset.id)}"]`)?.focus({ preventScroll: true });
      return;
    }
    const b = e.target.closest('.sheet');
    if (b) { const ids = tdCur.sheets.filter(id => entry(id)); openViewer(ids, +b.dataset.k, { ext: true }); }
  });
  renderTabsTD(); renderTD();

  // =====================================================================
  // 3D
  // =====================================================================
  const frame = $('#model');
  const MG = [{ id: 'all', name: 'Toàn bộ mô hình', layers: [], items: [], dr: ['design-4', 'design-38', 'design-43'] }, ...D.modelGroups];
  let cur3d = MG[0], frameReady = false;
  $('#modelList').innerHTML = MG.map(g => `<li><button type="button" class="model-btn" data-g="${g.id}"><span class="n">${esc(g.name)}</span><span class="c">${g.id === 'all' ? '' : g.items.length ? `${g.items.length} dòng TMCG` : 'chỉ minh hoạ'}</span></button></li>`).join('');
  $('#perspRow').innerHTML = PERSP.map(p => `<button type="button" data-p="${p.id}" aria-label="${esc(p.title)}"><img src="${p.thumb}" alt="" loading="lazy"></button>`).join('');
  $('#perspRow').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openViewer(PERSP.map(p => p.id), PERSP.findIndex(p => p.id === b.dataset.p), { ext: true }); });
  const src3d = g => `./mo-hinh-3d-xuong.html?nhung=1${g.layers.length ? `&lop=${g.layers.join(',')}` : ''}`;
  frame.addEventListener('load', () => { frameReady = true; post3d(); });
  function post3d() { if (frameReady) frame.contentWindow?.postMessage({ type: 'hsh-3d-lop', lop: cur3d.layers }, location.origin); }
  function show3D(g, { push = true } = {}) {
    cur3d = g;
    if (push) go('3d', { silent: true });
    if (!frame.getAttribute('src')) frame.src = src3d(g); else post3d();
    $('#modelOpen').href = src3d(g).replace('nhung=1&', '').replace('?nhung=1', '');
    $$('.model-btn').forEach(b => b.setAttribute('aria-current', String(b.dataset.g === g.id)));
    const its = g.items.map(id => itemById.get(id)).filter(Boolean).sort((a, b) => b.amt - a.amt);
    const drs = (g.dr || []).map(x => drById.get(x)).filter(Boolean);
    $('#modelDetail').innerHTML = `
      ${MG.some(m => m.id === g.id) ? '' : `<p class="block-title">${esc(g.name)}</p>`}
      ${its.length ? `<p class="block-title">Công việc TMCG <small>${its.length} dòng, ${short(its.reduce((a, i) => a + i.amt, 0))}</small></p>
        <ul class="mini-rows">${its.slice(0, 40).map(i => `<li><button type="button" data-id="${i.id}"><span class="rn">${esc(i.name)}</span><span class="ra">${short(i.amt)}</span></button></li>`).join('')}</ul>` : ''}
      ${g.id === 'hien-huu' ? '<p class="hint">Kết cấu hiện hữu chỉ dựng để hình dung không gian, tiết diện chưa chốt, không dùng để đặt hàng.</p>' : ''}
      ${drs.length ? `<p class="block-title">Bản vẽ</p><div class="thumbs">${drs.map(thumbBtn).join('')}</div>` : ''}`;
    if (push) setHash(g.id === 'all' ? '3d' : `3d/${g.id}`);
  }
  $('#modelList').addEventListener('click', e => { const b = e.target.closest('.model-btn'); if (b) show3D(MG.find(g => g.id === b.dataset.g)); });
  $('#modelDetail').addEventListener('click', e => {
    const r = e.target.closest('button[data-id]'); if (r) { go('tmcg'); openItem(+r.dataset.id); return; }
    const t = e.target.closest('.thumb'); if (t) openViewer([t.dataset.dr], 0, { list: [...$$('.thumb', e.currentTarget)].map(x => x.dataset.dr) });
  });

  // =====================================================================
  // Điều hướng theo #hash
  // =====================================================================
  let lastView = null, quiet = false;
  function setHash(h, replace = false) {
    if (location.hash === `#${h}`) return;
    quiet = true;
    history[replace ? 'replaceState' : 'pushState'](null, '', `#${h}`);
    queueMicrotask(() => { quiet = false; });
  }
  function go(view, { silent = false } = {}) {
    if (view !== lastView) {
      $$('.view').forEach(v => { v.hidden = v.id !== `view-${view}`; });
      $$('[data-view]').forEach(a => { if (a.dataset.view === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (lastView) scrollTo(0, 0);
      lastView = view;
      document.title = `${{ tmcg: 'Tra TMCG', 'ban-ve': 'Bản vẽ', 'theo-doi': 'Theo dõi thi công', '3d': 'Mô hình 3D', mau: 'Hồ sơ mẫu' }[view]} - Hoa Sen Home Phủ Lý`;
    }
    if (view !== 'tmcg') closeDrawer(true);
    if (!silent && view === '3d' && !frame.getAttribute('src')) show3D(cur3d, { push: false });
    if (view === 'mau') { const mf = $('#mauFrame'); if (mf && !mf.getAttribute('src')) mf.src = './ho-so-mau.html'; }
  }
  function route() {
    if (quiet) return;
    const [v, arg] = location.hash.replace(/^#/, '').split('/');
    const map = { '': 'tmcg', dashboard: 'tmcg', 'tab-dashboard': 'tmcg', boq: 'tmcg', 'tab-boq': 'tmcg', tmcg: 'tmcg', gallery: 'ban-ve', 'tab-gallery': 'ban-ve', 'ban-ve': 'ban-ve', 'theo-doi': 'theo-doi', '3d': '3d', 'mo-hinh': '3d', mau: 'mau' };
    const view = map[v] || 'tmcg';
    if (view !== 'ban-ve' || !arg) closeViewer(true);
    go(view, { silent: view === '3d' && !!arg });
    if (view === 'tmcg') { if (arg && itemById.has(+arg)) openItem(+arg, { push: false }); else closeDrawer(true); }
    if (view === 'ban-ve' && arg && drById.has(arg) && (viewer.hidden || vs.list[vs.k] !== arg)) {
      const k = shownDrawings.findIndex(d => d.id === arg);
      if (k >= 0) openViewer(shownDrawings.map(d => d.id), k, { fromRoute: true }); else openViewer([arg], 0, { fromRoute: true });
      vs.landed = true;
    }
    if (view === '3d' && arg) { const g = MG.find(m => m.id === arg); if (g) show3D(g, { push: false }); }
    if (view === 'theo-doi' && arg) { const t = TD.find(x => x.id === arg); if (t && t !== tdCur) { tdCur = t; renderTabsTD(); renderTD(); } }
  }
  addEventListener('hashchange', route);
  addEventListener('popstate', route);

  addEventListener('keydown', e => {
    if (!viewer.hidden) {
      if (e.key === 'Escape') closeViewer();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === '+' || e.key === '=') $('[data-z="1"]', viewer).click();
      else if (e.key === '-') $('[data-z="-1"]', viewer).click();
      else if (e.key === '0') fitImage();
      return;
    }
    if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); go('tmcg'); setHash('tmcg'); $('#q').focus();
    }
  });

  renderTMCG();
  renderSheets();
  route();
})();
