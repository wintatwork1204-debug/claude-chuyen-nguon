// Luật giới hạn: công cụ nào được dùng, trang nào được mở. Không có I/O ở đây để test được.

// Chỉ xem: mở trang, đọc, chụp. Không bấm, không gõ.
export const CONG_CU_DOC = [
  'browser_navigate', 'browser_navigate_back', 'browser_snapshot', 'browser_find',
  'browser_take_screenshot', 'browser_console_messages', 'browser_network_requests',
  'browser_resize', 'browser_hover', 'browser_wait_for', 'browser_tabs',
  'browser_handle_dialog', 'browser_close',
  'browser_kiem_tran_khung', 'browser_doc_chu', 'browser_nhieu_buoc',
];
export const CONG_CU_THAO_TAC = [
  ...CONG_CU_DOC,
  'browser_click', 'browser_type', 'browser_fill_form', 'browser_press_key', 'browser_select_option', 'browser_drag',
  'browser_mouse_click_xy', 'browser_mouse_move_xy', 'browser_mouse_drag_xy', 'browser_mouse_wheel',
];
// Đầy đủ như Claude in Chrome: thêm chạy JavaScript trong trang và tải file lên (chỉ file nằm trong thư mục --ra).
export const CONG_CU_DAY_DU = [...CONG_CU_THAO_TAC, 'browser_evaluate', 'browser_file_upload'];
// Mọi công cụ khác bị chặn, kể cả công cụ mới của bản Playwright sau này. Cố ý không có:
// run_code_unsafe (chạy mã ngay trên máy), drop,
// network_request (lộ token trong header), cookie/storage.

// Công cụ thêm của repo này: đo phần tử lòi khung. Mã cố định, model không sửa được.
export const KIEM_TRAN_KHUNG = {
  name: 'browser_kiem_tran_khung',
  description: 'Đo bằng máy: liệt kê phần tử có chữ lòi ra ngoài khung nhìn hoặc bị cắt trong khung chứa, kèm số pixel. Đặt cỡ khung bằng browser_resize trước.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true },
};
export const DOC_CHU = {
  name: 'browser_doc_chu',
  description: 'Lấy toàn bộ chữ của trang, ưu tiên phần bài viết. Mỗi lần tối đa 20.000 ký tự; trang dài hơn thì gọi tiếp với tu = vị trí được báo.',
  inputSchema: { type: 'object', properties: { tu: { type: 'integer', minimum: 0, description: 'Bắt đầu từ ký tự thứ mấy, mặc định 0' } }, additionalProperties: false },
  annotations: { readOnlyHint: true },
};
// Giữ dưới trần kết quả MCP của Claude Code; vượt trần thì cả chữ lẫn ảnh bị cất ra file và model không thấy.
export const maDocChu = (tu = 0) => `() => {
  const tu = ${Number.isSafeInteger(tu) && tu > 0 ? tu : 0}, toi = tu + 20000;
  const e = document.querySelector('article') ?? document.querySelector('main, [role=main]') ?? document.body;
  const c = e.innerText.trim() || document.body.innerText.trim();
  return c.slice(tu, toi) + (c.length > toi ? '\\n[còn tiếp: trang có ' + c.length + ' ký tự, gọi lại với tu=' + toi + ']' : '');
}`;
export const NHIEU_BUOC = {
  name: 'browser_nhieu_buoc',
  description: 'Chạy lần lượt nhiều công cụ trình duyệt trong một lượt gọi, dừng ở lỗi đầu tiên. Dùng khi đoán trước được từ hai bước trở lên.',
  inputSchema: {
    type: 'object', required: ['buoc'], additionalProperties: false,
    properties: { buoc: { type: 'array', minItems: 1, maxItems: 20, items: {
      type: 'object', required: ['name'], additionalProperties: false,
      properties: { name: { type: 'string', description: 'Tên công cụ, ví dụ browser_click' }, arguments: { type: 'object' } } } } },
  },
};
export const CONG_CU_THEM = [KIEM_TRAN_KHUNG, DOC_CHU, NHIEU_BUOC];
export const MA_KIEM_TRAN_KHUNG = `() => {
  const rong = document.documentElement.clientWidth, ds = [];
  const cuon = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
  for (const e of document.body.querySelectorAll('*')) {
    const chu = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (!chu.length || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const st = getComputedStyle(e), k = e.getBoundingClientRect();
    if (k.width < 2 || k.height < 2) continue;
    const r = document.createRange(); r.selectNodeContents(e); const c = r.getBoundingClientRect();
    const ngoai = Math.max(c.right - rong, -c.left), loi = st.display === 'inline' ? 0 : Math.max(c.right - k.right, k.left - c.left);
    const kieu = ngoai >= 1 && !cuon(e) ? 'ngoài màn hình' : loi >= 1 ? (st.overflowX === 'visible' ? 'lòi khung chứa' : 'bị cắt') : null;
    if (kieu) ds.push({ chu: e.textContent.trim().slice(0, 60), kieu, px: Math.round(kieu === 'ngoài màn hình' ? ngoai : loi) });
  }
  return { rongKhung: rong, trangCuonNgang: document.documentElement.scrollWidth - rong, soCho: ds.length, ds: ds.slice(0, 40) };
}`;

export function congCuDuocDung(cheDo) {
  if (cheDo === 'doc') return new Set(CONG_CU_DOC);
  if (cheDo === 'thao-tac') return new Set(CONG_CU_THAO_TAC);
  if (cheDo === 'day-du') return new Set(CONG_CU_DAY_DU);
  throw new Error(`Chế độ lạ "${cheDo}": chỉ nhận doc, thao-tac hoặc day-du`);
}

export function docMien(chuoi) {
  const ds = (chuoi ?? '').split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (ds.length === 1 && ds[0] === '*') return ['*']; // "*" phải đứng một mình
  for (const m of ds) {
    const hopLe = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(m);
    if (!hopLe) throw new Error(`Tên miền sai: "${m}". Ghi dạng example.com, không kèm https:// hay đường dẫn`);
    if (!m.includes('.') && m !== 'localhost') throw new Error(`Tên miền quá rộng: "${m}"`);
  }
  return [...new Set(ds)];
}

export function docMienPhu(chuoi) {
  const ds = docMien(chuoi);
  if (ds.includes('*')) throw new Error('Danh sách phụ không nhận "*"');
  return ds;
}

export function khopMien(host, mien) {
  if (mien.includes('*')) return true;
  const h = host.toLowerCase().replace(/\.$/, '');
  return mien.some((m) => h === m || h.endsWith('.' + m));
}

export function kiemUrl(url, mien) {
  let u;
  if (String(url) !== 'about:blank' && !/^https?:\/\/[^/\\]/i.test(url)) return `Địa chỉ sai, cần đủ https://…: ${url}`;
  // Playwright tự thêm https:// khi thiếu; ở đây đòi đủ để luật chặn và trình duyệt hiểu giống nhau.
  try { u = new URL(url); } catch { return `Địa chỉ sai, cần đủ https://…: ${url}`; }
  if (u.href === 'about:blank') return null;
  if (!['http:', 'https:'].includes(u.protocol)) return `Không mở loại địa chỉ ${u.protocol}`;
  if (u.username || u.password) return 'Không mở địa chỉ có kèm tên đăng nhập hay mật khẩu';
  if (!khopMien(u.hostname, mien)) return `Trang ${u.hostname} ngoài danh sách cho phép (${mien.join(', ')})`;
  return null;
}

// Trả null nếu được phép, trả lý do nếu chặn.
export function kiemLenh(ten, thamSo, { cheDo, mien }) {
  if (!congCuDuocDung(cheDo).has(ten)) {
    return CONG_CU_DAY_DU.includes(ten)
      ? `Công cụ ${ten} cần chế độ ${CONG_CU_THAO_TAC.includes(ten) ? 'thao-tac' : 'day-du'}; phiên này đang ở ${cheDo}`
      : `Công cụ ${ten} bị khóa`;
  }
  const a = thamSo ?? {};
  if (typeof a !== 'object' || Array.isArray(a)) return 'Tham số sai dạng';
  const an = Object.keys(a).find((k) => k.startsWith('_'));
  if (an) return `Tham số ${an} không được dùng`; // Playwright đọc _meta.cwd dù không ghi trong mô tả công cụ
  if (a.url !== undefined && mien) { // mien = null: Chrome thật, server hỏi người dùng theo từng trang
    const loi = kiemUrl(String(a.url), mien);
    if (loi) return loi;
  }
  if (a.filename !== undefined && !/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]*$/u.test(String(a.filename))) {
    return 'Tên file chỉ gồm chữ, số, dấu chấm, gạch; không kèm thư mục';
  }
  if (ten === 'browser_handle_dialog' && cheDo === 'doc' && a.accept !== false) {
    return 'Chế độ doc chỉ được đóng hộp thoại (accept: false)';
  }
  return null;
}

// Chặn ở tầng phân giải tên của Chrome: áp cả cho chuyển hướng, bấm link và tài nguyên phụ.
export function luatPhanGiai(mien, mienPhu = []) {
  const tat = [...mien, ...mienPhu];
  if (tat.includes('*')) return null;
  return ['MAP * ~NOTFOUND', ...tat.flatMap((m) => [`EXCLUDE ${m}`, `EXCLUDE *.${m}`])].join(' , ');
}
