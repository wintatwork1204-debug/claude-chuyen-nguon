# Cài đặt cho Claude: làm khi người dùng bảo "cài repo này"

Claude Code làm lần lượt các bước dưới. Bước ghi **DỪNG** là việc người phải tự làm: báo người dùng đúng một câu hướng dẫn, chờ họ trả lời "xong", rồi chạy lại lệnh kiểm của bước đó.

Luật trong lúc cài:
- Không hỏi, không đọc, không in key hay mã tiện ích. Không dán chúng vào lệnh. Người tự điền vào file.
- Không sửa `~/.claude/settings.json` khi người chưa đồng ý (bước 7).
- Lệnh nào báo lỗi thì dừng, báo nguyên văn dòng lỗi cho người dùng, không tự đổi cách cài.

| Bước | Việc | Lệnh | Đạt khi |
|---|---|---|---|
| 1 | Kiểm máy | `node -v`, `google-chrome --version` (macOS: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --version`), `claude --version` | Node từ 20.3, có Chrome, có Claude Code. Thiếu thì **DỪNG**: nhờ người cài theo `CAI-DAT.md` dòng 1–3 |
| 2 | Cài thư viện | `npm ci` rồi `npm test` | `npm test` báo `fail 0` |
| 3 | Tạo thư mục cấu hình | `mkdir -p ~/.mcp-trinh-duyet && chmod 700 ~/.mcp-trinh-duyet` | Thư mục có |
| 4 | Cài tiện ích Chrome | **DỪNG**: "Mở https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm, bấm Add to Chrome rồi Add extension." | `node bin/trinh-duyet.mjs kiem` báo `Tiện ích Chrome: có` |
| 5 | Nối vào Claude Code và dặn mọi repo | Hỏi người chọn quyền: chỉ xem và bấm, gõ (`--thao-tac`) hay thêm chạy JavaScript và tải file lên (`--day-du`). Rồi chạy `node bin/trinh-duyet.mjs cai --that <quyền đã chọn>` | `claude mcp list` có dòng `trinh-duyet`; `~/.claude/CLAUDE.md` có khối `trinh-duyet:bat-dau` (lệnh `cai` tự ghi, để mọi repo trên máy biết dùng công cụ này thay Claude in Chrome) |
| 6 | Lưu mã kết nối tiện ích (nên làm: thiếu mã thì mỗi phiên Chrome bắt bấm Allow thêm một lần, và nhóm tab không đặt được tên "Claude API") | **DỪNG**: "Mở terminal, chạy `node <thư mục repo>/bin/trinh-duyet.mjs ma-tien-ich`. Chrome tự mở trang mã của tiện ích; chép dòng PLAYWRIGHT_MCP_EXTENSION_TOKEN=… rồi dán vào terminal." Lệnh cần terminal thật vì giấu chữ khi dán | `kiem` báo `Mã kết nối tiện ích: có` |
| 7 | Bớt hỏi từng công cụ (tùy chọn) | Hỏi người. Đồng ý thì thêm `"mcp__trinh-duyet"` vào mảng `permissions.allow` của `~/.claude/settings.json`, giữ nguyên mọi dòng khác | Mục đó có trong file |
| 8 | Key cho lệnh `chay` (tùy chọn) | Chỉ khi người muốn giao việc chạy nền bằng `chay`. `cp -n key.env.example ~/.mcp-trinh-duyet/key.env && chmod 600 ~/.mcp-trinh-duyet/key.env`, rồi **DỪNG**: "Điền ANTHROPIC_API_KEY và ANTHROPIC_BASE_URL vào file ~/.mcp-trinh-duyet/key.env." | `kiem` báo `Key API: có` |
| 9 | Báo xong | Báo người: "Mở một phiên Claude Code mới, rồi giao việc bằng lời, ví dụ: dùng trình duyệt mở example.com và cho biết tiêu đề trang." | Người thấy hộp hỏi phép trong khung chat, rồi trang Allow trên Chrome |

Gỡ cài đặt: `claude mcp remove -s user trinh-duyet`. Thư mục `~/.mcp-trinh-duyet` giữ file key, phép trang và ảnh chụp; xóa hay giữ do người quyết.
