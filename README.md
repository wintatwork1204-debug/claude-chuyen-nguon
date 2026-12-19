# Claude Code: chuyển nhanh giữa tài khoản claude.ai và API, kèm trình duyệt cho chế độ API

Bộ này gồm ba phần:

| Thư mục | Việc |
|---|---|
| [claude-nguon/](claude-nguon/) | Lệnh `claude-nguon api` / `claude-nguon tk`: đổi nguồn chạy Claude Code giữa API key và tài khoản claude.ai bằng một lệnh. Phiên cũ mở tiếp được ở nguồn mới. |
| [claude-nguon-ext/](claude-nguon-ext/) | Extension IDE (VS Code, Antigravity, Cursor): nút **Claude: Tài khoản / Claude: API** trên thanh trạng thái, bấm là chuyển nguồn và tải lại cửa sổ, không cần gõ lệnh. |
| [mcp-trinh-duyet/](mcp-trinh-duyet/) | Khi chạy bằng API key thì Claude in Chrome không dùng được. Công cụ này cho Claude điều khiển Chrome thật của bạn qua tiện ích Playwright Extension (Chrome Web Store). |

## Cài nhanh: nhờ Claude cài

> **Máy Windows**: làm theo [WINDOWS.md](WINDOWS.md) mục 1 (người chỉ cài Git và Claude Code; Claude tự cài Python, Node, Chrome).

1. Cài trước: Claude Code, Python 3.9+, Node 20.3+, Google Chrome, git, và IDE (VS Code, Antigravity hoặc Cursor) nếu muốn có nút bấm.
2. Tải repo về một chỗ cố định (cấu hình trỏ vào đường dẫn này, về sau không dời):
   ```
   git clone https://github.com/wintatwork1204-debug/claude-chuyen-nguon.git ~/claude-chuyen-nguon
   cd ~/claude-chuyen-nguon
   ```
3. Mở Claude Code trong thư mục đó (đang dùng tài khoản claude.ai), rồi nói: **"cài repo này theo CAI-DAT-CHO-CLAUDE.md"**.

Claude tự làm mọi bước. Claude chỉ dừng ở các việc bạn phải tự làm: điền key, bấm cài tiện ích Chrome, dán mã tiện ích.

## Dùng hằng ngày

Trong IDE: bấm nút **Claude: Tài khoản** / **Claude: API** ở thanh trạng thái dưới cùng → chọn "Chuyển nguồn và tải lại". Không có IDE thì dùng lệnh:

| Lệnh | Việc |
|---|---|
| `claude-nguon api` | Chuyển sang API (thử cổng trước; gọi không được thì không đổi) |
| `claude-nguon tk` | Về tài khoản claude.ai |
| `claude-nguon` | Xem đang dùng nguồn nào |
| `claude-nguon kiem` | Thử cổng, liệt kê model, không đổi gì |

Chuyển xong thì tải lại phiên: IDE `Ctrl+Shift+P` → `Developer: Reload Window`; terminal thì thoát rồi `claude --resume`.

Khi ở chế độ API, giao việc trình duyệt bằng lời như thường ("mở example.com và cho biết tiêu đề"). Claude dùng công cụ `trinh-duyet` thay cho Claude in Chrome.

## An toàn

- Key chỉ nằm trong file của bạn (quyền 600). Key không vào `settings.json`, không in ra màn hình, không vào git.
- Mỗi người dùng key của riêng mình.
- Hướng dẫn chi tiết, cơ chế, lỗi thường gặp: [claude-nguon/HUONG-DAN.md](claude-nguon/HUONG-DAN.md), [mcp-trinh-duyet/README.md](mcp-trinh-duyet/README.md), [mcp-trinh-duyet/CAI-DAT.md](mcp-trinh-duyet/CAI-DAT.md).

Đã thử trên Linux (Ubuntu). Chưa thử trên macOS và Windows.
