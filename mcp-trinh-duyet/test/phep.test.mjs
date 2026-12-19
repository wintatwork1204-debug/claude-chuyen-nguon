import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CHI_TRANG, khoTrang, LUON, MOI_TRANG, nhayCam, taoPhep } from '../src/phep.mjs';

test('nhận ra trang nhạy cảm, không nhận nhầm trang thường', () => {
  for (const h of ['vcbdigibank.vietcombank.com.vn', 'acb.com.vn', 'www.paypal.com', 'mail.google.com', 'accounts.google.com', 'www.facebook.com', 'www.messenger.com',
    'chat.zalo.me', 'dichvucong.gov.vn', 'localhost', '192.168.1.1', 'router', '[::1]', 'vault.bitwarden.com',
    'chat.google.com', 'teams.microsoft.com', 'teams.live.com', 'x.com', 'www.linkedin.com']) assert.ok(nhayCam(h), h);
  for (const h of ['vi.wikipedia.org', 'stage.example.com', 'chatgpt.com', 'gemini.google.com', 'github.com', 'docs.google.com', 'facebook.example.com', 'netflix.com', 'deadline.com', 'chatgpt.com']) assert.ok(!nhayCam(h), h);
});

test('mỗi lựa chọn có đúng phạm vi', async (t) => {
  const d = mkdtempSync(join(tmpdir(), 'td-phep-')), f = join(d, 'trang.json');
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const hoi = []; let tra;
  const moi = () => taoPhep({ kho: khoTrang(f), hoi: async (c, l) => { hoi.push(l); return tra; } });
  let p = moi();
  tra = { action: 'accept', chon: CHI_TRANG };
  assert.equal(await p.xin('a.com'), null); assert.ok(p.duoc('a.com')); assert.ok(!p.duoc('b.com')); assert.ok(!p.duoc('x.a.com'));
  tra = { action: 'accept', chon: LUON };
  await p.xin('b.com');
  p = moi(); assert.ok(p.duoc('b.com'), 'phiên mới vẫn nhớ'); assert.ok(!p.duoc('a.com'));
  if (process.platform !== 'win32') assert.equal(statSync(f).mode & 0o777, 0o600);
  tra = { action: 'accept', chon: MOI_TRANG };
  await p.xin('c.com'); assert.ok(p.duoc('d.com'));
  assert.ok(!p.duoc('mail.google.com'), 'mọi trang không gồm thư');
  hoi.length = 0;
  assert.equal(await p.xin('mail.google.com'), null); // tra vẫn là MOI_TRANG: trả lời ngoài lựa chọn không được mở rộng
  assert.deepEqual(hoi, [[CHI_TRANG]]);
  p = moi(); assert.ok(!p.duoc('d.com'), 'mọi trang chỉ sống trong phiên'); assert.ok(!p.duoc('mail.google.com'));
});

test('từ chối thì không hỏi dồn, đổi ý sau 2 phút vẫn được; hủy thì không cấp phép', async () => {
  let gio = 0, lan = 0, tra = { action: 'decline' };
  const p = taoPhep({ gio: () => gio, hoi: async () => { lan++; return tra; } });
  assert.ok(await p.xin('a.com')); assert.ok(await p.xin('a.com')); assert.equal(lan, 1);
  gio = 121000; tra = { action: 'accept' };
  const huy = AbortSignal.abort();
  assert.ok(await p.xin('a.com', huy)); assert.ok(!p.duoc('a.com'));
  assert.equal(await p.xin('a.com'), null);
  assert.ok(await taoPhep({}).xin('a.com'), 'không có hộp hỏi thì chặn');
});

test('www và không www là một trang; trang con khác vẫn hỏi riêng', async () => {
  let lan = 0;
  const p = taoPhep({ hoi: async () => { lan++; return { action: 'accept', chon: CHI_TRANG }; } });
  assert.equal(await p.xin('www.a.com'), null);
  assert.ok(p.duoc('a.com') && p.duoc('www.a.com') && !p.duoc('b.a.com') && !p.duoc('wwwa.com'));
  assert.equal(await p.xin('a.com'), null);
  assert.equal(lan, 1);
});

test('quyền lưu lâu dài không tự nới: cho xem chưa phải cho chạy mã; miền cha không kéo theo hộp thư', async (t) => {
  const d = mkdtempSync(join(tmpdir(), 'td-phep-')), kho = khoTrang(join(d, 'trang.json'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const moi = (muc) => taoPhep({ kho, muc, mien: ['google.com'], hoi: async () => ({ action: 'accept', chon: LUON }) });
  await moi('thao-tac').xin('a.com');
  assert.ok(moi('doc').duoc('a.com') && moi('thao-tac').duoc('a.com') && !moi('day-du').duoc('a.com'));
  const p = moi('doc');
  assert.ok(p.duoc('gemini.google.com') && !p.duoc('mail.google.com') && !p.duoc('accounts.google.com'));
  assert.ok(taoPhep({ mien: ['mail.google.com'] }).duoc('mail.google.com'), 'ghi đích danh thì được');
});
