import assert from 'node:assert/strict';
import test from 'node:test';
import { moiTruongSach } from '../src/moi-truong.mjs';
import { docMien, docMienPhu, kiemLenh, kiemUrl, luatPhanGiai } from '../src/gioi-han.mjs';

const doc = { cheDo: 'doc', mien: ['vidu.com'] };
const tt = { cheDo: 'thao-tac', mien: ['vidu.com'] };

test('trang trong danh sách và trang con thì mở được', () => {
  for (const u of ['https://vidu.com/', 'https://stage.vidu.com/a?b=1', 'about:blank']) assert.equal(kiemUrl(u, doc.mien), null, u);
});
test('trang giả tên, giao thức lạ, kèm mật khẩu thì chặn', () => {
  for (const u of ['https://vidu.com.evil.com/', 'https://evilvidu.com', 'https://vidu.com@evil.com/', 'https://a:b@vidu.com/',
    'file:///etc/passwd', 'javascript:alert(1)', 'chrome://settings', 'data:text/html,x', 'view-source:https://vidu.com', 'vidu.com', '//vidu.com', 'https:/vidu.com/a', 'https:\\\\vidu.com', 'https:///vidu.com', '']) {
    assert.ok(kiemUrl(u, doc.mien), u);
  }
});
test('công cụ nguy hiểm và công cụ chưa biết luôn bị chặn', () => {
  for (const t of ['browser_run_code_unsafe', 'browser_drop', 'browser_evaluate', 'browser_file_upload', 'browser_cookie_get', 'browser_moi_toanh', undefined]) {
    assert.ok(kiemLenh(t, {}, tt), t);
  }
});
test('chế độ doc không bấm, không gõ, không bấm đồng ý hộp thoại', () => {
  assert.ok(kiemLenh('browser_click', {}, doc));
  assert.equal(kiemLenh('browser_click', {}, tt), null);
  assert.ok(kiemLenh('browser_handle_dialog', { accept: true }, doc));
  assert.equal(kiemLenh('browser_handle_dialog', { accept: false }, doc), null);
});
test('mở tab mới cũng xét trang; tên file không được kèm thư mục', () => {
  assert.ok(kiemLenh('browser_tabs', { action: 'new', url: 'https://evil.com' }, doc));
  for (const f of ['../x.png', '/tmp/x.png', 'a\\b.png', '.bashrc']) assert.ok(kiemLenh('browser_take_screenshot', { filename: f }, doc), f);
  assert.equal(kiemLenh('browser_take_screenshot', { filename: 'tiếng đức 360.png' }, doc), null);
});
test('tên miền sai hoặc quá rộng thì báo lỗi', () => {
  for (const m of ['com', 'https://a.com', 'a.com/x', '*.a.com', 'a.com , EXCLUDE *']) assert.throws(() => docMien(m), undefined, m);
  assert.deepEqual(docMien('A.com, b.com a.com'), ['a.com', 'b.com']);
  assert.equal(luatPhanGiai(['a.com']), 'MAP * ~NOTFOUND , EXCLUDE a.com , EXCLUDE *.a.com');
  assert.equal(luatPhanGiai(['*']), null);
});

test('danh sách phụ không nhận dấu sao; tham số ẩn bị chặn', () => {
  assert.throws(() => docMienPhu('*'));
  assert.ok(kiemLenh('browser_network_requests', { filename: 'a.log', _meta: { cwd: 'sub' } }, doc));
});
test('trình duyệt không nhận key và biến gỡ lỗi', () => {
  const e = moiTruongSach({ PATH: '/bin', DISPLAY: ':1', ANTHROPIC_API_KEY: 'x', MAT_KHAU: 'x', DEBUG: 'pw:*', DEBUG_FILE: 'x', NODE_OPTIONS: 'x', http_proxy: 'x', PLAYWRIGHT_MCP_CONFIG: 'x' });
  assert.deepEqual(Object.keys(e).sort(), ['DISPLAY', 'PATH']);
});
