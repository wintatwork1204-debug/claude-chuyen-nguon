# Cài trên Windows: lưu ý thêm

Đọc file này trước nếu máy chạy Windows 10/11. Các bước cài vẫn theo [CAI-DAT-CHO-CLAUDE.md](CAI-DAT-CHO-CLAUDE.md); file này ghi chỗ khác.

Bản Windows mới thử bằng test giả lập trên Linux, chưa chạy trên máy Windows thật. Bước nào lỗi thì Claude dừng và báo nguyên văn dòng lỗi.

## 1. Người chỉ cần làm 3 việc

Mở PowerShell, chạy lần lượt:

```
winget install --id Git.Git -e
irm https://claude.ai/install.ps1 | iex
```

Đóng PowerShell, mở lại, rồi tải repo:

```
git clone https://github.com/wintatwork1204-debug/claude-chuyen-nguon.git $env:USERPROFILE\claude-chuyen-nguon
cd $env:USERPROFILE\claude-chuyen-nguon
claude
```

Trong Claude Code, nói: **"cài repo này theo CAI-DAT-CHO-CLAUDE.md"**. Claude tự cài Python, Node, Chrome và phần còn lại (bước A0 trong CAI-DAT-CHO-CLAUDE.md).

- Git for Windows là bắt buộc: Claude Code trên Windows chạy lệnh qua Git Bash, và cần git để tải repo.
- Dùng Claude Code bản native (lệnh `irm` ở trên), không cài qua npm: bản npm chỉ có `claude.cmd`, lệnh `cai` của trinh-duyet gọi `claude` trực tiếp có thể báo không thấy.
- Khi Windows hiện hộp hỏi quyền quản trị (UAC) trong lúc Claude cài thì người bấm Yes.

## 2. Khác biệt khi Claude cài (CAI-DAT-CHO-CLAUDE.md)

| Bước | Trên Windows |
|---|---|
| A1, A2 | Dùng `python` thay `python3`: `python claude-nguon/claude_nguon.py cai`. Lệnh tạo `%USERPROFILE%\.local\bin\claude-nguon.cmd` và file `%USERPROFILE%\.claude\claude-nguon-lenh.json` (cho extension biết gọi python nào). |
| A2 PATH | Nếu lệnh báo thư mục `.local\bin` chưa có trong PATH, nó in sẵn một dòng PowerShell để thêm. Chạy dòng đó rồi mở lại terminal và IDE. Chưa thêm PATH thì gọi `python claude-nguon/claude_nguon.py <lệnh>` thay `claude-nguon <lệnh>`. |
| A3 | File key: `%USERPROFILE%\.claude\secrets\claude-cong-ty.env`. Mở bằng Notepad, lưu dạng UTF-8. |
| A5 | Lệnh cài extension: `code`, `cursor`, hoặc `antigravity`. Không thấy thì cài bằng tay: Ctrl+Shift+P → "Extensions: Install from VSIX…" → `claude-nguon-ext\claude-nguon-0.2.1.vsix`. |
| B (trinh-duyet) bước 1 | Kiểm Chrome: `& "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --version` (hoặc mở chrome://version). Công cụ tự tìm Chrome ở Program Files. |
| B bước 3 | Bỏ `chmod`; chỉ cần `mkdir -p ~/.mcp-trinh-duyet` (Git Bash) hoặc `mkdir $env:USERPROFILE\.mcp-trinh-duyet` (PowerShell). Windows không kiểm quyền file kiểu Linux. |
| B bước 6 (`ma-tien-ich`) | Chạy trong **PowerShell hoặc Windows Terminal**, không chạy trong Git Bash (cửa sổ mintty không giấu chữ khi dán được). |
| B bước 8 | `copy key.env.example $env:USERPROFILE\.mcp-trinh-duyet\key.env` |

## 3. Dùng

- Nút **Claude: Tài khoản / Claude: API** ở thanh trạng thái IDE: bấm → "Chuyển nguồn và tải lại".
- Hoặc `claude-nguon api` / `claude-nguon tk` trong PowerShell, rồi Ctrl+Shift+P → Developer: Reload Window.

## 4. Lỗi hay gặp trên Windows

| Hiện tượng | Cách xử lý |
|---|---|
| Gõ `python` mở Microsoft Store | Python chưa vào PATH. Cài lại Python và tích "Add to PATH", hoặc tắt "App execution aliases" cho python trong Settings → Apps → Advanced app settings |
| `claude-nguon` không nhận | Chưa thêm `%USERPROFILE%\.local\bin` vào PATH, hoặc chưa mở lại terminal |
| Nút báo "Không thấy lệnh claude-nguon" | Chạy lại `python claude-nguon/claude_nguon.py cai` để ghi `claude-nguon-lenh.json`, rồi Reload Window |
| Chữ tiếng Việt lỗi trong cửa sổ lệnh | Dùng Windows Terminal; công cụ đã tự in UTF-8 |
| `Your apiKeyHelper script is failing` sau khi đổi bản Python hoặc dời repo | `claude-nguon tk`, chạy lại `cai`, rồi `claude-nguon api` |
| Công ty chặn script hoặc phần mềm diệt virus chặn | Nhờ quản trị cho phép `python.exe`, `node.exe` chạy từ thư mục repo |
