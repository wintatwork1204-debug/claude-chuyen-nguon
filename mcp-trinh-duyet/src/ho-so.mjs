// Hồ sơ Chrome riêng cho agent, tách khỏi Chrome thường dùng.
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const nha = () => process.env.TRINH_DUYET_NHA || join(homedir(), '.mcp-trinh-duyet');

// Đọc file bí mật; từ chối nếu người khác trên máy cũng đọc được.
export function docFileKin(f) {
  if (process.platform !== 'win32' && (statSync(f).mode & 0o077)) throw new Error(`File đang cho người khác đọc, chạy: chmod 600 ${f}`);
  return readFileSync(f, 'utf8').split(/\r?\n/).map((d) => d.trim()).filter((d) => d && !d.startsWith('#'));
}

// Mật khẩu cổng (HTTP Basic) của trang thử. File cong.env, mỗi dòng: https://stage.example.com=tên:mật khẩu
// Chỉ lấy dòng có trang nằm trong danh sách được mở; chỉ gửi tới đúng trang đó.
export function docCong(choPhep) {
  const f = join(nha(), 'cong.env');
  if (!existsSync(f)) return null;
  const ds = docFileKin(f).map((d) => /^(https?:\/\/[^=\s]+)=([^:]+):(.*)$/.exec(d)).filter(Boolean)
    .map(([, o, username, password]) => ({ origin: new URL(o).origin, username, password }))
    .filter((c) => choPhep(new URL(c.origin).hostname));
  if (ds.length > 1) throw new Error('cong.env có nhiều trang cùng khớp; thu hẹp danh sách trang được mở');
  return ds[0] ?? null;
}

export function thuMucHoSo(ten) {
  if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(ten)) throw new Error(`Tên hồ sơ sai: "${ten}" (chỉ chữ thường, số, gạch ngang)`);
  const d = join(nha(), 'ho-so', ten);
  mkdirSync(d, { recursive: true, mode: 0o700 });
  chmodSync(d, 0o700);
  return d;
}

// Hồ sơ Chrome thường dùng nào đã cài Playwright Extension.
export function hoSoCoTienIch() {
  const g = { linux: join(homedir(), '.config', 'google-chrome'), darwin: join(homedir(), 'Library', 'Application Support', 'Google', 'Chrome'),
    win32: join(process.env.LOCALAPPDATA ?? '', 'Google', 'Chrome', 'User Data') }[process.platform];
  if (!g || !existsSync(g)) return [];
  return readdirSync(g).filter((h) => existsSync(join(g, h, 'Extensions', 'mmlmfjhmonkocbjadbfplnigmagldckm')));
}

export function timChrome() {
  if (process.env.TRINH_DUYET_CHROME) return process.env.TRINH_DUYET_CHROME;
  const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const ds = {
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome'],
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    win32: pf.map((p) => join(p, 'Google', 'Chrome', 'Application', 'chrome.exe')),
  }[process.platform] ?? [];
  const c = ds.find(existsSync);
  if (!c) throw new Error('Không thấy Google Chrome; đặt TRINH_DUYET_CHROME=<đường dẫn>');
  return c;
}

export const ID_TIEN_ICH = 'mmlmfjhmonkocbjadbfplnigmagldckm';

// Nhận cả dòng "PLAYWRIGHT_MCP_EXTENSION_TOKEN=…" lẫn riêng mã. Ghi file quyền 600, không in mã.
export function ghiMaTienIch(chu) {
  const m = /^(?:PLAYWRIGHT_MCP_EXTENSION_TOKEN=)?\s*([A-Za-z0-9_-]{20,100})$/.exec(String(chu ?? '').trim());
  if (!m) throw new Error('Không nhận ra mã. Chép nguyên dòng PLAYWRIGHT_MCP_EXTENSION_TOKEN=… trên trang tiện ích.');
  mkdirSync(nha(), { recursive: true, mode: 0o700 });
  const f = join(nha(), 'tien-ich.env');
  writeFileSync(f, `PLAYWRIGHT_MCP_EXTENSION_TOKEN=${m[1]}\n`, { mode: 0o600 });
  chmodSync(f, 0o600);
  return f;
}

const DAU = '<!-- trinh-duyet:bat-dau -->', CUOI = '<!-- trinh-duyet:het -->';
export function khoiLuat(thuMucRepo) {
  return `${DAU}
## Trình duyệt khi Claude Code dùng API key (mcp-trinh-duyet)
- Claude in Chrome không chạy khi Claude Code dùng API key. Khi đó việc cần trình duyệt (mở trang, đọc, bấm, gõ, chụp ảnh, xem lỗi trang, quản lý tab) dùng công cụ \`mcp__trinh-duyet__*\`: Chrome thật của người dùng, qua tiện ích Playwright Extension.
- Phiên có cả Claude in Chrome và trinh-duyet thì dùng Claude in Chrome.
- Công cụ chưa hiện thì tìm bằng ToolSearch "trinh-duyet". Vẫn không có thì báo người dùng cài theo ${join(thuMucRepo, 'CAI-DAT-CHO-CLAUDE.md')}.
- Vào trang mới thì khung chat hỏi phép: chờ người chọn, không tìm cách vượt. Chỉ đóng tab của agent. Gặp đăng nhập, mã xác minh hay thanh toán thì dừng, nhờ người.
${CUOI}`;
}

// Thêm hoặc thay khối luật trong file CLAUDE.md chung; chạy lại nhiều lần vẫn chỉ có một khối.
export function ghiLuat(file, thuMucRepo) {
  const cu = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const khoi = khoiLuat(thuMucRepo);
  const i = cu.indexOf(DAU), j = cu.indexOf(CUOI);
  const moi = i >= 0 && j > i ? cu.slice(0, i) + khoi + cu.slice(j + CUOI.length) : (cu ? cu.replace(/\n*$/, '\n\n') : '') + khoi + '\n';
  if (moi !== cu) { mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, moi); }
  return moi !== cu;
}
