'use strict';
// Phần thuần (không phụ thuộc VS Code) để test được.
const fs = require('fs');
const os = require('os');
const path = require('path');

const NHA = path.join(os.homedir(), '.claude');

function docNguon(settingsPath = path.join(NHA, 'settings.json')) {
  // Trả về 'api' | 'tk' | 'khac' | 'loi'. Chỉ coi là API khi lệnh đúng mẫu claude-nguon đặt:
  //   python3 "<đường dẫn>/claude_nguon.py" khoa-cho-cli   (hoặc claude-khoa-cty.sh cũ)
  let d;
  try { d = JSON.parse(fs.readFileSync(settingsPath, 'utf8')); } catch (e) { return 'loi'; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return 'loi';
  const h = d.apiKeyHelper;
  if (h === undefined || h === null || h === '') return 'tk';
  if (typeof h !== 'string') return 'khac';
  return /^python3 "[^"\n]*claude_nguon\.py" khoa-cho-cli$/.test(h) || /^bash [^\s"]*claude-khoa-cty\.sh$/.test(h) ? 'api' : 'khac';
}

function docHanMuc(file = path.join(NHA, 'han-muc.json')) {
  try {
    const k = JSON.parse(fs.readFileSync(file, 'utf8')).kenh || {};
    const lay = (t) => (k[t] && k[t].cua && k[t].cua.tuan ? k[t].cua.tuan.pt : null);
    const lay5 = (t) => (k[t] && k[t].cua && k[t].cua['5h'] ? k[t].cua['5h'].pt : null);
    const luc = (t) => (k[t] && k[t].luc ? k[t].luc : null);
    return { claude: { tuan: lay('claude'), h5: lay5('claude'), luc: luc('claude') }, codex: { tuan: lay('codex'), h5: lay5('codex'), luc: luc('codex') } };
  } catch (e) { return null; }
}

function demViecCanh(file = path.join(NHA, 'viec-cho.json')) {
  try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); return Array.isArray(d) ? d.length : 0; } catch (e) { return 0; }
}

function dich(nguon) {
  return { api: 'API công ty', tk: 'Tài khoản', khac: 'apiKeyHelper khác', loi: 'không đọc được settings' }[nguon] || nguon;
}

function tuoi(luc, nay = Date.now() / 1000) {
  if (!luc) return 'chưa rõ lúc đo';
  const p = Math.max(0, Math.round((nay - luc) / 60));
  return p < 1 ? 'vừa đo' : p < 60 ? `đo ${p} phút trước` : `đo ${Math.round(p / 60)} giờ trước`;
}

function dongHanMuc(h, nay) {
  // Giống cách mỗi bên hiển thị: Claude "đã dùng", Codex "còn lại".
  if (!h) return 'Chưa có số đo hạn mức.';
  const dung = (x) => (x == null ? '?' : `đã dùng ${Math.round(x)}%`);
  const con = (x) => (x == null ? '?' : `còn ${Math.round(100 - x)}%`);
  return `Gói Claude (tài khoản, ${tuoi(h.claude.luc, nay)}): 5 giờ ${dung(h.claude.h5)}, tuần ${dung(h.claude.tuan)} · Codex Plus (${tuoi(h.codex.luc, nay)}): 5 giờ ${con(h.codex.h5)}, tuần ${con(h.codex.tuan)}`;
}

function lenhDich(nguon) { return nguon === 'api' ? 'tk' : 'api'; }

module.exports = { tuoi, docNguon, docHanMuc, demViecCanh, dich, dongHanMuc, lenhDich, NHA };
