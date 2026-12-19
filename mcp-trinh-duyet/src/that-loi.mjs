// Trạng thái chỉ sống trong phiên. Context, hộp hỏi và hai thao tác tệp do bên gọi cấp.
import {
  CONG_CU_THEM, MA_KIEM_TRAN_KHUNG, congCuDuocDung, kiemLenh, kiemUrl, maDocChu,
} from './gioi-han.mjs';

const str = { type: 'string' }, num = { type: 'number' }, bool = { type: 'boolean' };
const int = { type: 'integer', minimum: 0 }, size = { ...int, minimum: 1 };
const arr = items => ({ type: 'array', items });
const obj = (properties, ...required) => ({ type: 'object', properties, required, additionalProperties: false });
const target = { target: { ...str, description: 'Mã ref trong cây mới nhất' }, ref: str, element: str };
const button = { enum: ['left', 'middle', 'right'] };
const xy = { x: num, y: num }, wh = { width: size, height: size };
const field = obj({ ...target, name: str, type: { enum: ['textbox', 'checkbox', 'radio', 'combobox', 'slider'] }, value: str }, 'type', 'value');
const tool = (name, description, ...args) => ({ name: 'browser_' + name, description, inputSchema: obj(...args) });
const tools = [
  tool('tabs', 'Liệt kê, mở, chọn hoặc đóng tab theo số cố định.', {
    action: { enum: ['list', 'new', 'select', 'close'] }, index: int, url: str,
  }, 'action'),
  tool('navigate', 'Mở URL trong tab của agent đang chọn; chưa có thì mở tab mới. Không đè lên tab của người dùng.', { url: str }, 'url'),
  tool('navigate_back', 'Quay lại trong tab của agent.', {}),
  tool('snapshot', 'Cây truy cập và mã ref để thao tác. Mỗi lần tối đa 20.000 ký tự, dài hơn thì gọi tiếp với tu. Cần một nút hay ô cụ thể thì dùng browser_find.', { tu: int }),
  tool('find', 'Tìm chữ trong cây, không phân biệt hoa thường.', { text: str, maxResults: size }, 'text'),
  tool('click', 'Bấm theo ref.', { ...target, button, doubleClick: bool, modifiers: arr(str) }),
  tool('hover', 'Trỏ vào phần tử theo ref.', target),
  tool('drag', 'Kéo giữa hai ref.', { startTarget: str, endTarget: str, startElement: str, endElement: str }, 'startTarget', 'endTarget'),
  tool('type', 'Điền theo ref. submit để nhấn Enter.', { ...target, text: str, submit: bool, slowly: bool }, 'text'),
  tool('fill_form', 'Điền các trường theo ref.', { fields: arr(field) }, 'fields'),
  tool('press_key', 'Nhấn phím, ví dụ Enter.', { key: str }, 'key'),
  tool('select_option', 'Chọn giá trị theo ref.', { ...target, values: arr(str) }, 'values'),
  tool('mouse_click_xy', 'Bấm theo pixel CSS.', { ...xy, button, clickCount: size }, 'x', 'y'),
  tool('mouse_move_xy', 'Di chuột theo pixel CSS.', xy, 'x', 'y'),
  tool('mouse_drag_xy', 'Kéo theo pixel CSS.', { startX: num, startY: num, endX: num, endY: num }, 'startX', 'startY', 'endX', 'endY'),
  tool('mouse_wheel', 'Cuộn tại con trỏ.', { deltaX: num, deltaY: num }),
  tool('take_screenshot', 'Ảnh JPEG theo pixel CSS. clip cắt vùng xem. Chỉ lưu khi có filename.', {
    filename: str, clip: obj({ x: int, y: int, ...wh }, 'x', 'y', 'width', 'height'), fullPage: bool,
  }),
  tool('console_messages', 'Dòng console đã lọc trong bộ nhớ.', { all: bool, level: str }),
  tool('network_requests', 'Phương thức và URL đã lọc trong bộ nhớ.', { all: bool, static: bool }),
  tool('wait_for', 'Chờ chữ xuất hiện, biến mất hoặc chờ time giây (tối đa 30).', { time: num, text: str, textGone: str }),
  tool('resize', 'Đổi cỡ vùng nhìn.', wh, 'width', 'height'),
  tool('handle_dialog', 'Trả lời hộp thoại đang mở.', { accept: bool, promptText: str }, 'accept'),
  tool('evaluate', 'Chạy hàm JavaScript không tham số trong trang.', { function: str }, 'function'),
  tool('file_upload', 'Sau khi bấm nút chọn tệp: gửi các tệp nằm trong thư mục ra. Bỏ paths để hủy chọn.', { paths: arr(str) }),
  ...CONG_CU_THEM,
];
export function danhSach(cheDo) {
  const allow = congCuDuocDung(cheDo);
  return tools.filter(t => allow.has(t.name));
}

class Chan extends Error {}
function can(ok, reason = 'Tham số không hợp lệ') {
  if (!ok) throw new Chan(reason);
}
function dungKieu(v, s) {
  if (s.enum) return s.enum.includes(v);
  if (s.type === 'array') return Array.isArray(v) && v.every(x => dungKieu(x, s.items));
  if (s.type === 'object') return v && typeof v === 'object' && !Array.isArray(v)
    && (s.required ?? []).every(k => Object.hasOwn(v, k))
    && (!s.properties || Object.keys(v).every(k => Object.hasOwn(s.properties, k) && dungKieu(v[k], s.properties[k])));
  if (s.type === 'integer') return Number.isSafeInteger(v) && v >= s.minimum;
  return typeof v === s.type && (s.type !== 'number' || Number.isFinite(v));
}

export function che(text) {
  return String(text).replace(/(https?:\/\/)[^/\s?#]*@/gi, '$1***@')
    .replace(/([?&#])([^=&#?\s]+)=([^&#\s]*)/gu, (full, sep, key) => {
      let decoded;
      try { decoded = decodeURIComponent(key.replaceAll('+', ' ')); } catch { decoded = 'secret'; }
      const sensitive = /code|state|token|session|key|pass|secret|sig|auth|credential|jwt|ticket|saml|assertion|nonce|csrf|cookie|^sid$|^pwd$/i;
      return sensitive.test(decoded.replace(/[^a-z\d]/gi, '')) ? sep + key + '=***' : full;
    });
}
const txt = value => ({ type: 'text', text: che(typeof value === 'string' ? value : JSON.stringify(value)) });
export const loi = message => ({ isError: true, content: [txt('BỊ CHẶN: ' + message)] });
const host = url => !kiemUrl(url, ['*']) && url !== 'about:blank' ? new URL(url).hostname : '';
const doi = 'Trang hoặc khung đã đổi. Hãy xem lại trang.';
const camKhung = 'Không xác minh được đích hoặc có khung chưa được phép.';
const khung = 'iframe, frame, object, embed';
const tuongTac = ':is(a[href],button,input:not([type=hidden]),select,textarea,[role],[tabindex],[contenteditable=true],summary):not(iframe,frame,object,embed)';
const opts = { timeout: 5000 };
// Lệnh trả nội dung nhiều khung hoặc nhắm theo tọa độ: khung nào đổi giữa chừng cũng phải làm lại.
// Lệnh khác chỉ dừng khi trang chính đổi, để quảng cáo hay khung trò chuyện tự tải không làm hỏng thao tác.
const XET_MOI_KHUNG = new Set(['snapshot', 'find', 'take_screenshot', 'mouse_click_xy', 'mouse_move_xy', 'mouse_drag_xy', 'mouse_wheel', 'drag', 'file_upload', 'handle_dialog']);
const DOC_LAI_DUOC = new Set(['snapshot', 'find', 'take_screenshot', 'doc_chu', 'kiem_tran_khung'].map(x => 'browser_' + x));
const nghi = (ms, signal) => cho(new Promise(resolve => setTimeout(resolve, ms)), signal);
const HANH_DONG = new Set(['click', 'type', 'fill_form', 'press_key', 'select_option', 'drag', 'mouse_click_xy', 'mouse_drag_xy']);
function boRef(t) {
  for (const el of t.handles) el.dispose().catch(() => {});
  t.handles.clear();
  t.refs.clear();
  t.ma.clear();
}

// Một số API (evaluate, chuột...) không nhận signal. Bỏ chờ ngay và chặn mọi bước sau.
export function cho(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    Promise.resolve(promise).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

// Tiện ích Playwright biến chính trang kết nối thành một tab about:blank và giao cho phiên. Đó là tab trống do
// agent (không phải người dùng) tạo ra khi nối: một tab about:blank duy nhất lúc vừa nối. Nơi gọi bật cờ
// tabTrongCuaAgent khi biết chắc tình huống này; tab đó thuộc agent, được dùng cho lần mở trang đầu và đóng khi hết phiên.
export function laTabTrongMoiNoi(context) {
  const pages = context.pages();
  return pages.length === 1 && !pages[0].isClosed() && pages[0].url() === 'about:blank' ? pages[0] : null;
}

export function taoPhien(context, { cheDo = 'doc', phep, ghiAnh, docTep, thuMucRa = 'ra', tabTrongCuaAgent = false } = {}) {
  const schemas = new Map(danhSach(cheDo).map(t => [t.name, t.inputSchema]));
  const own = new Set(), tabs = new Map();
  // Tab trống có sẵn của agent, chưa dùng. Người dùng tự đưa nó tới trang khác thì thành tab của họ, không còn ở đây.
  let sanTrong = tabTrongCuaAgent ? laTabTrongMoiNoi(context) : null, ketThuc = false;
  if (sanTrong) own.add(sanTrong);
  const allowed = url => phep.duoc(host(url));
  let current, tabId = 0, refId = 0;
  // ro: agent tự đưa địa chỉ này nên nhắc lại được. Còn lại thì không nói tên trang, vì đó có thể là tab riêng.
  async function xin(url, signal, ro = false) {
    signal.throwIfAborted();
    if (allowed(url)) return;
    const h = host(url);
    can(h, 'Chỉ dùng địa chỉ HTTP hoặc HTTPS hợp lệ.');
    const lyDo = await cho(phep.xin(h, signal), signal);
    signal.throwIfAborted();
    can(!lyDo, ro ? lyDo : 'Trang ở tab này chưa được người dùng cho phép, hoặc ứng dụng không hiện được hộp hỏi. Không tìm đường vòng.');
  }
  function okFrame(p, f) {
    if (!f || !p.frames().includes(f) || !allowed(p.url())) return false;
    for (; f; f = f.parentFrame()) {
      if (f.isDetached()) return false;
      if (f === p.mainFrame()) return allowed(f.url());
      // Khung trống do chính trang cha tạo, nội dung thuộc trang cha.
      if (!/^about:(blank|srcdoc)/.test(f.url()) && !allowed(f.url())) return false;
    }
    return false;
  }
  const mixed = p => p.frames().some(f => !okFrame(p, f));
  function source(p, event) {
    if (event.worker?.()) return false;
    // Chrome không luôn cung cấp frame cho console và dialog.
    return event.frame ? okFrame(p, event.frame()) : !mixed(p);
  }
  function watch(p) {
    if (tabs.has(p)) return tabs.get(p);
    const t = { p, id: tabId++, doc: 0, change: new AbortController(), doiTrang: new AbortController(), refs: new Map(), ma: new Map(), handles: new Set(), logs: [] };
    tabs.set(p, t);
    function reset(f) {
      if (f === p.mainFrame()) {
        t.doc++;
        boRef(t);
        t.dialog = t.file = null;
        t.doiTrang.abort(new Chan(doi));
        t.doiTrang = new AbortController();
      } else {
        // Khung con nạp tài liệu mới thì Playwright có thể dùng lại mã cũ cho nút khác.
        for (const [code, id] of t.ma) if (/^f\d/.test(code)) { t.ma.delete(code); t.refs.delete(id); }
      }
      t.change.abort(new Chan(doi));
      t.change = new AbortController();
    }
    p.on('framenavigated', f => {
      if (p === sanTrong && f === p.mainFrame() && p.url() !== 'about:blank') { own.delete(p); sanTrong = null; }
    });
    p.on('close', () => {
      if (p === sanTrong) sanTrong = null;
      reset(p.mainFrame());
      tabs.delete(p);
      own.delete(p);
      if (current === t) current = null; // không tự nhảy sang tab khác: đó có thể là tab của người dùng
    });
    p.on('popup', child => {
      if (own.has(p)) own.add(child);
      watch(child);
    });
    for (const event of ['framenavigated', 'frameattached', 'framedetached']) p.on(event, reset);
    function log(kind, value, level) {
      t.logs.push({ kind, doc: t.doc, value: che(value).slice(0, 4000), level });
      if (t.logs.length > 200) t.logs.shift();
    }
    p.on('request', r => {
      try {
        if (!okFrame(p, r.frame()) || !host(r.url())) return;
        if (r.isNavigationRequest() && !allowed(r.url())) return;
        log('network_requests', r.method() + ' ' + r.url(), r.resourceType());
      } catch { /* worker hoặc yêu cầu trước khi có khung */ }
    });
    p.on('console', m => {
      if (source(p, m)) log('console_messages', '[' + m.type() + '] ' + m.text(), m.type());
    });
    p.on('dialog', d => {
      t.dialog = { d, safe: source(p, d) };
      t.interrupt?.abort();
    });
    return t;
  }
  context.on('page', watch);
  for (const p of context.pages()) watch(p);
  function list() {
    return [...tabs.values()].map(t => {
      const label = own.has(t.p) ? 'tab của agent' : 'tab của người dùng';
      const url = t.p.url();
      if (!allowed(url)) return '- ' + t.id + ': ' + label;
      return '- ' + t.id + ': ' + (current === t ? '(current) ' : '') + label + ' ' + url;
    }).join('\n') || 'Không có tab.';
  }
  function same(t, signal, moiKhung = true) {
    const { p, doc } = t, khoa = moiKhung ? 'change' : 'doiTrang', goc = t[khoa];
    const url = p.url();
    const frames = new Map(p.frames().map(f => [f, f.url()]));
    return () => {
      signal.throwIfAborted();
      can(tabs.has(p) && !p.isClosed() && t.doc === doc && goc === t[khoa] && p.url() === url, doi);
      if (!moiKhung) return;
      const now = p.frames();
      can(now.length === frames.size && now.every(f => f.url() === frames.get(f)), doi);
    };
  }
  async function chuyen(t, url, signal) {
    const { p } = t;
    signal.throwIfAborted();
    can(own.has(p), 'Không điều hướng đè tab của người dùng.');
    boRef(t);
    const options = { timeout: 30000, waitUntil: 'commit', signal };
    const before = t.doc;
    await cho(url ? p.goto(url, options) : p.goBack(options), signal);
    const check = same(t, signal);
    check();
    can(t.doc <= before + 1, doi);
    if (p.url() !== 'about:blank') await xin(p.url(), signal);
    check();
    await cho(p.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {}), signal);
    if (p.url() !== 'about:blank') await xin(p.url(), signal);
    return list();
  }
  // Bấm link hay gửi biểu mẫu làm trang chuyển là kết quả bình thường, không phải lỗi.
  async function sauChuyen(t, doc, signal) {
    const { p } = t;
    await cho(p.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {}), signal);
    can(tabs.has(p) && !p.isClosed(), 'Tab đã đóng sau thao tác.');
    const check = same(t, signal);
    await xin(p.url(), signal);
    check();
    return (t.doc === doc ? 'Đã gửi thao tác. Một khung trong trang vừa đổi; xem lại trang để chắc kết quả.' : 'Đã thực hiện. Trang đã chuyển.') + '\n' + list();
  }
  async function tab(action, a, signal) {
    if (action === 'list') return list();
    if (action === 'new') {
      const url = a.url ?? 'about:blank';
      if (url !== 'about:blank') await xin(url, signal, true);
      signal.throwIfAborted();
      // Lần mở đầu dùng lại tab trống có sẵn thay vì để nó nằm đó.
      let p = sanTrong && !sanTrong.isClosed() && tabs.has(sanTrong) && sanTrong.url() === 'about:blank' ? sanTrong : null;
      if (p) {
        sanTrong = null;
        await cho(p.bringToFront().catch(() => {}), signal);
      } else {
        p = await cho(context.newPage().then(page => {
          // Hết phiên giữa lúc Chrome đang mở tab: tab đến muộn không được để lại.
          if (ketThuc) { page.close().catch(() => {}); return page; }
          own.add(page);
          watch(page);
          return page;
        }), signal);
      }
      signal.throwIfAborted();
      can(p.url() === 'about:blank' && !p.isClosed(), doi);
      current = tabs.get(p);
      return url === 'about:blank' ? list() : chuyen(current, new URL(url).href, signal);
    }
    const t = a.index === undefined ? current : [...tabs.values()].find(x => x.id === a.index);
    can(t, 'Không có tab này.');
    const { p } = t, check = same(t, signal);
    if (action === 'close') can(own.has(p), 'Không đóng tab của người dùng.');
    if (!(own.has(p) && p.url() === 'about:blank')) await xin(p.url(), signal);
    check();
    if (action === 'close') await cho(p.close(), signal);
    else {
      await cho(p.bringToFront(), signal);
      check();
      current = t;
    }
    return list();
  }

  async function run(name, a, signal) {
    signal.throwIfAborted();
    const err = kiemLenh(name, a, { cheDo, mien: null });
    can(!err, err);
    can(schemas.has(name), 'Công cụ bị khóa.');
    can(dungKieu(a, schemas.get(name)));
    const cmd = name.slice(8);
    if (cmd === 'tabs') return tab(a.action, a, signal);
    if (cmd === 'navigate') {
      if (!current || !own.has(current.p)) return tab('new', a, signal);
      const dich = current;
      await xin(a.url, signal, true);
      return chuyen(dich, new URL(a.url).href, signal);
    }
    const t = current;
    can(t, 'Chưa chọn tab. Mở trang bằng browser_navigate, hoặc chọn tab bằng browser_tabs.');
    const moiKhung = XET_MOI_KHUNG.has(cmd), khoa = moiKhung ? 'change' : 'doiTrang';
    const { p, doc } = t, goc = t[khoa], samePage = same(t, signal, moiKhung);
    await xin(p.url(), signal);
    samePage();
    if (cmd === 'navigate_back') return chuyen(t, null, signal);
    const interrupt = new AbortController();
    const active = AbortSignal.any([signal, goc.signal, interrupt.signal]);
    const options = { ...opts, signal: active };
    const check = () => {
      samePage();
      can(okFrame(p, p.mainFrame()), doi);
      active.throwIfAborted();
    };
    async function step(fn) {
      check();
      const value = await cho(fn(), active);
      check();
      return value;
    }
    // Gửi một thao tác. Trang chuyển giữa chừng thì vẫn chờ được Playwright trả lời là thao tác đã tới nơi hay chưa.
    let gui = null;
    async function lam(fn, cuoi = true) {
      check();
      const viec = Promise.resolve(fn({ ...opts, signal: AbortSignal.any([signal, interrupt.signal]) }));
      gui = { cuoi, xong: viec.then(() => true, () => false) };
      const value = await cho(viec, active);
      check();
      return value;
    }
    function dialog() {
      samePage();
      can(t.dialog?.safe && source(p, t.dialog.d), camKhung);
      return t.dialog.d;
    }
    if (cmd === 'handle_dialog') {
      const d = dialog();
      t.dialog = null;
      await step(() => a.accept ? d.accept(a.promptText) : d.dismiss());
      return 'Đã trả lời.';
    }
    if (t.dialog) {
      const d = dialog();
      return d.type() + ': ' + d.message();
    }
    async function chooser() {
      const file = t.file;
      can(file, 'Không có hộp chọn tệp.');
      let duoc = false;
      try { duoc = okFrame(p, await step(() => file.element().ownerFrame())); } finally { if (!duoc && t.file === file) t.file = null; }
      can(file === t.file && duoc, camKhung);
      return file;
    }
    if (cmd === 'file_upload') {
      const file = await chooser();
      const files = (a.paths ?? []).map(path => {
        try { return docTep(path); } catch { throw new Chan('Không đọc được tệp. Chỉ tải được tệp thường nằm trong thư mục ' + thuMucRa + '; chép tệp vào đó rồi gọi lại.'); }
      });
      await step(() => file.setFiles(files, options));
      if (t.file === file) t.file = null;
      return 'Đã xử lý hộp chọn tệp.';
    }
    const temporary = new Set();
    async function targetOf(arg) {
      const get = t.refs.get(arg.target ?? arg.ref);
      can(get, 'Ref không hợp lệ. Hãy lấy cây mới.');
      const el = await step(() => get(options));
      if (!t.handles.has(el)) temporary.add(el);
      const f = await step(() => el.ownerFrame());
      can(okFrame(p, f), camKhung);
      return el;
    }
    async function snapshot() {
      const lines = [];
      // Cùng phần tử giữ nguyên ref qua các lần xem, tới khi trang chuyển. Lúc dùng vẫn kiểm lại khung chứa nó.
      function ref(code) {
        if (!t.ma.has(code)) {
          t.ma.set(code, 'e' + ++refId);
          t.refs.set('e' + refId, o => p.getByRef(code).elementHandle(o));
        }
        return ' [ref=' + t.ma.get(code) + ']';
      }
      const khungCon = await step(() => p.ariaSnapshotJSON({ ...options, mode: 'ai' }));
      // Cây của Playwright ghép sẵn mọi khung. Bỏ phần của khung chưa được phép trước khi trả.
      async function render(nodes, indent = '') {
        for (const node of nodes) {
          if (typeof node === 'string') { lines.push(indent + '- ' + node); continue; }
          const { role, name, text, children, ref: code, baseURI, cursor, ...props } = node;
          const coRef = /^(f\d+)?e\d+$/.test(code ?? '');
          if (role === 'generic' && !name && !text && !cursor && children) { await render(children, indent); continue; }
          let duoc = true;
          if (role === 'iframe' && children?.length && mixed(p)) {
            duoc = false;
            if (coRef) {
              const el = await step(() => p.getByRef(code).elementHandle(options));
              try { duoc = okFrame(p, await step(() => el.contentFrame())); } finally { el.dispose().catch(() => {}); }
            }
          }
          const link = role !== 'iframe' && coRef ? ref(code) : '';
          const extra = Object.keys(props).length ? ' ' + JSON.stringify(props) : '';
          lines.push(indent + '- ' + [role, name, text].filter(Boolean).join(' ') + link + extra + (duoc ? '' : ' (khung của trang khác, chưa được phép)'));
          if (children && duoc) await render(children, indent + '  ');
        }
      }
      await render(khungCon);
      check();
      if (cmd === 'snapshot') {
        const cay = lines.join('\n'), tu = a.tu ?? 0, toi = tu + 20000;
        return cay.slice(tu, toi) + (cay.length > toi ? `\n[còn tiếp: cây có ${cay.length} ký tự, gọi lại với tu=${toi}, hoặc tìm bằng browser_find]` : '');
      }
      return lines.join('\n').split('\n').filter(line => line.toLowerCase().includes(a.text.toLowerCase()))
        .slice(0, a.maxResults ?? 100).join('\n') || 'Không tìm thấy.';
    }
    async function chup() {
      const { filename, fullPage, clip } = a;
      can(!(fullPage && clip));
      const mask = [];
      if (mixed(p)) {
        // Che cả khung ngoài nếu bên trong có khung chưa duyệt.
        const loc = p.locator(khung);
        const found = new Set();
        for (const el of await step(() => loc.elementHandles())) {
          try { found.add(await step(() => el.contentFrame())); }
          finally { el.dispose().catch(() => {}); }
        }
        can(p.mainFrame().childFrames().every(f => found.has(f)), camKhung);
        mask.push(loc);
      }
      const data = await step(() => p.screenshot({
        ...options, type: 'jpeg', scale: 'css', quality: 85, clip, fullPage, mask,
        style: mask.length ? khung + ' {visibility:hidden!important}' : undefined,
      }));
      check();
      if (filename !== undefined) {
        try { ghiAnh(filename, data); } catch { throw new Chan('Không lưu được ảnh: tên đã có hoặc không hợp lệ. Đổi tên rồi thử lại.'); }
        return 'Đã lưu ' + filename;
      }
      return { type: 'image', mimeType: 'image/jpeg', data: data.toString('base64') };
    }
    async function point(x, y) {
      can(x >= 0 && y >= 0);
      for (const f of p.frames()) {
        if (okFrame(p, f) || !okFrame(p, f.parentFrame())) continue;
        const el = await step(() => f.frameElement());
        try {
          const b = await step(() => el.boundingBox());
          can(b && (x < b.x - 1 || y < b.y - 1 || x > b.x + b.width + 1 || y > b.y + b.height + 1), camKhung);
        } finally { el.dispose().catch(() => {}); }
      }
    }
    // Phím đi vào khung đang giữ con trỏ nhập; khung đó phải được phép.
    async function tieuDiem() {
      for (let f = p.mainFrame(); mixed(p) && f;) {
        const h = await step(() => f.evaluateHandle(() => {
          let e = document.activeElement;
          while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement;
          // Phần tử khác có thể giấu một khung trong shadow root đóng mà mã trang không nhìn vào được.
          const ro = !e || e.isContentEditable || /^(html|body|iframe|frame|object|embed|input|textarea|select|button|a|summary)$/i.test(e.tagName);
          return ro ? e : 'kin';
        }));
        try {
          const el = h.asElement();
          can(el || await step(() => h.jsonValue()) !== 'kin', 'Không xác minh được phím sẽ vào đâu vì trang có khung chưa được phép. Bấm vào ô cần gõ rồi thử lại.');
          f = el && await step(() => el.contentFrame());
        } finally { h.dispose().catch(() => {}); }
        if (f) can(okFrame(p, f), camKhung);
      }
    }
    // Cuộn tác động vào khung dưới con trỏ: đưa con trỏ tới chỗ không có khung lạ rồi mới cuộn.
    async function choCuon() {
      const [w, h] = await step(() => p.mainFrame().evaluate(() => [innerWidth, innerHeight]));
      for (const [x, y] of [...(t.chuot ? [t.chuot] : []), [w / 2, h / 2], [8, h / 2], [w - 30, h / 2], [w / 2, 8]]) {
        try { await point(x, y); } catch (e) { if (e?.message !== camKhung) throw e; continue; }
        await step(() => p.mouse.move(x, y));
        t.chuot = [x, y];
        return;
      }
      can(false, camKhung);
    }
    async function drag(x, y, endX, endY) {
      await point(x, y);
      await point(endX, endY);
      await step(() => p.mouse.move(x, y));
      let down = false;
      try {
        await step(() => { down = true; return p.mouse.down(); });
        await step(() => p.mouse.move(endX, endY, { steps: 8 }));
      } finally {
        if (down && t[khoa] === goc) await lam(() => p.mouse.up());
        t.chuot = [endX, endY];
      }
    }
    async function center(id) {
      const el = await targetOf({ target: id });
      const b = await step(() => el.boundingBox());
      can(b, 'Không thấy phần tử.');
      return [b.x + b.width / 2, b.y + b.height / 2];
    }
    async function action() {
      switch (cmd) {
        case 'snapshot': case 'find': return snapshot();
        case 'take_screenshot': return chup();
        case 'doc_chu': case 'kiem_tran_khung': case 'evaluate': {
          const script = cmd === 'doc_chu' ? maDocChu(a.tu) : cmd === 'kiem_tran_khung' ? MA_KIEM_TRAN_KHUNG : a.function;
          const value = await step(() => p.mainFrame().evaluate('(' + script + ')()'));
          return typeof value === 'string' ? value : JSON.stringify(value) ?? 'undefined';
        }
        case 'console_messages': case 'network_requests':
          return t.logs.filter(l => l.kind === cmd && (a.all || l.doc === t.doc))
            .filter(l => cmd === 'console_messages' ? !a.level || l.level === a.level :
              a.static || !['image', 'font', 'stylesheet', 'script'].includes(l.level))
            .map(l => l.value).join('\n') || 'Không có sự kiện.';
        case 'click': case 'hover': case 'type': case 'select_option': {
          const el = await targetOf(a);
          t.chuot = null;
          if (cmd === 'click') await lam(o => el.click({ ...o, button: a.button, modifiers: a.modifiers, clickCount: a.doubleClick ? 2 : 1 }));
          if (cmd === 'hover') await step(() => el.hover(options));
          if (cmd === 'select_option') await lam(o => el.selectOption(a.values, o));
          if (cmd === 'type') {
            await lam(o => a.slowly ? el.type(a.text, { ...o, delay: 50 }) : el.fill(a.text, o), !a.submit);
            if (a.submit) await lam(o => el.press('Enter', o));
          }
          break;
        }
        case 'fill_form':
          for (const [i, field] of a.fields.entries()) {
            const cuoi = i === a.fields.length - 1;
            const el = await targetOf(field);
            const { type, value } = field;
            if (type === 'combobox') await lam(o => el.selectOption({ label: value }, o), cuoi);
            else if (type === 'radio' || type === 'checkbox') {
              can(['true', 'false'].includes(value));
              await lam(o => el.setChecked(value === 'true', o), cuoi);
            } else await lam(o => el.fill(value, o), cuoi);
          }
          break;
        case 'press_key':
          await tieuDiem();
          await lam(() => p.keyboard.press(a.key));
          break;
        case 'drag': return drag(...await center(a.startTarget), ...await center(a.endTarget));
        case 'mouse_drag_xy': return drag(a.startX, a.startY, a.endX, a.endY);
        case 'mouse_move_xy': case 'mouse_click_xy':
          await point(a.x, a.y);
          if (cmd === 'mouse_move_xy') { await step(() => p.mouse.move(a.x, a.y)); t.chuot = [a.x, a.y]; }
          else {
            can((a.clickCount ?? 1) <= 3);
            t.chuot = [a.x, a.y];
            await lam(() => p.mouse.click(a.x, a.y, { button: a.button, clickCount: a.clickCount }));
          }
          break;
        case 'mouse_wheel':
          if (mixed(p)) await choCuon();
          await step(() => p.mouse.wheel(a.deltaX ?? 0, a.deltaY ?? 0));
          break;
        case 'resize':
          can(a.width <= 8192 && a.height <= 8192);
          await step(() => p.setViewportSize({ width: a.width, height: a.height }));
          break;
        case 'wait_for': {
          can((a.time ?? 1) > 0 && (a.text || a.textGone || a.time));
          const timeout = Math.min(30, a.time ?? 10) * 1000;
          const waits = [];
          for (const [text, state] of [[a.text, 'visible'], [a.textGone, 'hidden']]) {
            if (text) waits.push(p.mainFrame().getByText(text).first().waitFor({ timeout, state, signal: active }));
          }
          if (waits.length) await step(() => Promise.race(waits));
          else await step(() => new Promise(resolve => {
            const timer = setTimeout(resolve, timeout);
            active.addEventListener('abort', () => clearTimeout(timer), { once: true });
          }));
          break;
        }
        default: throw new Chan('Công cụ bị khóa.');
      }
    }
    async function choTep() {
      if (!schemas.has('browser_file_upload')) {
        t.file = null;
        return 'Trang đòi chọn tệp, nhưng quyền của phiên này không gồm tải tệp lên (cần --day-du). Đã bỏ qua hộp chọn tệp.';
      }
      await chooser();
      return 'Đang chờ chọn tệp. Dùng browser_file_upload: paths là tệp trong thư mục ' + thuMucRa + ', bỏ paths để hủy.';
    }
    check();
    t.interrupt = interrupt;
    // Nghe sự kiện này làm Chrome không tự mở hộp chọn tệp, nên chỉ nghe trong lúc agent thao tác.
    const nhanTep = file => { t.file = file; };
    if (HANH_DONG.has(cmd)) p.on('filechooser', nhanTep);
    try {
      if (t.file) return await choTep();
      const soTab = tabs.size;
      const result = await action();
      check();
      if (HANH_DONG.has(cmd)) await step(() => new Promise(ok => setTimeout(ok, 300)));
      if (t.file) return await choTep();
      return result ?? 'Đã thực hiện.' + (tabs.size > soTab ? ' Có tab mới.\n' + list() : '');
    } catch (e) {
      if (!t.dialog && gui && t[khoa] !== goc && !signal.aborted) {
        const toi = gui.cuoi && await cho(Promise.race([gui.xong, nghi(5000, signal)]), signal);
        can(toi === true, 'Trang đổi trước khi xác nhận được thao tác. Xem lại trang để biết đã có hiệu lực chưa.');
        return await sauChuyen(t, doc, signal);
      }
      if (t[khoa] !== goc && !signal.aborted) throw new Chan(doi);
      if (!t.dialog && cmd === 'evaluate' && !active.aborted) throw new Chan('JavaScript lỗi: ' + che(e.message).slice(0, 500));
      if (!t.dialog) throw e;
      const d = dialog();
      return d.type() + ': ' + d.message();
    } finally {
      p.off('filechooser', nhanTep);
      t.interrupt = null;
      interrupt.abort();
      for (const el of temporary) el.dispose?.().catch(() => {});
    }
  }

  // Trang vừa mở còn gắn thêm khung: đọc lại thay vì báo lỗi. Mỗi lần đọc lại đều xét phép từ đầu.
  async function runLai(name, a, signal) {
    const giu = current;
    for (let lan = 0; ; lan++) {
      try { return await run(name, a, signal); } catch (e) {
        if (lan === 4 || e?.message !== doi || !DOC_LAI_DUOC.has(name) || signal.aborted) throw e;
        await nghi(200 * (lan + 1), signal);
        can(current === giu, 'Tab đang xem đã đóng.');
      }
    }
  }

  async function goi(name, a = {}, signal = new AbortController().signal) {
    const content = [];
    try {
      const batch = name === 'browser_nhieu_buoc';
      if (batch) {
        can(!kiemLenh(name, a, { cheDo, mien: null }) && dungKieu(a, schemas.get(name)));
        can(a.buoc.length && a.buoc.length <= 20, 'Cần 1–20 bước.');
      }
      const steps = batch ? a.buoc : [{ name, arguments: a }];
      for (const [i, item] of steps.entries()) {
        signal.throwIfAborted();
        can(item.name !== 'browser_nhieu_buoc', 'Không lồng lô.');
        const result = await runLai(item.name, item.arguments ?? {}, signal);
        signal.throwIfAborted();
        if (batch) content.push(txt('Bước ' + (i + 1)));
        content.push(typeof result === 'string' ? txt(result) : result);
      }
      return { content };
    } catch (e) {
      // Lỗi Playwright có thể kèm URL, nội dung trang, đường dẫn hay văn bản đã nhập.
      const r = loi(e instanceof Chan ? e.message : e?.name === 'TimeoutError'
        ? 'Hết giờ chờ: phần tử bị che, chưa hiện hoặc trang tải chậm. Lấy snapshot mới hoặc chụp ảnh rồi thử lại.'
        : 'Thao tác thất bại hoặc bị hủy. Lấy snapshot mới rồi thử lại.');
      return { ...r, content: [...content, ...r.content] }; // giữ kết quả các bước đã xong
    }
  }
  // Hết phiên: đóng mọi tab agent đã mở (kể cả tab trống). Không động vào tab nào khác. Chờ tối đa han ms.
  async function donDep(han = 4000) {
    ketThuc = true;
    let timer;
    const dong = Promise.allSettled([...own].filter(p => !p.isClosed()).map(p => Promise.resolve().then(() => p.close())));
    await Promise.race([dong, new Promise(resolve => { timer = setTimeout(resolve, han); })]);
    clearTimeout(timer);
  }
  return { goi, donDep };
}
