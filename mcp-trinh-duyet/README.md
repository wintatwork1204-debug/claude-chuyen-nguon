# mcp-trinh-duyet

Cho Claude Code chạy bằng **API key** điều khiển Chrome: mở trang, đọc, chụp ảnh, đo chữ lòi khung, bấm và gõ khi được phép. Không cần đăng nhập claude.ai như Claude in Chrome.

Bên dưới là [Playwright MCP](https://github.com/microsoft/playwright-mcp) của Microsoft (ghim phiên bản), bọc thêm một lớp giới hạn công cụ và trang web.

## Cài

Cài trên máy mới: làm theo [CAI-DAT.md](CAI-DAT.md). Cần Node 20.3 trở lên, Google Chrome và Claude Code. Đã thử trên Linux; macOS và Windows chưa thử. Trên Windows công cụ không kiểm được quyền đọc của file key, nên để file trong thư mục cá nhân.

```bash
npm ci
node bin/trinh-duyet.mjs kiem
```

Nhờ Claude cài: mở Claude Code trong thư mục repo và nói "cài repo này". Claude làm theo [CAI-DAT-CHO-CLAUDE.md](CAI-DAT-CHO-CLAUDE.md), chỉ dừng ở các bước người phải tự làm (cài tiện ích Chrome, điền key).

Dùng trong Claude Code (lệnh `cai`) thì không cần key riêng: công cụ chạy trong phiên Claude Code của bạn. Key chỉ cần cho lệnh `chay` và `phien`. Khi đó chép [key.env.example](key.env.example) thành `~/.mcp-trinh-duyet/key.env`, chạy `chmod 600`, rồi tự điền:

```
ANTHROPIC_API_KEY=<key của bạn>
ANTHROPIC_BASE_URL=<địa chỉ API công ty>
```

Muốn để file key ở chỗ khác thì đặt biến `TRINH_DUYET_FILE_KEY`.

## Hai kiểu trình duyệt

| | Chrome thật (`--that`) | Chrome riêng (mặc định) |
|---|---|---|
| Giống Claude in Chrome | Có: dùng Chrome bạn đang mở và tài khoản đã đăng nhập, gom việc vào một nhóm tab riêng | Không: hồ sơ trắng hoặc hồ sơ riêng |
| Giới hạn trang | Hỏi phép ngay trong khung chat khi vào trang mới | Chỉ trang trong `--mien` |
| Hợp với | Làm việc cùng agent, nhìn nó thao tác | Việc chạy nền, chạy song song, kiểm thử tự động |

### Dùng Chrome thật

Cài một lần, mọi phiên Claude Code trên máy (terminal, VS Code, Antigravity) đều dùng được:

1. Cài tiện ích [Playwright Extension](https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm) của Microsoft.
2. Chạy `node bin/trinh-duyet.mjs cai --that --day-du` trong terminal. Lệnh này nối công cụ vào Claude Code, hỏi mã tiện ích (dán một lần là hết trang Allow), và ghi vào `~/.claude/CLAUDE.md` một khối luật để mọi repo trên máy biết dùng công cụ này thay Claude in Chrome khi chạy bằng API key (chạy lại không nhân đôi; ghi riêng: `ghi-luat`). Chỉ muốn xem, bấm và gõ thì thay `--day-du` bằng `--thao-tac`.
3. Mở phiên Claude Code mới và giao việc bằng lời thường, ví dụ "dùng trình duyệt mở example.com rồi tóm tắt". Khung chat hỏi phép cho trang đó trước: chọn phạm vi rồi gửi. Sau đó Chrome mở trang của tiện ích: bấm **Allow** trong 90 giây, trang cần mở hiện ra ngay. Nếu Chrome đứng ở tab trắng thì quay lại khung chat, có câu hỏi đang chờ bạn.

Chỉ dùng thử một phiên, không cài: `node bin/trinh-duyet.mjs phien --that --thao-tac`.

**Cho phép theo trang.** Khi agent cần vào trang mới, khung chat hiện hộp hỏi:

| Lựa chọn | Tác dụng |
|---|---|
| Chỉ trang này, đến hết phiên | Phiên sau hỏi lại |
| Luôn cho trang này | Ghi vào `~/.mcp-trinh-duyet/trang.json`. Nhớ kèm mức quyền: đã cho xem mà phiên sau xin chạy mã thì vẫn hỏi lại. Xóa dòng trong file để bỏ phép |
| Mọi trang, đến hết phiên | Không hỏi nữa trong phiên này, trừ trang nhạy cảm |
| Từ chối | Agent dừng, sau 2 phút mới được hỏi lại |

Ngân hàng, thanh toán, thư, tin nhắn, mạng xã hội, trang đăng nhập, trang nhà nước và địa chỉ mạng nội bộ luôn được hỏi riêng, chỉ cho đến hết phiên. Danh sách nhận theo tên miền nên có thể sót; trang nào giữ thông tin riêng thì đừng chọn "Mọi trang". Không trả lời trong 5 phút thì coi như chưa cho phép. Phép cho `example.com` gồm `www.example.com`, không gồm trang con khác.

**Bớt phải bấm.**

- **Nên làm ngay khi cài:** chạy `node bin/trinh-duyet.mjs ma-tien-ich` trong terminal. Chrome tự mở trang mã của tiện ích; chép dòng `PLAYWRIGHT_MCP_EXTENSION_TOKEN=…` rồi dán vào terminal (chữ dán không hiện ra). Xong thì không còn trang Allow, và nhóm tab của agent tên "Claude API". Lệnh `cai --that` tự hỏi bước này. Trang Allow là bước kiểm của tiện ích Microsoft, bộ này không tắt được bằng cách khác.
- Claude Code còn hỏi riêng cho từng công cụ. Muốn chỉ còn hộp hỏi theo trang thì thêm `"mcp__trinh-duyet"` vào `permissions.allow` trong `~/.claude/settings.json`. Khi đó agent bấm và gõ trong trang đã cho phép mà không hỏi từng lần.

**Tab của bạn.** Agent chỉ biết có tab, không thấy tiêu đề và địa chỉ cho tới khi bạn cho phép trang đó. Agent không đóng và không mở đè lên tab của bạn; muốn nó làm trên tab bạn đang mở thì nói rõ, nó chọn tab và hộp hỏi hiện tên trang để bạn duyệt. Việc mở trong nhóm tab màu cam tên "Claude API" (chưa lưu mã tiện ích thì tên là "Playwright · Claude API (…)"). **Ở trang Allow đừng tích nhóm hay tab nào**, chỉ bấm Allow: agent sẽ làm trên tab mới. Nếu tích một nhóm của bạn thì tên nhóm giữ nguyên nhưng màu bị đổi; nếu tích tab lẻ thì tab đó bị chuyển sang nhóm của agent.

**Tab trống lúc nối và khi kết thúc.** Khi nối, tiện ích tự mở một tab trống (`about:blank`) cho agent. Trang đầu tiên agent mở sẽ dùng lại đúng tab đó, nên không còn tab trống nằm riêng. Khi phiên kết thúc (đóng Claude Code, mất kết nối, Ctrl+C, tắt terminal) mọi tab agent đã mở, kể cả tab trống chưa dùng, đều được đóng. Tab của bạn không bị đóng, kể cả tab bạn tự chọn ở trang Allow hay tab bạn tự mở trong nhóm "Claude API". Chrome không trả lời lệnh đóng trong 4 giây thì bỏ qua và ngắt kết nối. Bộ này không đóng được tab khi tiến trình bị giết cứng (`kill -9`) hay máy mất điện.

`--day-du` thêm chạy JavaScript trong trang và tải file lên web (chỉ file trong thư mục `--ra`; lệnh `cai` đặt là `~/.mcp-trinh-duyet/ra`).

So với Claude in Chrome: chưa có quay GIF, chưa có bảng chat trong Chrome. Tìm phần tử bằng cách đọc cấu trúc trang thay cho tìm bằng câu mô tả.

## Dùng

Giao một việc:

```bash
node bin/trinh-duyet.mjs chay "Mở https://example.com và cho biết tiêu đề trang" --mien example.com --model <tên model>
```

| Cờ | Tác dụng |
|---|---|
| `--mien a.com,b.com` | Bắt buộc với Chrome riêng. Trang được mở, gồm cả trang con. Với `--that`, trang nhạy cảm phải ghi đích danh |
| `--mien-phu cdn.com` | Nơi trang được tải ảnh, phông, mã; agent không mở trực tiếp |
| `--thao-tac`, `--day-du` | Cho bấm và gõ; thêm JavaScript và tải file lên. Không có cờ nào thì chỉ xem |
| `--that` | Dùng Chrome thật; `--mien` khi đó là trang cho phép sẵn |
| `--hien` | Mở cửa sổ Chrome để nhìn agent làm. Mặc định chạy ẩn |
| `--ho-so <tên>` | Dùng hồ sơ Chrome đã đăng nhập. Không có thì dùng hồ sơ trắng, xong là xóa |
| `--ra <thư mục>` | Nơi lưu ảnh và log, mặc định `ra/` |
| `--toi-da-usd 2` | Trần chi phí của lượt chạy |

Dùng Chrome riêng trong phiên Claude Code thường: lưu khối cấu hình vào `.mcp.json` của dự án.

```bash
node bin/trinh-duyet.mjs cau-hinh --mien example.com --hien > .mcp.json
```

## Trang cần đăng nhập

- **Đăng nhập thường (Google, mật khẩu):** chạy `node bin/trinh-duyet.mjs dang-nhap <tên hồ sơ> https://trang-can-vao`, tự đăng nhập trong cửa sổ hiện ra, đóng cửa sổ, rồi dùng `--ho-so <tên hồ sơ>`.
- **Trang thử có hộp hỏi mật khẩu của trình duyệt (HTTP Basic):** tự tạo `~/.mcp-trinh-duyet/cong.env`, `chmod 600`, mỗi dòng `https://stage.example.com=tên:mật khẩu`.

Một hồ sơ chỉ dùng cho một lượt chạy tại một thời điểm. Chạy song song thì dùng các hồ sơ khác nhau hoặc hồ sơ trắng.

## Giới hạn an toàn

- Công cụ ngoài danh sách cho phép đều bị khóa, gồm chạy mã trên máy và đọc cookie.
- Chrome riêng: trang ngoài `--mien` bị chặn ở hai lớp: trước khi gọi công cụ, và trong Chrome (áp cả cho chuyển hướng và bấm liên kết).
- Chrome riêng: trang chính chỉ nằm trong `--mien`; miền phụ chỉ để tải tài nguyên.
- Chrome riêng không tải file về. API key và biến gỡ lỗi không được chuyển cho trình duyệt. Mã đăng nhập trong địa chỉ trang được che.
- Chrome của agent không đi qua proxy của máy, vì proxy làm mất tác dụng lớp chặn trang.

- Chrome thật: trang chưa được phép thì agent không nhận được nội dung, kể cả khi nằm trong khung nhúng. Nhưng bấm liên kết vẫn khiến Chrome mở trang đó, như khi bạn tự bấm.

Chưa xử lý được:

- Chrome riêng: nếu Chrome hỏng trước khi khởi động xong thì file cấu hình tạm (có mật khẩu cổng) có thể còn lại trong thư mục tạm, quyền 600. Lưu ảnh trùng tên thì ghi đè ảnh cũ.
- Mã đăng nhập chỉ được che trong địa chỉ trang, không che được trong nội dung trang hay trong ảnh.
- Windows: chưa thử, và không kiểm được quyền đọc của file key.

Lớp này **không** ngăn được agent bấm nhầm trong trang đã cho phép khi có `--thao-tac`. Với hồ sơ riêng, chỉ đăng nhập tài khoản thử. Nội dung trang được gửi tới API, nên không mở trang có dữ liệu khách hàng nếu chưa được phép. `--mien "*"` tắt giới hạn trang và bị từ chối khi dùng kèm `--ho-so`.

## Phát triển

`npm test` chạy với Chrome thật và trang giả trên máy, không gọi model. Chrome riêng: `src/server.mjs`. Chrome thật: `src/that.mjs` (giao thức), `src/that-loi.mjs` (thao tác), `src/phep.mjs` (hỏi phép). Luật giới hạn ở `src/gioi-han.mjs`; đổi luật thì thêm test. Nâng `@playwright/mcp` thì chạy lại toàn bộ test.
