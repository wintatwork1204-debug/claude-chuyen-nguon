# Cài trên máy mới

Nhờ Claude cài thì Claude làm theo `CAI-DAT-CHO-CLAUDE.md`. Tự cài thì làm lần lượt từ trên xuống. Mỗi lần dự án cần cài thêm thứ gì thì thêm một dòng vào bảng và nhật ký ở cuối file.

| # | Thứ cần có | Cách cài | Cách kiểm | Ai làm |
|---|---|---|---|---|
| 1 | Node 20.3 trở lên | https://nodejs.org hoặc `nvm install 22` | `node -v` | Người hoặc agent |
| 2 | Google Chrome | https://www.google.com/chrome | `google-chrome --version` | Người hoặc agent |
| 3 | Claude Code | https://code.claude.com/docs | `claude --version` | Người hoặc agent |
| 4 | Thư viện của repo (Playwright MCP, đã ghim phiên bản) | `npm ci` trong thư mục repo | `npm test` đạt hết | Agent |
| 5 | File key API `~/.mcp-trinh-duyet/key.env`, quyền 600 (chỉ cần cho `chay`, `phien`) | Chép `key.env.example`, tự điền | `node bin/trinh-duyet.mjs kiem` báo "Key API: có" | **Người**, không gửi key vào chat |
| 6 | Tiện ích Playwright Extension (chỉ cần cho `--that`) | Mở [trang tiện ích](https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm), bấm **Add to Chrome**, rồi **Add extension** | `kiem` báo "Tiện ích Chrome: có" | **Người**: Chrome không cho công cụ nào bấm trên cửa hàng tiện ích |
| 7 | Không hỏi Allow mỗi lần kết nối (nên làm) | Trong terminal: `node bin/trinh-duyet.mjs ma-tien-ich`, chép dòng mã trên trang Chrome tự mở, dán vào terminal | `kiem` báo `Mã kết nối tiện ích: có`; nhóm tab tên "Claude API" | **Người** dán mã |
| 8 | Nối vào Claude Code cho mọi phiên | `node bin/trinh-duyet.mjs cai --that --day-du`, rồi mở phiên mới | `claude mcp list` có `trinh-duyet`; `~/.claude/CLAUDE.md` có khối luật `trinh-duyet` | Người hoặc agent |
| 9 | Bỏ hỏi từng công cụ (tùy chọn) | Thêm `"mcp__trinh-duyet"` vào `permissions.allow` trong `~/.claude/settings.json` | Chỉ còn hộp hỏi theo trang | **Người**, hoặc agent khi người đã đồng ý |
| 10 | Mật khẩu cổng của trang thử (tùy chọn) | Theo README mục Trang cần đăng nhập | Mở được trang thử | **Người** |

Không cần cài trình duyệt riêng của Playwright: repo dùng Chrome có sẵn.

Cài tiện ích cho nhiều máy công ty cùng lúc: quản trị viên dùng chính sách Chrome `ExtensionInstallForcelist` với ID `mmlmfjhmonkocbjadbfplnigmagldckm`. Cách này chưa thử.

Nhiều hồ sơ Chrome: công cụ tự dùng hồ sơ có tiện ích (ưu tiên `Default`). Muốn chọn khác thì đặt `TRINH_DUYET_HO_SO_CHROME="Profile 2"`.

## Nhật ký cài

| Ngày | Đã thêm | Ghi chú |
|---|---|---|
| 14/12/2026 | `@playwright/mcp` 0.0.87 (kèm `playwright`, `playwright-core` 1.66.0-alpha-2026-12-10) | Cài trong repo, không cài toàn máy; chữ ký npm hợp lệ |
| 14/12/2026 | `playwright-core` 1.66.0-alpha-2026-12-10 ghi thành phụ thuộc trực tiếp | Cùng bản đi kèm Playwright MCP; nâng thì nâng cả hai |
| 14/12/2026 | Playwright Extension | Cần người bấm cài; thử trên Ubuntu, Chrome 157 |
| 16/12/2026 | `key.env.example`, `tien-ich.env.example`, `CAI-DAT-CHO-CLAUDE.md`, `CLAUDE.md` | File mẫu để điền key; Claude tự cài theo bảng bước |
| 16/12/2026 | Lệnh `ma-tien-ich`, `ghi-luat`; `cai` tự ghi luật vào `~/.claude/CLAUDE.md` | Dán mã một lần là hết trang Allow, nhóm tab tên "Claude API" |
