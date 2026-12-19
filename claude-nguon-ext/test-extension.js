'use strict';
// Chạy extension.js với vscode giả: kiểm kích hoạt, chữ trên nút, lệnh đã đăng ký. Không đổi settings thật.
const Module = require('module');
const cmds = {}; let item;
const vscode = {
  StatusBarAlignment: { Left: 1 }, ProgressLocation: { Notification: 15 },
  ThemeColor: class { constructor(id) { this.id = id; } },
  MarkdownString: class { constructor(v) { this.value = v; } },
  workspace: { getConfiguration: () => ({ get: () => 'claude-nguon' }) },
  window: { createStatusBarItem: () => (item = { show() {}, dispose() {} }), showQuickPick: async () => undefined, showInformationMessage: async () => undefined, showWarningMessage: async () => undefined, showErrorMessage: async () => undefined, withProgress: async (o, f) => f() },
  commands: { registerCommand: (n, f) => { cmds[n] = f; return { dispose() {} }; }, executeCommand: async () => {} }
};
const orig = Module._load;
Module._load = function (r, ...a) { return r === 'vscode' ? vscode : orig.call(this, r, ...a); };
const ext = require('./extension');
const subs = [];
ext.activate({ subscriptions: subs });
console.log('nút:', item.text, '| tooltip:', item.tooltip.value.split('\n')[0]);
for (const c of ['claudeNguon.menu', 'claudeNguon.toggle', 'claudeNguon.reload', 'claudeNguon.kiem']) if (typeof cmds[c] !== 'function') throw new Error('thiếu lệnh ' + c);
console.log('lệnh đã đăng ký:', Object.keys(cmds).join(', '));
ext.deactivate(); subs.forEach((s) => s.dispose && s.dispose());
