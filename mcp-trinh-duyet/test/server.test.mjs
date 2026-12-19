// Chạy server thật với Chrome thật, trang giả trên localhost. Không gọi model, không ra mạng.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const SERVER = fileURLToPath(new URL('../src/server.mjs', import.meta.url));

async function mo(env) {
  const ra = mkdtempSync(join(tmpdir(), 'td-test-'));
  const p = spawn(process.execPath, [SERVER], { env: { ...process.env, TRINH_DUYET_HO_SO: '', ...env, TRINH_DUYET_RA: ra }, stdio: ['pipe', 'pipe', 'ignore'] });
  const cho = new Map(); let id = 0;
  createInterface({ input: p.stdout }).on('line', (l) => { const m = JSON.parse(l); cho.get(m.id)?.(m); cho.delete(m.id); });
  const hoi = (method, params = {}) => new Promise((ok) => { cho.set(++id, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  await hoi('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
  p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  return {
    ra, hoi,
    goi: async (name, args = {}) => { const r = (await hoi('tools/call', { name, arguments: args })).result; return { loi: !!r.isError, chu: r.content.map((c) => c.text ?? `[${c.type}]`).join('\n') }; },
    dong: async () => { p.stdin.end(); await new Promise((ok) => { p.on('exit', ok); setTimeout(() => { p.kill('SIGKILL'); ok(); }, 8000).unref(); }); rmSync(ra, { recursive: true, force: true }); },
  };
}

test('server thật: đọc được trang cho phép, mọi đường ra ngoài bị chặn', { timeout: 90000 }, async (t) => {
  let trung = 0;
  const web = createServer((q, r) => {
    const cong = web.address().port;
    if (q.headers.host.startsWith('127.0.0.1')) { trung++; return r.end('BI MAT'); }
    if (q.url === '/chuyen') { r.writeHead(302, { location: `http://127.0.0.1:${cong}/bi-mat` }); return r.end(); }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end(`<h1>Xin chào</h1><button onclick="document.title='da bam'">Bấm</button><img src="http://127.0.0.1:${cong}/anh"><a href="http://127.0.0.1:${cong}/bi-mat">ra ngoài</a>`);
  });
  await new Promise((ok) => web.listen(0, ok));
  const goc = `http://localhost:${web.address().port}`;
  const s = await mo({ TRINH_DUYET_MIEN: 'localhost', TRINH_DUYET_CHE_DO: 'thao-tac' });
  t.after(async () => { await s.dong(); web.close(); });

  const ten = (await s.hoi('tools/list')).result.tools.map((x) => x.name);
  assert.ok(ten.includes('browser_navigate') && ten.includes('browser_click'));
  assert.ok(!ten.some((x) => /unsafe|evaluate|upload|cookie|storage|drop/.test(x)), ten.join());

  await s.goi('browser_navigate', { url: goc + '/' });
  const chup = await s.goi('browser_snapshot');
  assert.match(chup.chu, /Xin chào/);
  const anh = await s.goi('browser_take_screenshot', { filename: 'a.png' });
  assert.ok(!anh.loi && existsSync(join(s.ra, 'a.png')), anh.chu);
  assert.match((await s.goi('browser_take_screenshot')).chu, /\[image\]/, 'chụp không kèm tên thì model phải thấy ảnh');

  assert.match((await s.goi('browser_navigate', { url: `http://127.0.0.1:${web.address().port}/` })).chu, /BỊ CHẶN/);
  assert.match((await s.goi('browser_evaluate', { function: '() => 1' })).chu, /BỊ CHẶN/);
  const ch = await s.goi('browser_navigate', { url: goc + '/chuyen' });
  assert.doesNotMatch(ch.chu + (await s.goi('browser_snapshot')).chu, /BI MAT/);

  await s.goi('browser_navigate', { url: goc + '/' });
  const ref = /link "ra ngoài" \[ref=(\w+)\]/.exec((await s.goi('browser_snapshot')).chu)?.[1];
  assert.ok(ref);
  await s.goi('browser_click', { element: 'ra ngoài', target: ref, ref });
  assert.equal(trung, 0, 'trang ngoài danh sách vẫn nhận được yêu cầu');
});

test('đo lòi khung, và mật khẩu cổng chỉ gửi tới đúng trang', { timeout: 90000 }, async (t) => {
  const dung = 'Basic ' + Buffer.from('thu:mk:1').toString('base64'); let lo = 0;
  const la = createServer((q, r) => { if (q.headers.authorization) lo++; r.writeHead(401, { 'www-authenticate': 'Basic' }); r.end(); });
  await new Promise((ok) => la.listen(0, ok));
  const web = createServer((q, r) => {
    if (q.headers.authorization !== dung) { r.writeHead(401, { 'www-authenticate': 'Basic' }); return r.end(); }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end(`<div style="width:60px;white-space:nowrap">Sonnenkalender dài</div><div style="width:200px">vừa khung</div><img src="http://localhost:${la.address().port}/">`);
  });
  await new Promise((ok) => web.listen(0, ok));
  const goc = `http://localhost:${web.address().port}`;
  const nha = mkdtempSync(join(tmpdir(), 'td-nha-')); mkdirSync(nha, { recursive: true });
  writeFileSync(join(nha, 'cong.env'), `# thử\n${goc}=thu:mk:1\n`, { mode: 0o600 });
  const s = await mo({ TRINH_DUYET_MIEN: 'localhost', TRINH_DUYET_CHE_DO: 'doc', TRINH_DUYET_NHA: nha });
  t.after(async () => { await s.dong(); web.close(); la.close(); rmSync(nha, { recursive: true, force: true }); });
  await s.goi('browser_navigate', { url: goc });
  const k = (await s.goi('browser_kiem_tran_khung', { function: '() => "mã lạ"' })).chu;
  assert.match(k, /Sonnenkalender/); assert.match(k, /lòi khung chứa/); assert.doesNotMatch(k, /vừa khung|mã lạ/);
  assert.equal(lo, 0, 'mật khẩu cổng lọt sang trang khác');
});

test('thiếu danh sách trang thì không khởi động', async () => {
  const p = spawn(process.execPath, [SERVER], { env: { ...process.env, TRINH_DUYET_MIEN: '' }, stdio: 'ignore' });
  assert.equal(await new Promise((ok) => p.on('exit', ok)), 2);
});

test('không cho mở mọi trang bằng hồ sơ đã đăng nhập', async () => {
  const p = spawn(process.execPath, [SERVER], { env: { ...process.env, TRINH_DUYET_MIEN: '*', TRINH_DUYET_HO_SO: 'thu' }, stdio: 'ignore' });
  const ma = await Promise.race([new Promise((ok) => p.on('exit', ok)), new Promise((ok) => setTimeout(ok, 3000, 'vẫn chạy').unref())]);
  p.kill(); assert.equal(ma, 2);
});

test('miền phụ không làm trang chính; không tải file; che mã đăng nhập; bỏ qua proxy', { timeout: 90000 }, async (t) => {
  let proxy = 0;
  const px = createServer((q, r) => { proxy++; r.end('QUA PROXY'); }).on('connect', (q, k) => { proxy++; k.destroy(); });
  await new Promise((ok) => px.listen(0, ok));
  const web = createServer((q, r) => {
    const phu = `http://127.0.0.1:${web.address().port}`;
    if (q.headers.host.startsWith('127.0.0.1')) { r.setHeader('content-type', 'text/html'); return r.end('<h1>TRANG PHU</h1>'); }
    if (q.url === '/chuyen') { r.writeHead(302, { location: phu + '/' }); return r.end(); }
    if (q.url === '/tai') { r.writeHead(200, { 'content-disposition': 'attachment; filename="doc.csv"' }); return r.end('a,b'); }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    r.end(`<a href="${phu}/" target="_blank">mo tab</a> <a href="${phu}/">di thang</a> <a href="/tai">tai file</a>`);
  });
  await new Promise((ok) => web.listen(0, ok));
  const goc = `http://localhost:${web.address().port}`, nhaProxy = `http://127.0.0.1:${px.address().port}`;
  const s = await mo({ TRINH_DUYET_MIEN: 'localhost', TRINH_DUYET_MIEN_PHU: '127.0.0.1', TRINH_DUYET_CHE_DO: 'thao-tac', http_proxy: nhaProxy, HTTP_PROXY: nhaProxy });
  t.after(async () => { await s.dong(); web.close(); px.close(); });
  const bam = async (ten) => {
    await s.goi('browser_navigate', { url: goc + '/' });
    const ref = new RegExp(`link "${ten}" \\[ref=(\\w+)\\]`).exec((await s.goi('browser_snapshot')).chu)?.[1];
    assert.ok(ref, ten);
    return (await s.goi('browser_click', { element: ten, target: ref })).chu;
  };
  let chu = (await s.goi('browser_navigate', { url: goc + '/chuyen' })).chu;
  await new Promise((ok) => setTimeout(ok, 500));
  chu += (await s.goi('browser_snapshot')).chu;
  assert.doesNotMatch(chu, /TRANG PHU/, 'chuyển hướng');
  assert.doesNotMatch(await bam('di thang') + (await s.goi('browser_snapshot')).chu, /TRANG PHU/, 'bấm link');
  await bam('mo tab'); await new Promise((ok) => setTimeout(ok, 500));
  await s.goi('browser_tabs', { action: 'select', index: 1 });
  assert.doesNotMatch((await s.goi('browser_snapshot')).chu, /TRANG PHU/, 'tab mới');
  await s.goi('browser_tabs', { action: 'select', index: 0 });
  await bam('tai file'); await new Promise((ok) => setTimeout(ok, 500));
  assert.ok(!readdirSync(s.ra).some((f) => f.endsWith('.csv')), 'còn file tải về');
  const m = await s.goi('browser_navigate', { url: goc + '/?code=MARKER1&access_token=MARKER2' });
  const tat = m.chu + (await s.goi('browser_network_requests', { static: true })).chu + (await s.goi('browser_tabs', { action: 'list' })).chu
    + readdirSync(s.ra).filter((f) => !f.endsWith('.png')).map((f) => readFileSync(join(s.ra, f), 'utf8')).join('');
  assert.doesNotMatch(tat, /MARKER/, 'lộ mã đăng nhập');
  assert.equal(proxy, 0, 'yêu cầu đi qua proxy');
});

test('không để lại file cấu hình khi server bị giết đột ngột', { timeout: 30000 }, async () => {
  const tam = mkdtempSync(join(tmpdir(), 'td-tam-'));
  const p = spawn(process.execPath, [SERVER], { env: { ...process.env, TMPDIR: tam, TRINH_DUYET_MIEN: 'localhost', TRINH_DUYET_RA: join(tam, 'ra') }, stdio: ['pipe', 'pipe', 'ignore'] });
  p.stdin.write('{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"t","version":"0"}}}\n');
  await new Promise((ok) => p.stdout.once('data', ok));
  p.kill('SIGKILL'); await new Promise((ok) => p.on('exit', ok));
  assert.deepEqual(readdirSync(tam).filter((f) => f.startsWith('trinh-duyet-')), []);
  rmSync(tam, { recursive: true, force: true });
});
