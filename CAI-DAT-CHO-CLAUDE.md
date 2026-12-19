# Cài đặt cho Claude: làm khi người dùng bảo "cài repo này"

Claude Code làm lần lượt các bước dưới, trong thư mục gốc của repo. Bước ghi **DỪNG** là việc người phải tự làm: báo người dùng đúng câu hướng dẫn, chờ họ trả lời "xong", rồi chạy lại lệnh kiểm của bước đó.

Luật trong lúc cài:
- Không hỏi, không đọc, không in key hay mã tiện ích. Không dán chúng vào lệnh. Người tự điền vào file.
- Không sửa `~/.claude/settings.json` bằng tay. Chỉ lệnh `claude-nguon` và lệnh `cai` của trinh-duyet được ghi file này.
- Lệnh nào báo lỗi thì dừng, báo nguyên văn dòng lỗi cho người dùng, không tự đổi cách cài.
- Chưa chuyển sang API cho tới bước A6. Cài lúc đang dùng tài khoản claude.ai.
- **Máy Windows**: đọc [WINDOWS.md](WINDOWS.md) trước. Mọi lệnh `python3` dưới đây thay bằng `python`; bước nào khác thì làm theo bảng trong WINDOWS.md mục 2. Làm bước A0 trước A1.

## Phần A: claude-nguon (chuyển nguồn)

| Bước | Việc | Lệnh | Đạt khi |
|---|---|---|---|
| A0 (chỉ Windows) | Cài phần mềm còn thiếu | Kiểm từng cái: `python --version`, `node -v`, `Test-Path "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"` (chạy qua `powershell -NoProfile -Command`), và IDE: `code --version` hoặc `antigravity --version` hoặc `cursor --version`. Báo người danh sách thiếu sẽ cài, rồi cài từng cái còn thiếu bằng `winget install --id <ID> -e --silent --accept-package-agreements --accept-source-agreements`. ID: `Python.Python.3.12`, `OpenJS.NodeJS.LTS`, `Google.Chrome`; IDE chỉ cài khi chưa có IDE nào, dùng `Microsoft.VisualStudioCode`. Windows hỏi quyền quản trị thì nhắc người bấm Yes. Có cài thêm gì thì **DỪNG**: "Đóng Claude Code và PowerShell, mở lại trong thư mục repo, rồi nói: cài tiếp repo này theo CAI-DAT-CHO-CLAUDE.md" (để nhận PATH mới) | Mở lại, mọi lệnh kiểm của A0 đều chạy được. Gõ `python` mà mở Microsoft Store thì xem WINDOWS.md mục 4 |
| A1 | Kiểm máy | `python3 --version` (Windows: `python --version`), `claude --version` | Python từ 3.9, có Claude Code |
| A2 | Đặt lệnh và tạo file key mẫu | `python3 claude-nguon/claude_nguon.py cai` (Windows: `python claude-nguon/claude_nguon.py cai`) | In "Đã đặt lệnh"; có file `~/.claude/secrets/claude-cong-ty.env`. Nếu báo `~/.local/bin` chưa có trong PATH thì thêm dòng nó in ra vào `~/.bashrc` (hoặc `~/.zshrc`); Windows: chạy dòng PowerShell nó in ra, rồi mở lại terminal và IDE |
| A3 | Điền key | **DỪNG**: "Mở file ~/.claude/secrets/claude-cong-ty.env, điền ANTHROPIC_API_KEY (key của riêng bạn) và ANTHROPIC_BASE_URL (địa chỉ cổng API; dùng thẳng Anthropic thì để trống), lưu lại rồi báo xong." | Người báo xong |
| A4 | Thử cổng | `claude-nguon kiem` | In "Cổng DÙNG ĐƯỢC" và danh sách model. Nếu tên model trên cổng khác `claude-pro`, `claude-balance`, `claude-fast` thì **DỪNG**: nhờ người sửa các dòng `MODEL_…` trong file key theo danh sách vừa in |
| A5 | Cài extension nút bấm (nếu người dùng IDE) | Tìm lệnh CLI của IDE đang dùng: `code`, `antigravity`, `cursor`, hoặc `~/.local/share/antigravity-ide/bin/antigravity-ide`. Chạy `<lệnh> --install-extension claude-nguon-ext/claude-nguon-0.2.1.vsix`. Không thấy lệnh nào thì **DỪNG**: "Trong IDE bấm Ctrl+Shift+P → Extensions: Install from VSIX… → chọn file claude-nguon-ext/claude-nguon-0.2.1.vsix." | `<lệnh> --list-extensions` có `claude-nguon.claude-nguon`. Báo người: "Ctrl+Shift+P → Developer: Reload Window; nút Claude: Tài khoản hiện ở thanh trạng thái dưới cùng." |
| A6 | Báo cách dùng | Không chạy lệnh đổi nguồn thay người | Báo người: "Muốn chạy bằng API: bấm nút Claude ở thanh trạng thái → Chuyển nguồn và tải lại. Không có IDE thì `claude-nguon api`, rồi tải lại cửa sổ (IDE: Developer: Reload Window; terminal: thoát rồi `claude --resume`). Về tài khoản: `claude-nguon tk`." |

## Phần B: mcp-trinh-duyet (trình duyệt khi chạy bằng API)

Làm đúng theo [mcp-trinh-duyet/CAI-DAT-CHO-CLAUDE.md](mcp-trinh-duyet/CAI-DAT-CHO-CLAUDE.md), chạy trong thư mục `mcp-trinh-duyet/`. Tóm tắt các bước người phải tự làm:

1. Cài tiện ích Chrome **Playwright Extension**: https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm → Add to Chrome.
2. Chọn mức quyền cho Claude: chỉ xem và bấm, gõ (`--thao-tac`) hay thêm chạy JavaScript và tải file lên (`--day-du`).
3. Lưu mã kết nối tiện ích: chạy `node mcp-trinh-duyet/bin/trinh-duyet.mjs ma-tien-ich` trong terminal thật, chép dòng `PLAYWRIGHT_MCP_EXTENSION_TOKEN=…` ở trang Chrome vừa mở, dán vào terminal. Có mã thì mỗi phiên không phải bấm Allow nữa.

Bước 8 của file đó (key cho lệnh `chay`) chỉ làm khi người muốn chạy việc trình duyệt nền.

## Phần C: kiểm cuối

| Kiểm | Lệnh | Đạt khi |
|---|---|---|
| Lệnh chuyển nguồn | `claude-nguon` | In nguồn hiện tại (tài khoản) |
| Nút IDE | Nhìn thanh trạng thái sau khi Reload Window | Có nút Claude: Tài khoản |
| MCP trình duyệt | `claude mcp list` | Có dòng `trinh-duyet` |
| Tiện ích và mã | `node mcp-trinh-duyet/bin/trinh-duyet.mjs kiem` | `Tiện ích Chrome: có`, `Mã kết nối tiện ích: có` |
| Test (tùy chọn) | `cd claude-nguon && python3 -m pytest -q` (cần pytest); `cd mcp-trinh-duyet && npm test` | Không lỗi |

Báo người dùng: "Đã cài xong. Thử: bấm nút Claude ở thanh trạng thái → Chuyển nguồn và tải lại (hoặc chạy `claude-nguon api`), tải lại cửa sổ, rồi bảo Claude dùng trình duyệt mở example.com và cho biết tiêu đề trang. Muốn quay về tài khoản: `claude-nguon tk`."

## Gỡ cài đặt
1. `claude-nguon tk` (về tài khoản trước khi xóa gì).
2. `claude mcp remove -s user trinh-duyet`; gỡ extension: `<lệnh IDE> --uninstall-extension claude-nguon.claude-nguon`.
3. Xóa `~/.local/bin/claude-nguon`, file `~/.claude/secrets/claude-cong-ty.env`, thư mục `~/.mcp-trinh-duyet` (nếu không cần nữa) và thư mục repo.
4. Trong `~/.claude/CLAUDE.md`, xóa khối giữa hai dòng `<!-- trinh-duyet:bat-dau -->` và `<!-- trinh-duyet:het -->` nếu có.
