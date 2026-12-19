import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setImmediate as tick } from 'node:timers/promises';
import test from 'node:test';
import { ganDong, taoServer, tep, tienIch } from '../src/that.mjs';
import { taoPhien, danhSach } from '../src/that-loi.mjs';
import { timChrome } from '../src/ho-so.mjs';
import { CHI_TRANG, MOI_TRANG, taoPhep } from '../src/phep.mjs';
import { moiTruongSach } from '../src/moi-truong.mjs';

const A = 'https://a.test/', B = 'https://b.test/';
const text = r => r.content.map(c => c.text ?? '[ảnh]').join('\n');
function ok(r) { assert.ok(!r.isError, text(r)); return text(r); }
function blocked(r) { assert.equal(r.isError, true, text(r)); assert.doesNotMatch(text(r), /PRIVATE|\[ảnh\]/); }
const pending = () => { let done; const promise = new Promise(resolve => { done = resolve; }); return { promise, done }; };
const phepThu = (mien, hoi) => taoPhep({ mien,
  hoi: hoi && (async m => ({ action: await hoi(/ trên (\S+), bằng/.exec(m)[1]), chon: CHI_TRANG })) });
const call = session => (name, args, signal) => session.goi('browser_' + name, args, signal);

function frame(url, parent = null) {
  const children = [];
  const f = {
    url: () => url, isDetached: () => false, parentFrame: () => parent, childFrames: () => children,
    move(value) { url = value; },
    evaluate: async () => 'Chữ A',
    evaluateHandle: async () => ({ asElement: () => f.focus ? { contentFrame: async () => f.focus } : null, jsonValue: async () => f.kin ?? null, dispose: async () => {} }),
    frameElement: async () => ({ boundingBox: async () => ({ x: 10, y: 10, width: 40, height: 40 }), dispose: async () => {} }),
  };
  parent?.childFrames().push(f);
  return f;
}
function page(url) {
  const root = frame(url), p = new EventEmitter();
  let closed = false;
  return Object.assign(p, {
    url: root.url, mainFrame: () => root, frames: () => [root, ...root.childFrames()], isClosed: () => closed,
    move(value, f = root) { f.move(value); p.emit('framenavigated', f); },
    goto: async u => p.move(u), close: async () => { closed = true; p.emit('close'); },
    bringToFront: async () => { p.selected = true; },
    waitForLoadState: async () => {},
    ariaSnapshotJSON: async o => { assert.equal(o.mode, 'ai'); return [{ role: 'button', name: 'OK', ref: 'e9' }]; },
    locator: () => ({ elementHandles: async () => root.childFrames().map(f => ({ contentFrame: async () => f, dispose: async () => {} })) }),
    screenshot: async options => { p.shot = options; return Buffer.from('nội dung ảnh'); },
    mouse: { click: async () => { p.clicked = true; }, move: async () => {}, down: async () => {}, up: async () => {} },
    keyboard: { press: async k => { p.key = k; } },
  });
}
function fake(url = A, { mien = ['a.test'], hoi, ...config } = {}) {
  const p = page(url), pages = [p];
  const context = Object.assign(new EventEmitter(), {
    pages: () => pages,
    newPage: async () => {
      const q = page('about:blank');
      pages.push(q); context.emit('page', q);
      return q;
    },
  });
  const goc = call(taoPhien(context, { phep: phepThu(mien, hoi), cheDo: 'day-du', ...config }));
  let chon = false; // đa số ca thử trên tab 0, nên chọn sẵn trước lệnh đầu tiên
  const go = async (name, ...x) => {
    if (!chon && name !== 'tabs') { chon = true; await goc('tabs', { action: 'select', index: 0 }); }
    return goc(name, ...x);
  };
  return { p, context, pages, go, goc };
}

// Bấm một nút làm trang mở hộp chọn tệp nằm trong khung f.
async function moHop(go, p, f, setFiles = async () => {}) {
  p.getByRef = () => ({ elementHandle: async () => ({ ownerFrame: async () => p.mainFrame(),
    click: async () => p.emit('filechooser', { element: () => ({ ownerFrame: async () => f }), setFiles }) }) });
  const target = /ref=(e\d+)/.exec(ok(await go('snapshot')))[1];
  return go('click', { target });
}

test('2 · tab có sẵn và tab đến sau không thuộc agent, nhận đúng popup và số cố định', async () => {
  const { go, p, pages, context } = fake(B + 'PRIVATE');
  const tab = (action, index) => go('tabs', { action, index });
  const s = ok(await go('tabs', { action: 'list' }));
  assert.match(s, /0: .*tab của người dùng/);
  assert.doesNotMatch(s, /b\.test|PRIVATE/);
  blocked(await tab('select', 0));
  assert.ok(!p.selected);
  blocked(await tab('close', 0));
  blocked(await go('close'));
  ok(await go('navigate', { url: A }));
  ok(await go('navigate', { url: A + '2' }));
  assert.equal(p.url(), B + 'PRIVATE');
  assert.equal(pages[1].url(), A + '2', 'dùng lại tab của agent');
  assert.equal(pages.length, 2);
  const popup = await context.newPage();
  pages[1].emit('popup', popup);
  const user = await context.newPage();
  user.move(A);
  p.emit('popup', user);
  ok(await tab('close', 1));
  ok(await tab('close', 2));
  assert.ok(popup.isClosed());
  ok(await tab('select', 3));
  blocked(await go('navigate_back'));
  blocked(await tab('close', 3));
  assert.ok(!user.isClosed() && !p.isClosed());
});

test('3 · quyền hỏi theo đúng hostname, không hỏi lại khi từ chối', async () => {
  const asked = [];
  const { go } = fake(A, { hoi: async h => { asked.push(h); return h === 'b.test' ? 'accept' : 'decline'; } });
  const open = url => go('navigate', { url });
  ok(await open('https://x.a.test'));
  ok(await open(B));
  ok(await open('http://b.test:8000/'));
  blocked(await open('https://x.b.test/'));
  blocked(await open('https://x.b.test/private'));
  blocked(await open('https:/a.test'));
  blocked(await open('file:///x'));
  assert.deepEqual(asked, ['b.test', 'x.b.test']);
  assert.throws(() => taoServer({ gui() {}, noi() {}, mien: ['*'] }));
});

test('4 · không ghép cây con, không bấm vào khung cấm, ảnh phải có lớp che', async () => {
  const { go, p } = fake();
  const child = frame(B, p.mainFrame());
  p.ariaSnapshotJSON = async () => [{ role: 'button', name: 'OK', ref: 'e9' },
    { role: 'iframe', ref: 'e10', children: [{ role: 'button', name: 'PRIVATE', ref: 'f1e2' }] },
    { role: 'iframe', children: ['PRIVATE'] }];
  p.getByRef = () => ({ elementHandle: async () => ({ contentFrame: async () => child, dispose: async () => {} }) });
  const tree = ok(await go('snapshot'));
  assert.match(tree, /button OK \[ref=.*chưa được phép/s);
  assert.doesNotMatch(tree, /PRIVATE/);
  blocked(await go('click', { target: 'f1e2' }));
  blocked(await go('mouse_click_xy', { x: 30, y: 25 }));
  blocked(await go('mouse_drag_xy', { startX: 0, startY: 0, endX: 30, endY: 30 }));
  p.mainFrame().focus = child;
  blocked(await go('press_key', { key: 'Enter' }));
  assert.equal(p.key, undefined);
  p.mainFrame().focus = null;
  ok(await go('press_key', { key: 'Enter' }));
  assert.equal(p.key, 'Enter', 'khung ngoài không chặn phím vào trang đã cho phép');
  ok(await go('evaluate', { function: '() => 1' }));
  assert.ok(!p.clicked);
  ok(await go('mouse_click_xy', { x: 80, y: 60 }));
  assert.ok(p.clicked);
  const clip = { x: 0, y: 1, width: 150, height: 100 };
  assert.equal((await go('take_screenshot', { clip })).content[0].mimeType, 'image/jpeg');
  assert.deepEqual(p.shot.clip, clip);
  assert.equal(p.shot.mask.length, 1);
  assert.equal(p.shot.scale, 'css');
  p.locator = () => ({ elementHandles: async () => [] });
  blocked(await go('take_screenshot'));
});

test('5 · đổi A → B → A khi chụp, đổi khung khi đọc và đổi đích khi hỏi', async () => {
  let saved = 0;
  const { go, p } = fake(A, { ghiAnh: () => saved++ });
  p.screenshot = async () => { p.move(B); p.move(A); return Buffer.from('PRIVATE'); };
  blocked(await go('take_screenshot', { filename: 'a.jpg' }));
  assert.equal(saved, 0);
  const child = frame(A, p.mainFrame());
  p.ariaSnapshotJSON = async () => { p.move(B, child); return ['PRIVATE']; };
  blocked(await go('snapshot'));
  p.mainFrame().evaluate = async () => { p.move(B); return 'PRIVATE'; };
  blocked(await go('doc_chu'));
  const b = fake(B, { hoi: async () => { b.p.move(A); return 'accept'; } });
  blocked(await b.go('tabs', { action: 'select', index: 0 }));
  assert.ok(!b.p.selected);
});

test('5 · ref hết hạn sau chuyển trang, lô dừng ngay khi bị chặn', async () => {
  const { go, p } = fake();
  const target = /ref=(e\d+)/.exec(ok(await go('find', { text: 'ok' })))[1];
  const el = { ownerFrame: async () => p.mainFrame(), click: async () => p.clicked = true };
  p.getByRef = code => { assert.equal(code, 'e9'); return { elementHandle: async () => el }; };
  ok(await go('click', { target }));
  assert.ok(p.clicked);
  p.clicked = false;
  p.move(A);
  blocked(await go('nhieu_buoc', { buoc: [
    { name: 'browser_click', arguments: { target } },
    { name: 'browser_mouse_click_xy', arguments: { x: 1, y: 1 } },
  ] }));
  assert.ok(!p.clicked);
});

test('6 · lọc khi nhận, che tên mã hóa và tham số lặp, không giữ header, body, sự kiện cũ quá 200', async () => {
  const { p, go } = fake();
  const root = p.mainFrame(), child = frame(B, root);
  function emit(f, value) {
    p.emit('request', {
      frame: () => f, method: () => 'GET', resourceType: () => 'fetch', isNavigationRequest: () => false,
      url: () => A + value + '?%63ode=PRIVATE&CODE=PRIVATE&api%5Fkey=PRIVATE&q=ok&access_token=PRIVATE',
      headers: () => 'PRIVATE', postData: () => 'PRIVATE',
    });
    p.emit('console', { frame: () => f, type: () => 'log', text: () => value + '?%73ig=PRIVATE&session=PRIVATE' });
  }
  emit(root, 'OLD');
  emit(child, 'PRIVATE');
  p.emit('console', { type: () => 'log', text: () => 'PRIVATE' });
  p.move(B); emit(root, 'PRIVATE'); p.move(A);
  emit(root, 'NEW');
  const logs = async () => ok(await go('network_requests', { all: true })) + '\n' + ok(await go('console_messages', { all: true }));
  const out = await logs();
  assert.match(out, /NEW.*q=ok/);
  assert.match(out, /OLD/);
  assert.doesNotMatch(out, /PRIVATE/);
  for (let i = 0; i < 102; i++) emit(root, String(i));
  const recent = await logs();
  assert.equal(recent.split('\n').length, 200);
  assert.doesNotMatch(recent, /OLD|NEW|PRIVATE/);
});

test('7 · xác minh hộp thoại và khung chọn file, không tự đồng ý', async () => {
  const { p, go } = fake();
  let accepted = 0, uploaded = 0;
  const d = { message: () => 'Ý kiến?', type: () => 'confirm', accept: async () => accepted++ };
  p.emit('dialog', d);
  assert.match(ok(await go('snapshot')), /Ý kiến/);
  assert.equal(accepted, 0);
  ok(await go('handle_dialog', { accept: true }));
  const child = frame(B, p.mainFrame());
  p.emit('dialog', { ...d, message: () => 'PRIVATE' });
  blocked(await go('snapshot'));
  blocked(await go('handle_dialog', { accept: true }));
  assert.equal(accepted, 1);
  p.move(A);
  const choose = f => moHop(go, p, f, async () => uploaded++);
  blocked(await choose(child));
  blocked(await go('file_upload'));
  assert.equal(uploaded, 0);
  ok(await choose(p.mainFrame()));
  ok(await go('file_upload'));
  assert.equal(uploaded, 1);
  blocked(await fake(A, { cheDo: 'doc' }).go('handle_dialog', { accept: true }));
});

const CHON = { name: 'browser_tabs', arguments: { action: 'select', index: 0 } };
function rpc(elicitation = {}, { url = B, ...config } = {}) {
  const { p, context, pages } = fake(url);
  const output = [];
  let connections = 0, closed = 0;
  const server = taoServer({
    gui: m => output.push(m), mien: ['a.test'], cheDo: 'day-du',
    noi: async () => { connections++; return { contexts: () => [context], close: async () => closed++ }; },
    ...config,
  });
  const send = m => server.nhan(JSON.stringify({ jsonrpc: '2.0', ...m }));
  send({ id: 0, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: { elicitation } } });
  const request = (id, name, args) => {
    if (name === 'doc_chu') [name, args] = ['nhieu_buoc', { buoc: [CHON, { name: 'browser_doc_chu' }] }];
    send({ id, method: 'tools/call', params: { name: 'browser_' + name, arguments: args } });
  };
  const cancel = requestId => send({ method: 'notifications/cancelled', params: { requestId } });
  const result = id => output.find(m => m.id === id)?.result;
  const asks = () => output.filter(m => m.method === 'elicitation/create');
  return { send, request, cancel, result, asks, p, pages, context, server, counts: () => [connections, closed] };
}

test('1, 10 · chỉ kết nối khi gọi, thông báo lỗi gốc, ngắt đúng một lần', async () => {
  const r = rpc();
  r.send({ id: 1, method: 'ping' }); r.send({ id: 2, method: 'tools/list' });
  assert.deepEqual(r.result(1), {});
  assert.equal(r.result(2).tools.length, 27);
  assert.deepEqual(r.counts(), [0, 0]);
  r.request(3, 'tabs', { action: 'list' }); await tick();
  ok(r.result(3));
  await r.server.dong(); await r.server.dong();
  assert.deepEqual(r.counts(), [1, 1]);
  assert.ok(!r.p.isClosed());
  const bad = rpc({}, { noi: async () => { throw Error('Lỗi gốc'); } });
  bad.request(1, 'snapshot'); await tick();
  assert.match(text(bad.result(1)), /^Lỗi gốc\n.*bấm Allow trong trang Playwright Extension/);
  const [url, options] = tienIch({ connectOverCDP: (...args) => args }, 'Profile 2', 'client', 'test', 'ra');
  assert.equal(url, 'extension://chrome/Profile%202');
  assert.equal(options.timeout, 90000);
  assert.ok(options.noDefaults);
  assert.equal(options.headers['x-playwright-extension-token'], 'test');
  // Có mã: không có trang Allow nên đặt được tên nhóm.
  assert.equal(options.headers['x-playwright-extension-tab-group-title'], 'Claude API');
  assert.ok(!Object.keys(options.headers).some(k => /resume/.test(k)));
  // Không mã: có trang Allow, tên nhóm sẽ đè lên nhóm người dùng tích. Đã xảy ra thật.
  const [, khongMa] = tienIch({ connectOverCDP: (...args) => args }, 'Profile 2', 'client', undefined, 'ra');
  assert.ok(!Object.keys(khongMa.headers).some(k => /tab-group-title|token|resume/.test(k)));
  assert.equal(options.headers['x-playwright-extension-tab-group-color'], 'orange');
  assert.equal(options.headers['x-playwright-extension-client-name'], 'Claude API (client)');
  assert.ok(!options.headers['x-playwright-extension-close-tabs-on-disconnect']);
});

test('3, 8 · form, chỉ URL, hết hạn và câu trả lời muộn', async () => {
  for (const e of [{}, { form: {} }, { url: {} }, null]) {
    const r = rpc(e, { hanHoi: 25 });
    r.request(1, 'doc_chu'); await tick();
    if (!e || e.url) {
      assert.equal(r.asks().length, 0);
      blocked(r.result(1));
    } else {
      const ask = r.asks()[0];
      assert.equal(ask.params.mode, 'form');
      await new Promise(resolve => setTimeout(resolve, 50));
      blocked(r.result(1));
      r.send({ id: ask.id, result: { action: 'accept' } });
      r.request(2, 'doc_chu'); await tick();
      assert.equal(r.asks().length, 2);
    }
    await r.server.dong();
  }
});

test('8 · hủy cả lệnh đang hỏi và lệnh xếp hàng, không nhận đồng ý muộn', async () => {
  const r = rpc();
  r.request(1, 'doc_chu');
  r.request(2, 'navigate', { url: A });
  await tick();
  r.cancel(1); r.cancel(2);
  r.send({ id: r.asks()[0].id, result: { action: 'accept' } });
  r.request(3, 'tabs', { action: 'list' });
  await tick();
  assert.equal(r.pages.length, 1);
  assert.equal(r.result(1), undefined);
  assert.equal(r.result(2), undefined);
  assert.doesNotMatch(ok(r.result(3)), /b\.test/);
  r.request(4, 'doc_chu'); await tick();
  assert.equal(r.asks().length, 2);
  r.send({ id: r.asks()[1].id, result: { action: 'accept' } });
  await tick();
  assert.match(ok(r.result(4)), /Chữ A/);
});

test('8 · hủy giữa một lô khi Playwright không trả lời', async () => {
  const r = rpc({}, { mien: ['b.test'] });
  const wait = pending();
  r.p.mainFrame().evaluate = () => wait.promise;
  r.request(1, 'nhieu_buoc', { buoc: [CHON, { name: 'browser_doc_chu' }, { name: 'browser_navigate', arguments: { url: B } }] });
  await tick();
  r.cancel(1);
  r.request(2, 'tabs', { action: 'list' });
  await tick();
  ok(r.result(2));
  wait.done('PRIVATE'); await tick();
  assert.equal(r.result(1), undefined);
  assert.equal(r.pages.length, 1);
});

test('9 · tên tệp, tạo độc quyền, kiểm đường dẫn thật và đọc bằng mô tả tệp đã mở', async () => {
  const root = resolve('ra'), saved = new Map();
  const files = tep(root, {
    mkdirSync: () => {}, realpathSync: f => f.endsWith('link') ? root + '-khac' : f,
    writeFileSync(path, data, opts) {
      assert.equal(opts.flag, 'wx'); assert.equal(opts.mode, 0o600);
      if (saved.has(path)) throw Error('EEXIST');
      saved.set(path, data);
    },
    openSync: path => { assert.equal(path, join(root, 'a.jpg')); return 1; },
    fstatSync: () => ({ isFile: () => true }), readFileSync: fd => Buffer.from([fd]), closeSync() {},
  });
  const { go, p } = fake(A, files);
  ok(await go('take_screenshot'));
  for (const filename of ['../a.jpg', 'a/b', 'a\\b', 'NUL.jpg', 'a.', ['a.jpg']]) blocked(await go('take_screenshot', { filename }));
  blocked(await go('snapshot', { filename: 'x' }));
  assert.equal(saved.size, 0);
  ok(await go('take_screenshot', { filename: 'a.jpg' }));
  blocked(await go('take_screenshot', { filename: 'a.jpg' }));
  assert.equal(saved.size, 1);
  assert.ok(!p.shot.path);
  let sent;
  ok(await moHop(go, p, p.mainFrame(), async files => { sent = files; }));
  for (const path of ['link', '../x']) blocked(await go('file_upload', { paths: [path] }));
  assert.equal(sent, undefined);
  ok(await go('file_upload', { paths: ['a.jpg'] }));
  assert.equal(sent[0].buffer[0], 1);
  for (const t of danhSach('thao-tac')) assert.ok(!/evaluate|file_upload/.test(t.name));
});

test('Lô hợp lệ chạy theo thứ tự, từng bước vẫn phải qua luật chế độ', async () => {
  const { go, p } = fake(A, { cheDo: 'doc' });
  const buoc = [{ name: 'browser_tabs', arguments: { action: 'list' } }, { name: 'browser_doc_chu' }];
  assert.match(ok(await go('nhieu_buoc', { buoc })), /Bước 1.*tab của người dùng.*Bước 2.*Chữ A/s);
  blocked(await go('nhieu_buoc', { buoc: [...buoc, { name: 'browser_mouse_click_xy', arguments: { x: 0, y: 0 } }] }));
  assert.ok(!p.clicked);
  blocked(await go('nhieu_buoc', { buoc: [{ name: 'browser_nhieu_buoc', arguments: { buoc } }] }));
});

test('8 · hủy khi đang nối, không dùng lại kết nối muộn', async () => {
  const late = pending();
  let closed = false, count = 0;
  const r = rpc({}, { noi: () => ++count === 1 ? late.promise : Promise.reject(Error('đã gọi lần 2')) });
  r.request(1, 'snapshot'); await tick();
  r.cancel(1); r.request(2, 'snapshot'); await tick();
  assert.match(text(r.result(2)), /lần 2/);
  late.done({ close: async () => closed = true }); await tick();
  assert.ok(closed);
  assert.equal(r.result(1), undefined);
});

test('Chrome thử qua CDP · khung, ref, ảnh, nhật ký, hộp thoại, upload và ngắt kết nối',
  { timeout: 60000 }, async t => {
    const { chromium } = await import('playwright-core');
    const tmp = mkdtempSync(join(tmpdir(), 'that-cdp-'));
    const web = createServer((q, r) => {
      r.setHeader('content-type', 'text/html; charset=utf-8');
      if (q.url === '/private') return r.end('<body style="background:red"><button>PRIVATE</button><script>console.log("PRIVATE")</script>');
      if (q.url === '/redirect') {
        r.writeHead(302, { location: privateUrl });
        return r.end();
      }
      r.end('<h1>Trang A</h1><button onclick="document.querySelector(\'h1\').textContent=\'Da bam\'">Bam</button>' +
        '<input type="file">' + (q.url === '/mixed' ? '<iframe style="position:fixed;left:100px;top:150px" src="' + privateUrl + '"></iframe>' : ''));
    });
    web.listen(0, '127.0.0.1');
    await once(web, 'listening');
    const mainUrl = 'http://localhost:' + web.address().port;
    const privateUrl = 'http://127.0.0.1:' + web.address().port + '/private';
    const chrome = spawn(timChrome(), ['--headless=new', '--remote-debugging-port=0', '--no-first-run',
      '--no-proxy-server', '--disable-background-networking', '--disable-sync', '--disable-component-update',
      '--user-data-dir=' + join(tmp, 'profile'), 'about:blank'], { env: moiTruongSach(), stdio: ['ignore', 'ignore', 'pipe'] });
    let browser;
    t.after(async () => {
      web.close();
      await browser?.close().catch(() => {});
      if (chrome.exitCode === null && chrome.signalCode === null && chrome.pid) {
        const exit = once(chrome, 'exit');
        chrome.kill(); await exit;
      }
      // Tiến trình con của Chrome còn ghi thêm một lúc sau khi cha thoát.
      for (let i = 0; i < 30; i++) {
        try { rmSync(tmp, { recursive: true, force: true }); break; } catch { await new Promise(resolve => setTimeout(resolve, 200)); }
      }
    });
    const endpoint = await new Promise((resolve, reject) => {
      chrome.once('error', reject);
      chrome.once('exit', () => reject(Error('Chrome dừng trước khi mở CDP')));
      createInterface({ input: chrome.stderr }).on('line', line => {
        const m = /DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/\S+)/.exec(line);
        if (m) resolve(m[1]);
      });
    });
    const connect = () => chromium.connectOverCDP(endpoint, { timeout: 10000, noDefaults: true });
    browser = await connect();
    const context = browser.contexts()[0], user = context.pages()[0];
    await user.goto(privateUrl);
    const ra = join(tmp, 'ra');
    const go = call(taoPhien(context, { cheDo: 'day-du', phep: phepThu(['localhost']), ...tep(ra) }));
    assert.doesNotMatch(ok(await go('tabs', { action: 'list' })), /127|private/);
    blocked(await go('tabs', { action: 'close', index: 0 }));
    ok(await go('navigate', { url: mainUrl + '/mixed' }));
    const p = context.pages().at(-1);
    await p.waitForLoadState();
    assert.equal(user.url(), privateUrl);
    const click = async () => {
      const tree = ok(await go('snapshot'));
      assert.doesNotMatch(tree, /PRIVATE/);
      const target = /button.*Bam.*\[ref=(e\d+)\]/.exec(tree)?.[1];
      assert.ok(target, tree);
      ok(await go('click', { target }));
      assert.match(ok(await go('doc_chu')), /Da bam/);
    };
    await click();
    blocked(await go('mouse_click_xy', { x: 140, y: 200 }));
    const shot = await go('take_screenshot', { clip: { x: 100, y: 150, width: 200, height: 100 } });
    ok(shot);
    const pixel = await p.evaluate(async data => {
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + data;
      await img.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.drawImage(img, 0, 0);
      return [img.width, img.height, ...ctx.getImageData(70, 60, 1, 1).data];
    }, shot.content[0].data);
    assert.deepEqual(pixel.slice(0, 2), [200, 100]);
    assert.ok(pixel[3] > 100 || pixel[4] > 100, 'Không để lộ nền đỏ');
    await p.frames()[1].evaluate(() => { console.log('PRIVATE'); return fetch('/PRIVATE').then(() => {}); });
    ok(await go('press_key', { key: 'Shift' }));
    await p.evaluate(async url => {
      const bao = document.body.appendChild(document.createElement('div'));
      const khung = bao.attachShadow({ mode: 'closed' }).appendChild(document.createElement('iframe'));
      await new Promise(resolve => { khung.onload = resolve; khung.src = url; });
      khung.focus();
    }, privateUrl);
    assert.match(text(await go('press_key', { key: 'Shift' })), /Không xác minh được phím/);
    await p.goto(mainUrl);
    await click();
    await p.evaluate(() => { console.log('LOG_A'); return fetch('/api?%63ode=PRIVATE').then(() => {}); });
    assert.match(ok(await go('console_messages', { all: true })), /LOG_A/);
    assert.doesNotMatch(ok(await go('console_messages', { all: true })), /PRIVATE/);
    const requests = ok(await go('network_requests', { all: true, static: true }));
    assert.match(requests, /api/);
    assert.doesNotMatch(requests, /PRIVATE/);
    const dialog = p.waitForEvent('dialog');
    const answer = p.evaluate(() => confirm('Xác nhận?'));
    await dialog;
    assert.match(ok(await go('snapshot')), /Xác nhận/);
    ok(await go('handle_dialog', { accept: false }));
    assert.equal(await answer, false);
    ok(await go('take_screenshot', { filename: 'test.jpg' }));
    blocked(await go('take_screenshot', { filename: 'test.jpg' }));
    const nut = /button.*Choose File.*?\[ref=(e\d+)\]/i.exec(ok(await go('snapshot')))?.[1];
    assert.ok(nut);
    assert.match(ok(await go('click', { target: nut })), /Đang chờ chọn tệp/);
    if (process.platform !== 'win32') {
      symlinkSync(join(tmp, 'profile'), join(ra, 'outside'));
      blocked(await go('file_upload', { paths: ['outside/DevToolsActivePort'] }));
    }
    ok(await go('file_upload', { paths: ['test.jpg'] }));
    assert.equal(await p.locator('input').evaluate(el => el.files[0].name), 'test.jpg');
    blocked(await go('navigate', { url: mainUrl + '/redirect' }));
    blocked(await go('doc_chu'));
    await browser.close();
    browser = await connect();
    assert.ok(browser.contexts()[0].pages().some(tab => tab.url() === privateUrl));
  });

test('4, 5, 8, 9 · ảnh đến muộn sau khi hủy hoặc đổi khung không được ghi', async () => {
  for (const abort of [true, false]) {
    const saved = [];
    const { go, p } = fake(A, { ghiAnh: (_, data) => saved.push(String(data)) });
    const child = frame(A, p.mainFrame()), wait = pending();
    let lan = 0;
    p.screenshot = async o => lan++ ? (assert.equal(o.mask.length, 1), Buffer.from('ĐÃ CHE')) : wait.promise;
    const controller = new AbortController();
    const result = go('take_screenshot', { filename: 'a.jpg' }, controller.signal);
    await tick();
    if (abort) controller.abort();
    else child.move(B);
    wait.done(Buffer.from('PRIVATE'));
    if (abort) blocked(await result); else ok(await result);
    assert.deepEqual(saved, abort ? [] : ['ĐÃ CHE']);
  }
});

test('3, 5 · chuyển hướng đến trang bị từ chối và lỗi trình duyệt đều không lộ địa chỉ', async () => {
  const { go, context, pages } = fake(A, { hoi: async () => 'decline' });
  context.on('page', p => { p.goto = async () => p.move(B + 'PRIVATE'); });
  blocked(await go('navigate', { url: A }));
  blocked(await go('snapshot'));
  assert.doesNotMatch(ok(await go('tabs', { action: 'list' })), /PRIVATE|b\.test/);
  pages.at(-1).goto = async () => { throw Error('PRIVATE'); };
  blocked(await go('navigate', { url: A }));
});

test('4 · chủ sở hữu ref và khung cha phải được phép', async () => {
  const { go, p } = fake();
  const target = /ref=(e\d+)/.exec(ok(await go('snapshot')))[1];
  const outer = frame(B, p.mainFrame()), inner = frame(A, outer);
  p.frames = () => [p.mainFrame(), outer, inner];
  p.getByRef = () => ({ elementHandle: async () => ({
    ownerFrame: async () => inner, click: async () => p.clicked = true,
  }) });
  blocked(await go('click', { target }));
  assert.ok(!p.clicked);
});

test('khung trống do trang cha tạo không làm trang bị coi là có khung lạ', async () => {
  const { go, p } = fake();
  frame('about:blank', p.mainFrame());
  ok(await go('take_screenshot'));
  assert.equal(p.shot.mask.length, 0);
  frame('about:blank', frame(B, p.mainFrame()));
  ok(await go('mouse_click_xy', { x: 80, y: 60 }));
  blocked(await go('mouse_click_xy', { x: 30, y: 25 }));
});

test('bấm liên kết làm trang chuyển: trang được phép thì báo xong, trang lạ thì chặn', async () => {
  const { go, p } = fake();
  for (const [url, xem] of [[A + 'moi', r => assert.match(ok(r), /Trang đã chuyển/)], [B + 'PRIVATE', blocked]]) {
    const target = /ref=(e\d+)/.exec(ok(await go('snapshot')))[1];
    p.getByRef = () => ({ elementHandle: async () => ({ ownerFrame: async () => p.mainFrame(), click: async () => p.move(url) }) });
    xem(await go('click', { target }));
  }
});

test('lô lỗi giữa chừng vẫn trả kết quả các bước đã xong', async () => {
  const { go } = fake();
  const r = await go('nhieu_buoc', { buoc: [{ name: 'browser_doc_chu' }, { name: 'browser_click', arguments: { target: 'e1' } }] });
  assert.ok(r.isError);
  assert.match(text(r), /Chữ A.*Ref không hợp lệ/s);
});

test('hộp hỏi có 3 phạm vi, trang nhạy cảm chỉ có 1; nối lại sau khi mất kết nối vẫn giữ phép', async () => {
  const links = [];
  const f = fake(B);
  const r = rpc({}, { mien: [], noi: async () => {
    const b = Object.assign(new EventEmitter(), { contexts: () => [f.context], close: async () => {} });
    links.push(b);
    return b;
  } });
  r.request(1, 'doc_chu'); await tick();
  const p = r.asks()[0].params;
  assert.equal(p.requestedSchema.properties.pham_vi.enum.length, 3);
  assert.deepEqual(p.requestedSchema.required, ['pham_vi']);
  r.send({ id: r.asks()[0].id, result: { action: 'accept', content: { pham_vi: MOI_TRANG } } }); await tick();
  ok(r.result(1));
  links[0].emit('disconnected');
  r.request(2, 'navigate', { url: A }); await tick(); await tick();
  ok(r.result(2));
  assert.equal(links.length, 2);
  assert.equal(r.asks().length, 1, 'đã cho mọi trang thì không hỏi lại');
  r.request(3, 'navigate', { url: 'https://mail.google.com/' }); await tick();
  assert.deepEqual(r.asks()[1].params.requestedSchema, { type: 'object', properties: {} });
  r.send({ id: r.asks()[1].id, result: { action: 'decline' } }); await tick();
  blocked(r.result(3));
  await r.server.dong();
});

test('khung phụ tự tải không làm hỏng lệnh; ref giữ nguyên tới khi trang chuyển; cây dài thì chia phần', async () => {
  const { go, p } = fake();
  let lan = 0;
  p.ariaSnapshotJSON = async () => {
    if (++lan < 3) { const f = frame(A + lan, p.mainFrame()); p.emit('frameattached', f); }
    return [{ role: 'generic', ref: 'e1', children: [{ role: 'button', name: 'OK', ref: 'e9' }, 'x'.repeat(21000)] }];
  };
  const cay = ok(await go('snapshot'));
  assert.equal(lan, 3, 'tự đọc lại');
  assert.match(cay, /^- button OK \[ref=e1\]\n[^]*tu=20000/, 'bỏ lớp generic rỗng');
  assert.doesNotMatch(ok(await go('snapshot', { tu: 20000 })), /button|còn tiếp/);
  p.getByRef = () => ({ elementHandle: async () => ({ ownerFrame: async () => p.mainFrame(), click: async () => {
    p.emit('frameattached', frame(B, p.mainFrame()));
    p.clicked = true;
  } }) });
  assert.equal(ok(await go('click', { target: 'e1' })), 'Đã thực hiện.');
  assert.ok(p.clicked);
});

test('hộp chọn tệp: chỉ nghe trong lúc thao tác, không kẹt khi thiếu quyền hay khung lạ, lỗi nói rõ thư mục', async () => {
  const f = fake(A, { cheDo: 'thao-tac' });
  ok(await f.go('snapshot'));
  assert.match(ok(await moHop(f.go, f.p, f.p.mainFrame())), /--day-du/);
  assert.equal(f.p.listenerCount('filechooser'), 0, 'không chiếm hộp chọn tệp của người dùng');
  assert.match(ok(await f.go('snapshot')), /button OK/);
  const g = fake(A, { thuMucRa: '/cho-nay', docTep() { throw Error('ENOENT PRIVATE'); } });
  blocked(await moHop(g.go, g.p, frame(B, g.p.mainFrame())));
  assert.match(ok(await g.go('snapshot')), /button OK/);
  ok(await moHop(g.go, g.p, g.p.mainFrame()));
  const r = await g.go('file_upload', { paths: ['a.txt'] });
  blocked(r);
  assert.match(text(r), /\/cho-nay/);
});

test('không bao giờ tự chuyển sang tab người dùng: lúc bắt đầu, khi tab đóng giữa chừng', async () => {
  const { goc, p, pages } = fake(A + 'nhap-rieng');
  assert.match(text(await goc('doc_chu')), /Chưa chọn tab/);
  ok(await goc('navigate', { url: A }));
  const q = pages[1];
  q.screenshot = async () => { await q.close(); return Buffer.from('PRIVATE'); };
  blocked(await goc('take_screenshot'));
  assert.equal(p.shot, undefined, 'không chụp tab người dùng');
  blocked(await goc('press_key', { key: 'Enter' }));
  assert.equal(p.key, undefined);
});

test('trang chuyển trước khi thao tác tới nơi thì lô dừng, không gõ vào trang mới', async () => {
  const { go, p } = fake();
  for (const kieu of ['lúc tìm đích', 'lúc bấm']) {
    const target = /ref=(e\d+)/.exec(ok(await go('snapshot')))[1];
    p.getByRef = () => ({ elementHandle: async () => {
      if (kieu === 'lúc tìm đích') p.move(A + '2');
      return { ownerFrame: async () => p.mainFrame(), click: async () => { p.move(A + '3'); throw Error('detached'); } };
    } });
    blocked(await go('nhieu_buoc', { buoc: [{ name: 'browser_click', arguments: { target } }, { name: 'browser_press_key', arguments: { key: 'Enter' } }] }));
    assert.equal(p.key, undefined, kieu);
  }
});

test('khung con nạp lại thì ref cũ trong khung hết hiệu lực, ref trang chính vẫn dùng được', async () => {
  const { go, p } = fake();
  const child = frame(A, p.mainFrame());
  p.ariaSnapshotJSON = async () => [{ role: 'button', name: 'Chinh', ref: 'e1' }, { role: 'iframe', ref: 'e2', children: [{ role: 'button', name: 'Xem', ref: 'f1e2' }] }];
  const lay = async ten => new RegExp(ten + ' \\[ref=(e\\d+)\\]').exec(ok(await go('snapshot')))[1];
  const chinh = await lay('Chinh'), xem = await lay('Xem');
  p.move(A + 'moi', child);
  assert.equal(await lay('Chinh'), chinh);
  assert.notEqual(await lay('Xem'), xem);
  assert.match(text(await go('click', { target: xem })), /Ref không hợp lệ/);
});

test('có khung lạ: không gõ khi tiêu điểm nằm ở phần tử không rõ, không cuộn vào khung đó', async () => {
  const { go, p } = fake();
  frame(B, p.mainFrame()); // vùng 10..50
  p.mainFrame().kin = 'kin';
  blocked(await go('press_key', { key: 'Enter' }));
  assert.equal(p.key, undefined);
  const di = [];
  p.mouse.move = async (x, y) => { di.push([x, y]); };
  p.mouse.wheel = async () => { p.cuon = true; };
  p.mainFrame().evaluate = async () => [60, 60];
  ok(await go('mouse_wheel', { deltaY: 100 }));
  assert.deepEqual(di, [[8, 30]], 'tránh giữa khung nhìn vì có khung lạ ở đó');
  p.cuon = false;
  p.mainFrame().evaluate = async () => [40, 40];
  p.mainFrame().childFrames()[0].frameElement = async () => ({ boundingBox: async () => ({ x: 0, y: 0, width: 40, height: 40 }), dispose: async () => {} });
  blocked(await go('mouse_wheel', { deltaY: 100 }));
  assert.ok(!p.cuon);
});

test('không nói tên trang của tab người dùng khi bị chặn', async () => {
  const { goc } = fake('https://rieng-tu.test/', { hoi: async () => 'decline' });
  const r = await goc('tabs', { action: 'select', index: 0 });
  blocked(r);
  assert.doesNotMatch(text(r), /rieng-tu/);
  assert.match(text(await goc('navigate', { url: B })), /b\.test/, 'địa chỉ agent tự đưa thì nhắc lại được');
});

test('hỏi phép trong khung chat trước, được rồi mới mở Chrome; từ chối thì không nối', async () => {
  for (const [action, noi] of [['accept', 1], ['decline', 0], ['cancel', 0]]) {
    const r = rpc({}, { mien: [] });
    r.request(1, 'nhieu_buoc', { buoc: [
      { name: 'browser_tabs', arguments: { action: 'new', url: B } }, { name: 'browser_doc_chu' }] });
    await tick();
    assert.match(r.asks()[0].params.message, /b\.test/);
    assert.equal(r.counts()[0], 0, 'chưa được trả lời thì chưa mở Chrome');
    r.send({ id: r.asks()[0].id, result: { action, content: { pham_vi: CHI_TRANG } } });
    await tick(); await tick();
    assert.equal(r.counts()[0], noi);
    assert.equal(r.asks().length, 1, 'không hỏi lại sau khi nối');
    if (noi) ok(r.result(1)); else blocked(r.result(1));
    if (action === 'cancel') assert.match(text(r.result(1)), /khung chat/);
    await r.server.dong();
  }
  const sai = rpc({}, { mien: [] });
  sai.request(1, 'navigate', { url: 'file:///etc/passwd' }); await tick(); await tick();
  assert.equal(sai.asks().length, 0);
  blocked(sai.result(1));
  await sai.server.dong();
});

// Tiện ích tự mở một tab about:blank cho phiên (tab của chính trang kết nối), nên tab đó là của agent.
test('tab about:blank có sẵn lúc kết nối do agent tạo: lần mở trang đầu dùng lại, không để tab trống', async () => {
  const r = rpc({}, { url: 'about:blank' });
  const trong = r.p;
  r.request(1, 'navigate', { url: A }); await tick();
  assert.match(text(r.result(1)), /tab của agent/);
  assert.equal(r.pages.length, 1, 'không mở thêm tab');
  assert.equal(trong.url(), A);
  r.request(2, 'navigate', { url: A + '2' }); await tick();
  ok(r.result(2));
  assert.equal(r.pages.length, 1);
  // Mở tab thứ hai thì phải là tab mới.
  r.request(3, 'tabs', { action: 'new', url: A + '3' }); await tick();
  ok(r.result(3));
  assert.equal(r.pages.length, 2);
  assert.equal(trong.url(), A + '2');
  await r.server.dong();
});

test('tab trống có sẵn: tabs new và tabs new về about:blank cũng dùng lại một lần', async () => {
  for (const url of [A, 'about:blank']) {
    const r = rpc({}, { url: 'about:blank' });
    r.request(1, 'tabs', { action: 'new', url }); await tick();
    ok(r.result(1));
    assert.equal(r.pages.length, 1, url);
    assert.match(text(r.result(1)), /0: (\(current\) )?tab của agent/);
    r.request(2, 'tabs', { action: 'new' }); await tick();
    assert.equal(r.pages.length, 2, 'lần mở sau là tab mới');
    await r.server.dong();
  }
});

test('không nhận tab có sẵn làm của agent khi không chắc: có nhiều tab, hoặc tab không trống', async () => {
  // Hai tab ngay lúc nối (người dùng tự chọn tab ở trang Allow): không chắc tab trống là của agent.
  const r = rpc({}, { url: 'about:blank' });
  const khac = await r.context.newPage();
  r.request(1, 'navigate', { url: A }); await tick();
  ok(r.result(1));
  assert.equal(r.pages.length, 3, 'agent mở tab mới');
  assert.equal(r.p.url(), 'about:blank');
  await r.server.dong();
  assert.ok(!r.p.isClosed() && !khac.isClosed(), 'cả hai tab có sẵn giữ nguyên');
  assert.ok(r.pages[2].isClosed());
  // Một tab có nội dung của người dùng.
  const nhieu = rpc({}, { url: B });
  nhieu.request(1, 'navigate', { url: A }); await tick();
  assert.equal(nhieu.pages.length, 2, 'agent mở tab mới');
  assert.equal(nhieu.p.url(), B);
  await nhieu.server.dong();
  assert.ok(!nhieu.p.isClosed());
  assert.ok(nhieu.pages[1].isClosed());
});

test('hết phiên (dong): đóng mọi tab agent mở kể cả tab trống, không đóng tab người dùng, rồi mới ngắt', async () => {
  const thuTu = [];
  const r = rpc({}, { url: 'about:blank' });
  r.request(1, 'tabs', { action: 'list' }); await tick();
  ok(r.result(1));
  const [trong] = r.pages;
  const nguoiDung = await r.context.newPage(); // tab người dùng mở sau khi kết nối
  nguoiDung.move(A);
  r.request(2, 'navigate', { url: A }); await tick();
  r.request(3, 'tabs', { action: 'new', url: A + '3' }); await tick();
  ok(r.result(3));
  const popup = await r.context.newPage();
  const tabMoi = r.pages[2];
  tabMoi.emit('popup', popup); // popup của tab agent
  for (const p of r.pages) { const dong = p.close; p.close = async () => { thuTu.push('tab'); return dong(); }; }
  const that = r.server;
  await that.dong();
  assert.ok(trong.isClosed() && tabMoi.isClosed() && popup.isClosed(), 'tab agent phải đóng hết');
  assert.ok(!nguoiDung.isClosed(), 'tab người dùng giữ nguyên');
  assert.equal(r.counts()[1], 1);
  assert.equal(thuTu.length, 3);
  await that.dong();
  assert.equal(r.counts()[1], 1, 'gọi lần hai không làm gì thêm');
});

test('hết phiên khi agent chưa làm gì: tab trống tiện ích mở cũng đóng; tab trống bị người dùng dùng thì để nguyên', async () => {
  const r = rpc({}, { url: 'about:blank' });
  r.request(1, 'tabs', { action: 'list' }); await tick();
  await r.server.dong();
  assert.ok(r.p.isClosed());
  const nguoi = rpc({}, { url: 'about:blank' });
  nguoi.request(1, 'tabs', { action: 'list' }); await tick();
  nguoi.p.move('https://rieng-tu.test/'); // người dùng tự đưa tab này đến trang của họ
  await nguoi.server.dong();
  assert.ok(!nguoi.p.isClosed(), 'không đóng tab người dùng đã dùng');
});

test('hết phiên: Chrome không trả lời lệnh đóng tab thì vẫn ngắt kết nối đúng hạn', async () => {
  const r = rpc({}, { url: 'about:blank', hanDong: 30 });
  r.request(1, 'navigate', { url: A }); await tick();
  r.p.close = () => new Promise(() => {});
  const t0 = Date.now();
  await r.server.dong();
  assert.ok(Date.now() - t0 < 2000);
  assert.equal(r.counts()[1], 1);
});

test('hết phiên: chỉ đóng tab agent khi đã nối; chưa nối thì không đụng Chrome', async () => {
  const r = rpc({}, { url: 'about:blank' });
  await r.server.dong();
  assert.deepEqual(r.counts(), [0, 0]);
  assert.ok(!r.p.isClosed());
});

test('main nối mọi đường kết thúc phiên (stdin đóng, ngắt, SIGTERM/SIGINT/SIGHUP, thoát) vào dong, đúng một lần', async () => {
  for (const [nguon, phat] of [
    ['stdin đóng', ({ input }) => input.emit('close')],
    ['stdout lỗi', ({ proc }) => proc.stdout.emit('error', Error('EPIPE'))],
    ['SIGTERM', ({ proc }) => proc.emit('SIGTERM')],
    ['SIGINT', ({ proc }) => proc.emit('SIGINT')],
    ['SIGHUP', ({ proc }) => proc.emit('SIGHUP')],
    ['beforeExit', ({ proc }) => proc.emit('beforeExit', 0)],
    ['uncaughtException', ({ proc }) => proc.emit('uncaughtException', Error('x'))],
  ]) {
    let dong = 0, thoat = 0;
    const proc = Object.assign(new EventEmitter(), { stdin: { pause() {} }, stdout: new EventEmitter(), exit: () => { thoat++; } });
    const input = Object.assign(new EventEmitter(), { close() { this.emit('close'); } });
    ganDong({ dong: async () => { dong++; await tick(); } }, { input, proc, hanThoat: 20 });
    phat({ input, proc });
    phat({ input, proc });
    await tick(); await tick();
    assert.equal(dong, 1, nguon);
    await new Promise(resolve => setTimeout(resolve, 60));
    assert.equal(thoat, 1, nguon + ': có đồng hồ buộc thoát nếu Chrome treo');
  }
});

test('Chrome thử qua CDP · tab trống lúc nối được dùng lại cho trang đầu, hết phiên thì đóng tab agent và chỉ tab đó',
  { timeout: 60000 }, async t => {
    const { chromium } = await import('playwright-core');
    const tmp = mkdtempSync(join(tmpdir(), 'that-cdp-trong-'));
    const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<h1>Trang A</h1>'); });
    web.listen(0, '127.0.0.1');
    await once(web, 'listening');
    const url = 'http://localhost:' + web.address().port + '/';
    const chrome = spawn(timChrome(), ['--headless=new', '--remote-debugging-port=0', '--no-first-run',
      '--no-proxy-server', '--disable-background-networking', '--disable-sync', '--disable-component-update',
      '--user-data-dir=' + join(tmp, 'profile'), 'about:blank'], { env: moiTruongSach(), stdio: ['ignore', 'ignore', 'pipe'] });
    let browser;
    t.after(async () => {
      web.close();
      await browser?.close().catch(() => {});
      if (chrome.exitCode === null && chrome.signalCode === null && chrome.pid) {
        const exit = once(chrome, 'exit');
        chrome.kill(); await exit;
      }
      for (let i = 0; i < 30; i++) {
        try { rmSync(tmp, { recursive: true, force: true }); break; } catch { await new Promise(resolve => setTimeout(resolve, 200)); }
      }
    });
    const endpoint = await new Promise((resolve, reject) => {
      chrome.once('error', reject);
      chrome.once('exit', () => reject(Error('Chrome dừng trước khi mở CDP')));
      createInterface({ input: chrome.stderr }).on('line', line => {
        const m = /DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/\S+)/.exec(line);
        if (m) resolve(m[1]);
      });
    });
    const output = [];
    // Chrome này chỉ có đúng một tab about:blank, như lúc tiện ích vừa nối: tab đó là của agent.
    const server = taoServer({
      gui: m => output.push(m), mien: ['localhost'], cheDo: 'day-du', ra: join(tmp, 'ra'),
      noi: async () => (browser = await chromium.connectOverCDP(endpoint, { timeout: 10000, noDefaults: true })),
    });
    const send = m => server.nhan(JSON.stringify({ jsonrpc: '2.0', ...m }));
    send({ id: 0, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {} } });
    send({ id: 1, method: 'tools/call', params: { name: 'browser_navigate', arguments: { url } } });
    for (let i = 0; i < 100 && !output.some(m => m.id === 1); i++) await new Promise(resolve => setTimeout(resolve, 100));
    const r1 = output.find(m => m.id === 1).result;
    ok(r1);
    const context = browser.contexts()[0];
    assert.equal(context.pages().length, 1, 'không để tab trống riêng');
    assert.equal(context.pages()[0].url(), url);
    // Một tab người dùng mở sau đó: phải còn nguyên sau khi phiên kết thúc.
    const nguoi = await context.newPage();
    await server.dong();
    browser = await chromium.connectOverCDP(endpoint, { timeout: 10000, noDefaults: true });
    assert.deepEqual(browser.contexts()[0].pages().map(p => p.url()), ['about:blank'], 'chỉ còn tab của người dùng');
    assert.ok(nguoi);
  });
