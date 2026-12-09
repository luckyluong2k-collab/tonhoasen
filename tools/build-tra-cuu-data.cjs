// Sinh assets/hoa-sen/tra-cuu-data.js cho trang tra cứu (index.html).
// Nguồn: RAW_BOQ và danh mục bản vẽ trong app.js (TMCG 2026.08.06 r1, TKTC 23/05/2026, KC MÓNG PS).
// Chạy: node tools/build-tra-cuu-data.cjs
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const grab = name => {
  const m = src.match(new RegExp(`^const ${name} = (\\[.*\\]);$`, 'm'));
  if (!m) throw new Error(`Không tìm thấy ${name} trong app.js`);
  return m[1];
};
const fnStart = src.indexOf('function buildCompleteDrawings()');
const fnEnd = src.indexOf('const COMPLETE_DRAWINGS = buildCompleteDrawings();');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`const DRAWINGS = ${grab('DRAWINGS')};\n${src.slice(fnStart, fnEnd)}\nthis.BOQ = ${grab('RAW_BOQ')};\nthis.DR = buildCompleteDrawings();`, ctx);

// ---------- Tên bản vẽ đọc từ khung tên TKTC ----------
const TKTC_TITLES = {
  1: 'Bìa hồ sơ thiết kế thi công', 2: 'Thuyết minh thiết kế và xây dựng',
  3: 'Mặt bằng hiện trạng nhà xưởng', 4: 'Mặt bằng nâng cấp nhà xưởng', 5: 'Mặt bằng tổng thể mái',
  6: 'Mặt cắt 1-1, mặt cắt 2-2', 7: "Mặt đứng trục A'-E'", 8: 'Mặt đứng trục 1-4, trục 4-1',
  9: 'Mặt bằng lát sàn', 10: 'Mặt bằng trần', 11: 'Chi tiết bậc cấp', 12: 'Chi tiết ốp cột C1, C2',
  13: 'Chi tiết ốp cột C3, chi tiết thi công Alu', 14: 'Chi tiết ốp tôn', 15: 'Chi tiết vách kính VK1, VK2',
  16: 'Mặt bằng kích thước, lát gạch, trần nhà nhân viên', 17: 'Mặt bằng, mặt đứng nhà nhân viên và WC',
  18: 'Chi tiết bàn bếp', 19: 'Chi tiết nhà vệ sinh', 20: 'Thống kê chi tiết cửa', 21: 'Chi tiết bồn hoa',
  22: 'Chi tiết canopy', 49: 'Bìa phần cơ điện', 50: 'Danh mục bản vẽ cơ điện', 51: 'Ký hiệu thiết bị điện',
  52: 'Sơ đồ nguyên lý cấp điện', 53: 'Mặt bằng chiếu sáng tầng trệt', 54: 'Mặt đứng chiếu sáng biển hiệu',
  55: 'Mặt bằng cấp điện tầng trệt', 56: 'Mặt bằng điều hòa không khí', 57: 'Chi tiết lắp đặt điện 1',
  58: 'Chi tiết lắp đặt điện 2', 59: 'Mặt bằng cấp nước tầng trệt', 60: 'Mặt bằng thoát nước tầng trệt',
  61: 'Cấp thoát nước và dàn nóng tầng mái', 62: 'Chi tiết lắp đặt cấp thoát nước',
  63: 'Tiêu chuẩn và ký hiệu cấp thoát nước', 64: 'Chi tiết lắp đặt cống thoát nước',
  65: 'Bố trí bình chữa cháy tầng trệt', 66: 'Mặt bằng chống sét mái', 67: 'Chi tiết tiếp địa và chống sét',
  68: 'Sơ đồ nguyên lý báo cháy', 69: 'Mặt bằng báo cháy tầng trệt', 70: 'Chi tiết lắp đặt báo cháy'
};
const GROUPS = { foundation: 'Móng phát sinh', arch: 'Kiến trúc', structure: 'Kết cấu', mep: 'Cơ điện' };
const cleanTitle = t => t.replace(/\s*\((?:TL\s*)?[0-9/ ,.–-]+\)\s*$/i, '').replace(/\s+&\s+/g, ' và ');
const scaleOf = d => {
  const m = (d.title || '').match(/TL\s*([0-9/ ,]+)/i);
  if (m) return m[1].trim();
  return /^1\//.test(d.scale || '') ? d.scale : '';
};
const drawings = ctx.DR.map(d => {
  const isDesign = d.id.startsWith('design-');
  let title = isDesign && TKTC_TITLES[d.pageNumber] ? TKTC_TITLES[d.pageNumber] : cleanTitle(d.title);
  title = title.charAt(0).toUpperCase() + title.slice(1);
  const pad = String(d.pageNumber).padStart(2, '0');
  return {
    id: d.id,
    group: d.category,
    page: d.pageNumber,
    title,
    scale: scaleOf(d),
    thumb: isDesign ? `./assets/hoa-sen/thumbs/design-${pad}.jpg` : `./assets/hoa-sen/thumbs/foundation-${d.pageNumber}.jpg`,
    img: isDesign ? `./assets/hoa-sen/design-full-page-${pad}.png` : `./assets/hoa-sen/foundation-full-page-${d.pageNumber}.png`,
    pdf: isDesign ? './assets/hoa-sen/docs/2026.05.23_TKTC_HOME%20PH%E1%BB%A6%20L%C3%9D.pdf' : './assets/hoa-sen/docs/20260908%20KC%20M%C3%93NG%20PS.pdf',
    source: isDesign ? 'TKTC 23/05/2026' : 'KC móng phát sinh 08/09/2026',
    note: isDesign && !TKTC_TITLES[d.pageNumber] && d.category !== 'structure' ? (d.desc || '') : (d.desc && !/^Trang bản vẽ|^Trang bản/.test(d.desc) ? d.desc : '')
  };
});

// ---------- TMCG ----------
const num = v => (typeof v === 'number' && isFinite(v) ? v : 0);
const fixStt = s => (/^\d+\.\d{6,}$/.test(s) ? String(Math.round(parseFloat(s) * 10) / 10) : s);
const rows = ctx.BOQ;
const totalRow = rows.find(r => /^TỔNG CỘNG/.test(r.stt));
const workRows = rows.slice(0, rows.indexOf(totalRow));
const termRows = rows.slice(rows.indexOf(totalRow) + 1).filter(r => (r.stt || r.content || '').trim());

const secKey = r => r.sec.trim();
const subKey = r => (r.subsec || '').trim();
const sections = [];
const secMap = new Map(), subMap = new Map();
const items = [];
let ctxLabel = '', ctxSub = '';
for (const r of workRows) {
  const sk = secKey(r), bk = subKey(r);
  if (!secMap.has(sk)) {
    const [code, ...rest] = sk.split('. ');
    const s = { id: `s${code}`, code, name: rest.join('. '), subs: [], total: 0, count: 0 };
    secMap.set(sk, s); sections.push(s);
  }
  const sec = secMap.get(sk);
  let sub = null;
  if (bk) {
    const key = `${sk}|${bk}`;
    if (!subMap.has(key)) {
      const [code, ...rest] = bk.split('. ');
      const x = { id: `${sec.id}-${sec.subs.length + 1}`, code: code.replace('.', ''), name: rest.join('. '), total: 0, count: 0 };
      subMap.set(key, x); sec.subs.push(x);
    }
    sub = subMap.get(key);
  }
  const content = (r.content || '').trim();
  // Dòng tiêu đề phần / mục lớn trùng tên với nhóm thì bỏ
  if (!r.dvt && !num(r.total_amt) && (content === sec.name || (sub && content === sub.name))) continue;
  const label = !r.dvt.trim() && !num(r.total_amt) && !num(r.qty);
  const subId = sub ? sub.id : sec.id;
  if (subId !== ctxSub) { ctxSub = subId; ctxLabel = ''; }
  if (label) ctxLabel = content;
  const it = {
    id: r.id, row: r.row, stt: fixStt(String(r.stt)), name: content, unit: r.dvt.trim(), qty: num(r.qty),
    code: (r.code || '').trim(), brand: (r.brand || '').trim(), note: (r.note || '').trim(),
    pm: num(r.price_mat), pl: num(r.price_labor), pt: num(r.price_total), amt: num(r.total_amt),
    vnote: (r.vendor_note || '').trim(), sec: sec.id, sub: sub ? sub.id : '', label,
    ctx: label ? '' : ctxLabel
  };
  items.push(it);
  if (label) continue;
  sec.total += it.amt; sec.count++;
  if (sub) { sub.total += it.amt; sub.count++; }
}
// Mục "II. VỀ NĂNG LỰC..." trong file gốc là ghi chú, không phải hạng mục thi công
for (const s of sections) s.subs = s.subs.filter(x => x.count > 0);

// ---------- Liên kết TMCG -> bản vẽ / 3D (gợi ý theo từ khoá) ----------
const D = (...ids) => ids;
const range = (p, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${p}-${a + i}`);
const RULES = [
  [/bể tự hoại|bể phốt/, D('foundation-6', 'design-48'), []],
  [/đào đất|hố móng|bê tông lót|móng|đà kiềng|cổ cột|bu lông mạ kẽm.*neo j|sika ?grout/, [...range('foundation', 1, 5), 'design-26', 'design-29'], []],
  [/ván khuôn|cốt thép cb|bê tông đá 1x2 m2[05]0 pcb40/, D('foundation-1', 'design-26', 'design-29'), []],
  [/san lấp|tôn nền|nilong|nền cải tạo|cốt thép nền|bê tông nền|đầm chặt/, D('design-30', 'design-31', 'design-9'), []],
  [/xây gạch|trát tường/, D('design-32', 'design-40', 'design-4'), []],
  [/bản mã liên kết chân cột|bu lông nở/, D('design-33', 'design-34'), ['plate', 'bolt']],
  [/cột thép hình/, D('design-34', 'design-38'), ['col', 'post']],
  [/thép hộp mạ kẽm 100x100/, D('design-34', 'design-42'), ['hop']],
  [/vì kèo|sườn gia cường/, D('design-35', 'design-38', 'design-43'), ['i350', 'i250', 'i150', 'i200', 'plate']],
  [/bu long liên kết|bu lông liên kết/, D('design-45', 'design-46'), ['bolt']],
  [/khung treo trần|ống thép d42|bản mã liên kết khung treo|liên kết khung treo trần/, D('design-41', 'design-42'), ['g1', 'g2', 'ngang', 'hop']],
  [/xà gồ mái|xà gồ c mạ kẽm/, D('design-36', 'design-37'), ['xgc', 'nv', 'sau']],
  [/xà gồ thép hộp/, D('design-36'), ['xgc']],
  [/20x20x1\.2mm định hình|canopy|alu(minium)?|alcorest/, D('design-22', 'design-12', 'design-13', 'design-7'), ['cano', 'i350', 'i250', 'i150', 'aluDo', 'aluBac']],
  [/ốp tôn|tôn vách|vách đầu hồi/, D('design-14', 'design-8'), ['vach', 'vachE', 'vachS']],
  [/sơn bề mặt kim loại|sơn lót chống gỉ/, D('design-25'), ['col', 'i350', 'i250', 'xgc']],
  [/tôn mái|mái tôn|máng xối|úp nóc|diềm mái/, D('design-5', 'design-37'), ['sau', 'nv']],
  [/nhà nhân viên|nhà nv/, D('design-16', 'design-17'), []],
  [/lát gạch|ốp gạch|granit|gạch/, D('design-9', 'design-16'), []],
  [/bả bột|sơn hoàn thiện|sơn nước/, D('design-8', 'design-7'), []],
  [/trần (nhựa|thạch cao|pima)|tấm trần|đóng trần/, D('design-10'), ['g1', 'g2']],
  [/bậc|tam cấp/, D('design-11'), []],
  [/bồn hoa/, D('design-21'), []],
  [/tay nắm|khung cửa|cửa cuốn|cửa đi|cửa sổ|vách kính|xingfa|nhôm kính|cửa nhựa|cửa thép/, D('design-20', 'design-15'), []],
  [/bàn bếp|bếp/, D('design-18'), []],
  [/vệ sinh|lavabo|bồn cầu|xí bệt|tiểu|vòi sen|gương|chậu rửa|phễu thu sàn|phiễu thu sàn/, D('design-19', 'design-17'), []],
  [/chống sét|tiếp địa|tiếp đất|điện trở đất|kim thu sét|mối hàn hoá nhiệt|dây đồng trần/, D('design-66', 'design-67'), []],
  [/báo cháy|đầu báo|tủ trung tâm|chuông|nút ấn/, D('design-68', 'design-69', 'design-70'), []],
  [/bình chữa cháy|bình bột|bình co2|pccc/, D('design-65'), []],
  [/điều hòa|máy lạnh|dàn nóng|cassette|ống đồng|ống ga|quạt hút/, D('design-56', 'design-61'), []],
  [/thoát nước|ống upvc|ống pvc d|phễu thu|hố ga|cống/, D('design-60', 'design-64', 'design-62'), []],
  [/cấp nước|bồn nước|ống ppr|máy bơm|van|phao điện/, D('design-59', 'design-62'), []],
  [/đèn pha led|chiếu sáng bảng hiệu|biển hiệu/, D('design-54'), ['sign']],
  [/đèn|chiếu sáng|downlight|công tắc/, D('design-53', 'design-57'), []],
  [/tủ điện|mcb|mccb|rcbo|contactor|cáp điện|dây điện|ổ cắm|ống điện|cadivi|thang máng cáp|cu\/pvc|cu\/xlpe|hdpe|cầu chì|rơle|surge|đồng hồ|pct |mct |phần cấp điện|điện nhẹ|cáp mạng|cat ?6/, D('design-55', 'design-52', 'design-58'), []]
];
const SEC_RULES = {
  sD: [D('design-44', 'design-45', 'design-46', 'design-47'), ['sign', 'post', 'i200']],
  sC: [D('design-11', 'design-21'), []]
};
const lower = s => s.toLowerCase();
for (const it of items) {
  const hay = lower(`${it.name} ${it.code} ${it.ctx || ''}`);
  const dr = new Set(), l3 = new Set();
  for (const [re, ds, ls] of RULES) if (re.test(hay)) { ds.forEach(x => dr.add(x)); ls.forEach(x => l3.add(x)); }
  if (SEC_RULES[it.sec] && !dr.size) { SEC_RULES[it.sec][0].forEach(x => dr.add(x)); SEC_RULES[it.sec][1].forEach(x => l3.add(x)); }
  if (it.sec === 'sD') SEC_RULES.sD[1].forEach(x => l3.add(x));
  it.dr = [...dr].slice(0, 8);
  it.l3 = [...l3];
}

// ---------- Nhóm hạng mục trong mô hình 3D ----------
const MODEL_GROUPS = [
  { id: 'canopy', name: 'Canopy mặt tiền', layers: ['i350', 'i250', 'i150', 'cano', 'xgc', 'rod', 'col'], find: /canopy|alu|alcorest|vì kèo|xà gồ thép hộp/, dr: ['design-22', 'design-35', 'design-7'] },
  { id: 'alu', name: 'Cột ốp Alu mới', layers: ['aluDo', 'aluBac', 'col'], find: /alcorest|ốp cột|ốp alu/, dr: ['design-4', 'design-12', 'design-13', 'design-7'] },
  { id: 'cot', name: 'Cột thép, bản mã và bu lông', layers: ['col', 'post', 'plate', 'bolt'], find: /cột thép|bản mã|bu ?l[oô]ng/, dr: ['design-33', 'design-34'] },
  { id: 'bang-hieu', name: 'Khung bảng hiệu', layers: ['sign', 'post', 'i200'], find: /bảng hiệu|biển hiệu|hộp đèn|chữ nổi/, dr: ['design-44', 'design-45', 'design-47'] },
  { id: 'treo-tran', name: 'Khung treo trần gian Home', layers: ['g1', 'g2', 'ngang', 'hop'], find: /khung treo trần|ống thép d42|100x100/, dr: ['design-41', 'design-42'] },
  { id: 'vach-ton', name: 'Vách tôn mới', layers: ['vach', 'vachE', 'vachS'], find: /ốp tôn|tôn vách|khung thép hộp mã kẽm .* ốp tôn/, dr: ['design-14', 'design-8'] },
  { id: 'mai', name: 'Mái dôi và mái giáp nhà NV', layers: ['sau', 'nv'], find: /mái|xà gồ c|máng/, dr: ['design-5', 'design-37'] },
  { id: 'hien-huu', name: 'Kết cấu hiện hữu', layers: ['colo', 'i400', 'crane', 'roof'], find: /^$/, dr: ['design-3', 'design-6'] }
];
const modelGroups = MODEL_GROUPS.map(g => ({
  id: g.id, name: g.name, layers: g.layers, dr: g.dr,
  items: items.filter(it => g.layers.some(l => it.l3.includes(l)) || g.find.test(lower(it.name))).map(it => it.id)
}));

const data = {
  project: {
    name: 'Cải tạo cửa hàng Hoa Sen Home Phủ Lý',
    place: 'TDP Lão Cầu, phường Hà Nam, tỉnh Ninh Bình',
    tmcgFile: './assets/hoa-sen/docs/2026.08.06%20TMCG%20THI%20CONG%20CAI%20TAO%20CUA%20HANG%20HOA%20SEN%20HOME%20PHU%20LY%20-%20NINH%20BINH%20r1.xlsx',
    tmcgName: 'TMCG thi công cải tạo r1 (06/08/2026)',
    total: num(totalRow.total_amt),
    vat: 0.08
  },
  sections, items, drawings, groups: GROUPS, modelGroups,
  terms: termRows.map(r => ({ head: String(r.stt).trim(), text: [r.content, r.dvt].filter(Boolean).join(' ').trim() }))
};
const out = path.join(root, 'assets/hoa-sen/tra-cuu-data.js');
fs.writeFileSync(out, `// Tự sinh bởi tools/build-tra-cuu-data.cjs. Không sửa tay.\nwindow.HSH_DATA = ${JSON.stringify(data)};\n`);
const linked = items.filter(i => i.dr.length).length;
console.log(`${items.length} dòng TMCG (${linked} có bản vẽ gợi ý), ${sections.length} phần, ${drawings.length} bản vẽ -> ${path.relative(root, out)}`);
