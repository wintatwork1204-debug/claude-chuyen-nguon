import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ghiLuat, ghiMaTienIch } from '../src/ho-so.mjs';

test('ghi mã tiện ích: nhận cả dòng và riêng mã, quyền 600, từ chối chữ lạ', () => {
  const d = mkdtempSync(join(tmpdir(), 'td-'));
  process.env.TRINH_DUYET_NHA = join(d, 'nha');
  const ma = 'abcDEF123_-abcDEF123_-abcDEF123_-abcDEF12';
  for (const chu of [`PLAYWRIGHT_MCP_EXTENSION_TOKEN=${ma}`, `  ${ma}\n`]) {
    const f = ghiMaTienIch(chu);
    assert.equal(readFileSync(f, 'utf8'), `PLAYWRIGHT_MCP_EXTENSION_TOKEN=${ma}\n`);
    if (process.platform !== 'win32') assert.equal(statSync(f).mode & 0o777, 0o600);
  }
  for (const chu of ['', 'ngắn', `${ma} thêm`, 'ANTHROPIC_API_KEY=' + ma]) assert.throws(() => ghiMaTienIch(chu));
  delete process.env.TRINH_DUYET_NHA;
});

test('ghi luật: thêm một khối, chạy lại không nhân đôi, giữ nội dung cũ', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'td-')), 'CLAUDE.md');
  writeFileSync(f, '# Luật của tôi\n- dòng cũ\n');
  assert.equal(ghiLuat(f, '/repo'), true);
  assert.equal(ghiLuat(f, '/repo'), false);
  const s = readFileSync(f, 'utf8');
  assert.equal(s.split('trinh-duyet:bat-dau').length, 2);
  assert.match(s, /^# Luật của tôi\n- dòng cũ\n\n<!-- trinh-duyet:bat-dau -->/);
  assert.match(s, /mcp__trinh-duyet__/);
  ghiLuat(f, '/cho-khac');
  assert.match(readFileSync(f, 'utf8'), /\/cho-khac\/CAI-DAT-CHO-CLAUDE\.md/);
  assert.equal(readFileSync(f, 'utf8').split('trinh-duyet:bat-dau').length, 2);
});
