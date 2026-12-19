# Chuyển Claude Code giữa tài khoản claude.ai và API công ty

Công cụ này đổi nguồn chạy của Claude Code bằng một lệnh. Dùng khi gói Claude trả phí hết hạn hoặc hết hạn mức, và cần chạy tiếp bằng API.

## Cần có
- Claude Code (terminal hoặc extension trong IDE), Python 3.9 trở lên.
- Key API **của riêng bạn** và địa chỉ cổng API. Hỏi người quản lý cổng. Không dùng chung key của người khác.
- Đã thử trên Linux (Ubuntu) ngày 14/12/2026. Chưa thử trên macOS và Windows.

## Cài (một lần)
1. Chép thư mục này vào một chỗ cố định. Cấu hình trỏ tới đường dẫn đó, nên về sau không di chuyển khi đang ở chế độ API.
2. Chạy `python3 claude_nguon.py cai`. Lệnh tạo file key mẫu và đặt lệnh `claude-nguon`.
3. Mở `~/.claude/secrets/claude-cong-ty.env`, điền `ANTHROPIC_API_KEY` và `ANTHROPIC_BASE_URL`.
4. Chạy `claude-nguon kiem`. Thấy "Cổng DÙNG ĐƯỢC" là xong.
5. Nếu cổng có tên model khác mặc định, sửa các dòng `MODEL_…` trong file key theo danh sách mà lệnh `kiem` in ra.

## Dùng
| Lệnh | Việc |
|---|---|
| `claude-nguon api` | Chuyển sang API |
| `claude-nguon tk` | Chuyển về tài khoản claude.ai |
| `claude-nguon` | Xem đang dùng nguồn nào |
| `claude-nguon kiem` | Thử cổng, liệt kê model, không đổi gì |

Sau khi chuyển, tải lại phiên đang mở:
- IDE: `Ctrl+Shift+P` → `Developer: Reload Window`.
- Terminal: thoát rồi chạy `claude --resume`.

Phiên cũ mở tiếp được ở nguồn mới. Đăng nhập tài khoản không bị xóa khi chuyển sang API.

## Cơ chế
Lệnh `api` thử gọi cổng trước. Nếu gọi được thì ghi 2 nhóm mục vào `~/.claude/settings.json`:

| Mục | Tác dụng |
|---|---|
| `apiKeyHelper` | Lệnh để Claude Code tự lấy key mỗi khi cần. Mục này được ưu tiên hơn đăng nhập tài khoản |
| `env.ANTHROPIC_BASE_URL` | Nơi gửi yêu cầu: cổng công ty |
| `env.ANTHROPIC_DEFAULT_OPUS_MODEL`, `…_SONNET_…`, `…_HAIKU_…`, `…_FABLE_…` | Chọn `opus` trong Claude Code thì gọi model nào trên cổng |

Lệnh `tk` xóa đúng các mục này. Nếu `model` đang là tên riêng của cổng (ví dụ `claude-balance`) thì `tk` đặt lại về `opus`, vì tài khoản không có model đó. Các cấu hình khác giữ nguyên. Trước mỗi lần ghi, bản cũ được lưu ở `settings.json.truoc-doi-nguon`.

Đuôi `[1m]` trong tên model báo cho Claude Code rằng model nhận ngữ cảnh 1 triệu token. Thiếu đuôi này, Claude Code coi model tên lạ là 200 nghìn token. Chỉ để `[1m]` khi cổng thật sự nhận được.

## An toàn
- Key chỉ nằm trong file key (quyền 600). Key không vào `settings.json` và không in ra màn hình.
- Không đưa file key vào git, không gửi kèm khi chuyển công cụ này cho người khác.
- Đã kiểm bằng máy chủ giả: khi ở chế độ API, token tài khoản claude.ai không được gửi tới cổng.
- Muốn cấm một thư mục dùng API: ghi đường dẫn vào `~/.claude/repo-ca-nhan.txt`, mỗi dòng một thư mục. Claude ở thư mục đó sẽ báo lỗi xác thực khi đang ở chế độ API.

## Khác biệt khi chạy bằng API
- Chất lượng theo model thật trên cổng, không theo tên `opus` hay `sonnet` đang chọn.
- Chi phí tính theo lượng dùng, vào key của bạn.
- Cổng ở mạng nội bộ thì cần mạng công ty hoặc VPN.
- Connector claude.ai và lịch chạy trên cloud cần đăng nhập tài khoản nên không dùng được. Claude in Chrome và artifact: chưa thử.

## Lỗi thường gặp
| Hiện tượng | Cách xử lý |
|---|---|
| `KHÔNG ĐỔI. không kết nối được` | Kiểm mạng công ty hoặc VPN, rồi kiểm `ANTHROPIC_BASE_URL` |
| `lỗi HTTP 401` | Key sai hoặc hết hạn |
| `lỗi HTTP 404` | Sai địa chỉ cổng hoặc tên model |
| Đã chuyển mà phiên vẫn chạy nguồn cũ | Tải lại cửa sổ IDE. Vẫn vậy thì kiểm biến `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN` trong `~/.bashrc`: chúng được ưu tiên hơn |
| `Your apiKeyHelper script is failing` | Chạy `claude-nguon` để xem cảnh báo, rồi `claude-nguon tk`. Thường do thư mục công cụ bị dời khi đang ở chế độ API |
| Đang ở chế độ API mà cổng hỏng | `claude-nguon tk` |
| Không chạy được `claude-nguon` | Gọi thẳng `python3 <thư mục>/claude_nguon.py tk`, hoặc chép `settings.json.truoc-doi-nguon` đè lên `settings.json` |

## Gỡ
Chạy `claude-nguon tk`, rồi xóa `~/.local/bin/claude-nguon`, file key và thư mục này.

## Kiểm sau khi sửa mã
`python3 -m pytest -q` (cần `pip install pytest`). Test không gọi mạng ngoài và không đọc key thật.
