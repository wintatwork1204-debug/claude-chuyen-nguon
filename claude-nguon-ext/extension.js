'use strict';
const vscode = require('vscode');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const L = require('./lib');

let item;
let timer;
let ban = false; // một thao tác tại một thời điểm (menu và lệnh trực tiếp dùng chung)

// Đường dẫn cố định, không cho cấu hình dự án thay đổi (Astra soát 18/12).
const BIN = path.join(os.homedir(), '.local', 'bin', 'claude-nguon');
const HAN_MUC = path.join(os.homedir(), '.claude', 'bin', 'han-muc.py');

const motLan = (fn) => async (...a) => {
  if (ban) { vscode.window.showInformationMessage('Claude Nguồn đang xử lý một thao tác, thử lại sau giây lát.'); return undefined; }
  ban = true;
  try { return await fn(...a); } finally { ban = false; }
};

// Windows không chạy thẳng được file .py hay .cmd qua execFile: lấy python.exe và đường dẫn script do `claude-nguon cai` ghi.
const LENH = path.join(os.homedir(), '.claude', 'claude-nguon-lenh.json');
function lenhChay() {
  if (process.platform !== 'win32') return fs.existsSync(BIN) ? { file: BIN, dau: [] } : null;
  try {
    const j = JSON.parse(fs.readFileSync(LENH, 'utf8'));
    return fs.existsSync(j.python) && fs.existsSync(j.script) ? { file: j.python, dau: [j.script] } : null;
  } catch { return null; }
}

function chay(args) {
  return new Promise((resolve) => {
    const l = lenhChay();
    if (!l) { resolve({ ma: 127, ra: `Không thấy lệnh claude-nguon (${process.platform === 'win32' ? LENH : BIN}). Cài claude-nguon trước: python claude-nguon/claude_nguon.py cai` }); return; }
    cp.execFile(l.file, [...l.dau, ...args], { timeout: 60000, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }, (err, stdout, stderr) => {
      let ma = 0;
      let ra = `${stdout || ''}${stderr || ''}`.trim();
      if (err) {
        ma = typeof err.code === 'number' ? err.code : 1;
        if (err.killed) ra = `Hết giờ chờ (60 giây). ${ra}`;
        else if (err.code === 'EACCES') ra = `Không có quyền chạy ${BIN}.`;
        else if (err.code === 'ENOENT') ra = `Không thấy lệnh ${BIN}.`;
      }
      resolve({ ma, ra: ra.slice(0, 400) });
    });
  });
}

function capNhat() {
  const n = L.docNguon();
  const h = L.docHanMuc();
  item.text = n === 'api' ? '$(plug) Claude: API' : n === 'tk' ? '$(account) Claude: Tài khoản' : '$(warning) Claude: chưa rõ nguồn';
  item.backgroundColor = n === 'api' ? new vscode.ThemeColor('statusBarItem.warningBackground') : n === 'tk' ? undefined : new vscode.ThemeColor('statusBarItem.errorBackground');
  const ghi = n === 'api'
    ? 'Nguồn đã cấu hình: API công ty (không trừ hạn mức gói Claude). Số gói Claude dưới đây là lần đo gần nhất của tài khoản, chỉ để tham khảo khi định chuyển về. Phiên đang mở có thể vẫn chạy nguồn cũ cho tới khi tải lại cửa sổ.'
    : n === 'tk' ? 'Nguồn đã cấu hình: tài khoản claude.ai. Số gói Claude dưới đây là hạn mức tài khoản đang dùng. Phiên đang mở có thể vẫn chạy nguồn cũ cho tới khi tải lại cửa sổ.'
      : `Chưa rõ nguồn (${L.dich(n)}). Đổi nguồn tự động đang tắt.`;
  item.tooltip = new vscode.MarkdownString(`**Claude Code: ${L.dich(n)}**\n\n${ghi}\n\n${L.dongHanMuc(h)}\n\nBấm để mở menu.`);
}

async function hoiTaiLai(thongDiep) {
  const viec = L.demViecCanh();
  const canh = viec ? `Còn ${viec} việc đang canh: tải lại sẽ đứt phiên Claude đang chạy (việc nền vẫn chạy, timer sẽ đánh thức lại). ` : 'Tải lại sẽ đứt phiên Claude đang chạy. ';
  const c = await vscode.window.showInformationMessage(`${thongDiep}\n\n${canh}Hãy lưu việc trước. Sau khi tải lại, mở phiên mới và chọn /model (sonnet cho API, opus cho tài khoản).`, { modal: true }, 'Tải lại ngay');
  if (c === 'Tải lại ngay') await vscode.commands.executeCommand('workbench.action.reloadWindow');
}

async function chuyen(dich, taiLai) {
  const truoc = L.docNguon();
  if (!['api', 'tk'].includes(truoc)) { vscode.window.showWarningMessage(`Chưa rõ nguồn hiện tại (${L.dich(truoc)}). Không đổi tự động; kiểm ~/.claude/settings.json hoặc chạy python3 ~/.claude/bin/che-do-api.py kiem.`); return; }
  if (dich !== L.lenhDich(truoc)) { vscode.window.showWarningMessage('Nguồn đã thay đổi từ lúc mở menu. Hãy mở lại menu.'); return; }
  const r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Đang chuyển sang ${dich === 'api' ? 'API công ty' : 'tài khoản'}...` }, () => chay([dich]));
  capNhat();
  const dau = r.ra.split('\n').filter((x) => !x.startsWith('Phiên đang mở')).join('\n');
  if (r.ma !== 0 || /KHÔNG ĐỔI/.test(r.ra)) { vscode.window.showErrorMessage(`Không chuyển được: ${dau || 'lỗi không rõ'}`, { modal: true }); return; }
  if (L.docNguon() !== dich) { vscode.window.showErrorMessage('Lệnh chạy xong nhưng chưa xác nhận được nguồn mới trong settings.json. Chạy claude-nguon trong terminal để kiểm.', { modal: true }); return; }
  if (taiLai) await hoiTaiLai(dau || `Đã chuyển sang ${dich}.`);
  else {
    const c = await vscode.window.showInformationMessage(`${dau || 'Đã chuyển.'}\nCần tải lại cửa sổ để phiên mới nhận nguồn mới.`, 'Tải lại cửa sổ');
    if (c) await hoiTaiLai('Tải lại cửa sổ để áp dụng nguồn mới.');
  }
}

async function doLai() {
  const truoc = (L.docHanMuc() || {}).claude;
  const ok = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Đang đo lại hạn mức...' }, () => new Promise((xong) => {
    cp.execFile(process.platform === 'win32' ? 'python' : 'python3', [HAN_MUC, 'xem', '--do'], { timeout: 90000, windowsHide: true }, (err) => xong(!err));
  }));
  capNhat();
  const sau = (L.docHanMuc() || {}).claude;
  if (!ok) { vscode.window.showWarningMessage(`Đo lại không thành công. ${L.dongHanMuc(L.docHanMuc())}`); return; }
  const doiMoc = !truoc || !sau || truoc.luc !== sau.luc;
  vscode.window.showInformationMessage((doiMoc ? '' : '(Thời điểm đo chưa đổi.) ') + L.dongHanMuc(L.docHanMuc()));
}

async function kiem() {
  const r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Đang kiểm cổng API...' }, () => chay(['kiem']));
  const d = r.ra.split('\n')[0] || (r.ma === 0 ? 'Cổng dùng được.' : 'Cổng không dùng được.');
  if (r.ma === 0) vscode.window.showInformationMessage(d); else vscode.window.showWarningMessage(d);
}

async function taiLaiCoXacNhan() { await hoiTaiLai('Tải lại cửa sổ IDE.'); }

async function menu() {
  const n = L.docNguon();
  const duoc = ['api', 'tk'].includes(n);
  const d = L.lenhDich(n);
  const dd = d === 'api' ? 'API công ty' : 'tài khoản claude.ai';
  const muc = [];
  if (duoc) {
    muc.push({ label: `$(sync) Chuyển sang ${dd} và tải lại cửa sổ`, id: 'chuyen-reload' });
    muc.push({ label: `$(arrow-swap) Chỉ chuyển sang ${dd} (tải lại sau)`, id: 'chuyen' });
  }
  muc.push({ label: '$(refresh) Chỉ tải lại cửa sổ', id: 'reload' });
  muc.push({ label: '$(pulse) Kiểm cổng API công ty', id: 'kiem' });
  muc.push({ label: '$(graph) Xem hạn mức', id: 'han-muc' });
  muc.push({ label: '$(sync) Đo lại hạn mức ngay', id: 'do-lai' });
  const c = await vscode.window.showQuickPick(muc, { title: `Claude Nguồn · nguồn đã cấu hình: ${L.dich(n)}`, placeHolder: L.dongHanMuc(L.docHanMuc()) });
  if (!c) return;
  if (c.id === 'chuyen-reload') await chuyen(d, true);
  else if (c.id === 'chuyen') await chuyen(d, false);
  else if (c.id === 'reload') await taiLaiCoXacNhan();
  else if (c.id === 'kiem') await kiem();
  else if (c.id === 'han-muc') vscode.window.showInformationMessage(L.dongHanMuc(L.docHanMuc()));
  else if (c.id === 'do-lai') await doLai();
}

function activate(ctx) {
  item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 0);
  item.command = 'claudeNguon.menu';
  item.name = 'Claude Nguồn';
  item.show();
  capNhat();
  ctx.subscriptions.push(
    item,
    vscode.commands.registerCommand('claudeNguon.menu', motLan(menu)),
    vscode.commands.registerCommand('claudeNguon.toggle', motLan(() => chuyen(L.lenhDich(L.docNguon()), true))),
    vscode.commands.registerCommand('claudeNguon.reload', motLan(taiLaiCoXacNhan)),
    vscode.commands.registerCommand('claudeNguon.kiem', motLan(kiem))
  );
  timer = setInterval(capNhat, 5000);
  ctx.subscriptions.push({ dispose: () => clearInterval(timer) });
}

function deactivate() { if (timer) clearInterval(timer); }

module.exports = { activate, deactivate };
