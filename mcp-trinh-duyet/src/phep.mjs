// Phép theo trang cho Chrome thật: hỏi người dùng trong khung chat, nhớ theo phiên hoặc lưu lâu dài.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { khopMien } from './gioi-han.mjs';

export const CHI_TRANG = 'Chỉ trang này, đến hết phiên';
export const MOI_TRANG = 'Mọi trang, đến hết phiên (trừ ngân hàng, thư, tin nhắn)';
export const LUON = 'Luôn cho trang này';

// Trang giữ tiền, thư, tin nhắn, mật khẩu hoặc nằm trong mạng riêng: luôn hỏi riêng, không lưu lâu dài.
const NHAY_CAM = [
  /bank|(^|\.)(bidv|acb|vib|msb|ocb|shb|momo|zalopay|vnpay|onepay|payoo|paypal|stripe|wise|payoneer|revolut|binance|coinbase|okx|bybit|mexc|metamask)\./,
  /(^|\.)(pay|payments|wallet|accounts|myaccount|passwords|login|id|sso|auth)\./,
  /(^|\.)(chat|teams|messages|m\.me|web\.skype|web\.wechat|wx\.qq|discordapp|viber|line|signal|linkedin|twitter|icloud)\.|^(x\.com|t\.me|m\.me)$/,
  /(^|\.)(mail|gmail|outlook|webmail|messages|chat\.zalo|web\.whatsapp|web\.telegram)\.|(^|\.)(messenger|facebook|instagram|protonmail|proton|slack|discord)\.(com|me)$/,
  /(^|\.)(1password|bitwarden|lastpass|dashlane)\.|\.gov(\.[a-z]{2})?$/,
  /^(localhost|.*\.(localhost|local|internal|lan|home\.arpa))$|^\d+\.\d+\.\d+\.\d+$|^\[|^[^.]+$/,
];
export const nhayCam = (host) => NHAY_CAM.some((r) => r.test(host));

const MUC = ['doc', 'thao-tac', 'day-du'];
// Lưu kèm mức quyền: đã cho xem thì chưa phải đã cho bấm hay chạy mã.
export function khoTrang(file) {
  const doc = () => {
    try { return new Map(Object.entries(JSON.parse(readFileSync(file, 'utf8')).luon).filter(([, m]) => MUC.includes(m))); } catch { return new Map(); }
  };
  return {
    co: (host, muc) => MUC.indexOf(doc().get(host)) >= MUC.indexOf(muc),
    them(host, muc) { // ghi qua file tạm: nhiều phiên cùng ghi không làm hỏng file
      const tam = `${file}.${process.pid}`;
      const ds = doc().set(host, muc);
      writeFileSync(tam, JSON.stringify({ luon: Object.fromEntries([...ds].sort()) }, null, 2) + '\n', { mode: 0o600 });
      renameSync(tam, file);
    },
  };
}

// hoi(noiDung, luaChon, signal) → { action, chon }; null nếu ứng dụng không hiện được hộp hỏi.
export function taoPhep({ mien = [], kho, hoi, muc = 'doc', gio = Date.now }) {
  const viec = { doc: 'xem', 'thao-tac': 'xem, bấm và gõ', 'day-du': 'xem, bấm, gõ, chạy JavaScript và tải tệp lên' }[muc];
  const phien = new Set(), tuChoi = new Map();
  let moi = false;
  const gon = (host) => host.replace(/^www\./, ''); // www.a.com và a.com là một trang, khỏi hỏi hai lần khi chuyển hướng
  // Trang nhạy cảm chỉ được khi ghi đích danh: cho google.com không gồm mail.google.com.
  const duoc = (host) => !!host && (phien.has(gon(host)) || (nhayCam(host) ? mien.includes(host) || mien.includes(gon(host))
    : khopMien(host, mien) || moi || !!kho?.co(gon(host), muc)));
  async function xin(host, signal) { // null = được; chữ = lý do chặn
    if (duoc(host)) return null;
    const rieng = nhayCam(host);
    host = gon(host);
    // Từ chối rồi thì không hỏi dồn, nhưng người dùng đổi ý sau 2 phút vẫn cho được.
    if (gio() - (tuChoi.get(host) ?? -Infinity) < 120000) return `Người dùng vừa từ chối trang ${host}. Không tìm đường vòng.`;
    if (!hoi) return `Trang ${host} chưa được phép và ứng dụng này không hiện được hộp hỏi. Thêm trang vào --mien.`;
    const r = await hoi(
      `Cho Claude ${viec} trên ${host}, bằng tài khoản bạn đang đăng nhập trong Chrome?${rieng ? ' Trang này có thể chứa thông tin riêng tư nên luôn hỏi riêng.' : ''}`,
      rieng ? [CHI_TRANG] : [CHI_TRANG, LUON, MOI_TRANG], signal);
    if (signal?.aborted) return 'Lệnh đã hủy.';
    if (r?.action === 'decline') tuChoi.set(host, gio());
    if (r?.action !== 'accept') return `Người dùng chưa cho phép trang ${host}. Không tìm đường vòng.${r?.action === 'decline' ? '' : ' Hộp hỏi nằm trong khung chat này và chưa được trả lời: nhắc người dùng, khi họ sẵn sàng thì gọi lại lệnh.'}`;
    phien.add(host);
    if (!rieng && r.chon === MOI_TRANG) moi = true;
    if (!rieng && r.chon === LUON) kho?.them(host, muc);
    return null;
  }
  return { duoc, xin };
}
