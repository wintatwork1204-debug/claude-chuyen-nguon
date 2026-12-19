# Claude Nguồn: nút chuyển nguồn trên thanh trạng thái IDE

Extension cho VS Code, Antigravity IDE, Cursor. Hiện nút **Claude: Tài khoản** hoặc **Claude: API** (nền vàng) ở thanh trạng thái dưới cùng. Bấm nút để mở menu: chuyển nguồn và tải lại cửa sổ, chỉ chuyển, chỉ tải lại, kiểm cổng API, xem hạn mức.

Cần cài `claude-nguon` trước (thư mục `../claude-nguon`): extension gọi `~/.local/bin/claude-nguon api|tk`. Extension không đọc key, không ghi `settings.json`.

## Cài
File cài sẵn: `claude-nguon-0.2.1.vsix` trong thư mục này.
- VS Code: `code --install-extension claude-nguon-0.2.1.vsix`
- Antigravity IDE: `antigravity --install-extension claude-nguon-0.2.1.vsix` (Linux có thể là `~/.local/share/antigravity-ide/bin/antigravity-ide`)
- Cursor: `cursor --install-extension claude-nguon-0.2.1.vsix`
- Hoặc trong IDE: Ctrl+Shift+P → "Extensions: Install from VSIX..." → chọn file.

Cài xong: Ctrl+Shift+P → "Developer: Reload Window". Nút hiện ở trái thanh trạng thái.

## Ghi chú

- Windows: extension gọi Python theo file `~/.claude/claude-nguon-lenh.json` do lệnh `cai` ghi. Dời repo hoặc đổi bản Python thì chạy lại `python claude-nguon/claude_nguon.py cai`. Chi tiết: [../WINDOWS.md](../WINDOWS.md).
- Đọc nguồn từ `~/.claude/settings.json` mỗi 5 giây.
- Mục hạn mức đọc `~/.claude/han-muc.json` nếu có; không có thì báo "Chưa có số đo hạn mức". "Đo lại hạn mức ngay" cần script đo riêng, máy khác không có thì bỏ qua.
- Sau khi tải lại, chọn model bằng `/model` nếu cần (extension không chọn thay).
- Đóng gói lại: `npx --yes @vscode/vsce package --allow-missing-repository --skip-license`. Test: `node test.js`, `node test-extension.js`.
