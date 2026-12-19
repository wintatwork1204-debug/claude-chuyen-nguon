#!/usr/bin/env python3
"""Chuyển nguồn Claude Code giữa tài khoản claude.ai và API công ty.
  claude-nguon          xem đang dùng nguồn nào
  claude-nguon api      chuyển sang API (thử cổng trước, không gọi được thì không đổi)
  claude-nguon tk       chuyển về tài khoản claude.ai
  claude-nguon kiem     thử cổng và liệt kê model, không đổi gì
  claude-nguon cai      cài lần đầu: tạo file key mẫu và đặt lệnh claude-nguon
Hướng dẫn: HUONG-DAN.md cùng thư mục. Không lệnh nào in key."""
import json, os, re, shlex, shutil, sys, tempfile, time, urllib.error, urllib.request
NHA = os.path.join(os.path.expanduser('~'), '.claude')
S = os.environ.get('CLAUDE_NGUON_SETTINGS') or os.path.join(NHA, 'settings.json')
F = os.environ.get('CLAUDE_NGUON_KEY') or os.path.join(NHA, 'secrets', 'claude-cong-ty.env')
CHAN = os.environ.get('CLAUDE_NGUON_CHAN') or os.path.join(NHA, 'repo-ca-nhan.txt')
TOI = os.path.realpath(__file__)
WIN = os.name == 'nt'
def lenh_helper(win=WIN, py=sys.executable, toi=TOI):
    """Windows: không có python3 chắc chắn, nên ghi đường dẫn đầy đủ của python.exe; dùng dấu / để Git Bash và cmd đều hiểu."""
    if win: return f'"{py.replace(chr(92), "/")}" "{toi.replace(chr(92), "/")}" khoa-cho-cli'
    return f'python3 "{toi}" khoa-cho-cli'
HELPER = lenh_helper()
LENH = os.path.join(NHA, 'claude-nguon-lenh.json')  # để extension IDE biết gọi python nào, file nào (cần trên Windows)
# [1m]: báo CLI cửa sổ ngữ cảnh 1 triệu token. Model tên lạ mà thiếu hậu tố này thì CLI coi là 200 nghìn.
MODEL = {'OPUS': 'claude-pro[1m]', 'FABLE': 'claude-pro[1m]', 'SONNET': 'claude-balance[1m]', 'HAIKU': 'claude-fast'}
BIEN = {k: f'ANTHROPIC_DEFAULT_{k}_MODEL' for k in MODEL}
MAU = '''# Key API của riêng bạn. Không gửi file này cho ai, không đưa vào git.
ANTHROPIC_API_KEY=
# Địa chỉ cổng API, hỏi người quản lý cổng. Bỏ trống nếu dùng thẳng api.anthropic.com
ANTHROPIC_BASE_URL=
# Tên model trên cổng (xem bằng: claude-nguon kiem). Bỏ dấu # để đổi. Thêm [1m] nếu model nhận ngữ cảnh 1 triệu token.
#MODEL_OPUS=claude-pro[1m]
#MODEL_FABLE=claude-pro[1m]
#MODEL_SONNET=claude-balance[1m]
#MODEL_HAIKU=claude-fast
'''
def bien(ten):
    v = ''
    try:
        for l in open(F, encoding='utf-8'):
            if l.startswith(ten + '='): v = l.split('=', 1)[1].strip().strip('"\'')
    except OSError: pass
    return v
def khoa(): return bien('ANTHROPIC_AUTH_TOKEN') or bien('ANTHROPIC_API_KEY')
def dia_chi():
    b = (bien('ANTHROPIC_BASE_URL') or 'https://api.anthropic.com').rstrip('/')
    return b[:-3] if b.endswith('/v1') else b
def model(k): return bien('MODEL_' + k) or MODEL[k]
def doc():
    try: return json.load(open(S, encoding='utf-8'))
    except FileNotFoundError: return {}
def la_api(d):
    """Helper do công cụ này đặt; 'claude-khoa-cty' là tên dùng ở bản đầu tiên."""
    h = d.get('apiKeyHelper') or ''; return 'khoa-cho-cli' in h or 'claude-khoa-cty' in h
def file_mat(d):
    """File mà apiKeyHelper cần chạy nhưng không còn. Chỉ xét chương trình và script đứng ngay sau bash, python…, không đoán các tham số khác."""
    try: t = shlex.split(d.get('apiKeyHelper') or '')
    except ValueError: return ''
    n = 2 if t and re.fullmatch(r'((ba|z|da)?sh|python[\d.]*|py|node)(\.exe)?', os.path.basename(t[0]).lower()) else 1
    for x in (os.path.expanduser(os.path.expandvars(x)) for x in t[:n]):
        if os.path.isabs(x) and not os.path.exists(x): return x
    return ''
def model_rieng(ten):
    """Tên model chỉ cổng có, tài khoản claude.ai không có."""
    g = lambda x: str(x or '').replace('[1m]', '')
    return g(ten) in {'claude-pro', 'claude-balance', 'claude-fast', *(g(model(k)) for k in MODEL)} and not re.match(r'claude-(opus|sonnet|haiku|fable)-', g(ten))
def ghi(d):
    os.makedirs(os.path.dirname(S), exist_ok=True); quyen = 0o600
    if os.path.exists(S): shutil.copy2(S, S + '.truoc-doi-nguon'); quyen = os.stat(S).st_mode & 0o777
    fd, t = tempfile.mkstemp(dir=os.path.dirname(S))
    with os.fdopen(fd, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=2); f.write('\n')
    os.chmod(t, quyen); os.replace(t, S)
def goi(duong, body=None):
    k = khoa()
    r = urllib.request.Request(dia_chi() + duong, data=json.dumps(body).encode() if body else None,
        headers={'content-type': 'application/json', 'anthropic-version': '2023-06-01', 'x-api-key': k, 'authorization': 'Bearer ' + k})
    with urllib.request.urlopen(r, timeout=30) as x: return json.load(x)
def thu():
    if not khoa(): return False, f'chưa có key trong {F}'
    t = time.time(); m = model('OPUS').replace('[1m]', '')
    try:
        ok = 'content' in goi('/v1/messages', {'model': m, 'max_tokens': 16, 'messages': [{'role': 'user', 'content': 'ok?'}]})
        return ok, f'{m} trả lời sau {time.time()-t:.1f} giây' if ok else 'trả lời lạ'
    except urllib.error.HTTPError as e: return False, f'lỗi HTTP {e.code} với model {m}' + {401: ' (key sai hoặc hết hạn)', 404: ' (sai địa chỉ hoặc tên model)'}.get(e.code, '')
    except Exception as e: return False, f'không kết nối được ({type(e).__name__}); nếu cổng ở mạng nội bộ thì kiểm mạng công ty hoặc VPN'
def bat(d):
    d['apiKeyHelper'] = HELPER
    d['env'] = {**d.get('env', {}), 'ANTHROPIC_BASE_URL': dia_chi(), **{BIEN[k]: model(k) for k in MODEL}}
    return d
def tat(d):
    if la_api(d) or file_mat(d):
        del d['apiKeyHelper']
        e = {k: v for k, v in d.get('env', {}).items() if k != 'ANTHROPIC_BASE_URL' and k not in BIEN.values()}
        if e: d['env'] = e
        else: d.pop('env', None)
    if model_rieng(d.get('model')): d['model'] = 'opus'
    return d
def bi_chan(cwd):
    try: L = [l.split('#')[0].strip() for l in open(CHAN, encoding='utf-8')]
    except OSError: return False
    n = lambda x: os.path.normcase(os.path.realpath(x))
    c = n(cwd)
    return any(c == r or c.startswith(r + os.sep) for r in (n(os.path.expanduser(x)) for x in L if x))
def khoa_cho_cli():
    """Claude Code tự gọi (apiKeyHelper). Luôn trả một chuỗi: thiếu key hay repo bị chặn thì trả chuỗi giả để cổng từ chối."""
    if sys.stdout.isatty(): print('Lệnh này chỉ dành cho Claude Code, không in key ra màn hình.', file=sys.stderr); return 4
    chan = bi_chan(os.environ.get('CLAUDE_PROJECT_DIR') or os.getcwd())
    sys.stdout.write('repo-nay-khong-duoc-dung-api' if chan else khoa() or 'chua-co-key'); return 0
def cai():
    if os.path.exists(F): print('Đã có file key, giữ nguyên:', F)
    else:
        os.makedirs(os.path.dirname(F), mode=0o700, exist_ok=True)
        with os.fdopen(os.open(F, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w', encoding='utf-8') as f: f.write(MAU)
        print('Đã tạo file key mẫu:', F)
    with open(LENH, 'w', encoding='utf-8') as f: json.dump({'python': sys.executable, 'script': TOI}, f, ensure_ascii=False, indent=2)
    if WIN:
        L = os.path.join(os.path.expanduser('~'), '.local', 'bin', 'claude-nguon.cmd'); os.makedirs(os.path.dirname(L), exist_ok=True)
        with open(L, 'w', encoding='utf-8', newline='\r\n') as f: f.write(f'@echo off\n"{sys.executable}" "{TOI}" %*\n')
        print('Đã đặt lệnh:', L)
        if os.path.normcase(os.path.dirname(L)) not in [os.path.normcase(x) for x in os.environ.get('PATH', '').split(os.pathsep)]:
            d = os.path.dirname(L); print(f'Thư mục {d} chưa có trong PATH. Thêm một lần bằng PowerShell:\n  [Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "User") + ";{d}", "User")\nrồi đóng hẳn và mở lại terminal, IDE.')
    else:
        L = os.path.join(os.path.expanduser('~'), '.local', 'bin', 'claude-nguon'); os.makedirs(os.path.dirname(L), exist_ok=True)
        if os.path.lexists(L) and not os.path.islink(L): print('Đã có file khác ở', L, '- không ghi đè'); return 1
        if os.path.islink(L): os.remove(L)
        os.symlink(TOI, L); os.chmod(TOI, 0o755); print('Đã đặt lệnh:', L)
        if os.path.dirname(L) not in os.environ.get('PATH', '').split(os.pathsep): print('Thư mục ~/.local/bin chưa có trong PATH: thêm vào ~/.bashrc hoặc ~/.zshrc dòng: export PATH="$HOME/.local/bin:$PATH"')
    print('Tiếp theo: điền key và địa chỉ cổng vào file trên, rồi chạy: claude-nguon kiem'); return 0
def main(a):
    lenh = a[0] if a else 'xem'
    if lenh != 'khoa-cho-cli':  # cửa sổ lệnh Windows mặc định không phải UTF-8
        for x in (sys.stdout, sys.stderr):
            try: x.reconfigure(encoding='utf-8', errors='replace')
            except Exception: pass
    if lenh == 'khoa-cho-cli': return khoa_cho_cli()
    if lenh == 'cai': return cai()
    if lenh not in ('xem', 'kiem', 'api', 'tk'): print(__doc__); return 2
    if lenh == 'kiem':
        ok, vi = thu(); print(('Cổng DÙNG ĐƯỢC: ' if ok else 'Cổng KHÔNG dùng được: ') + vi)
        if khoa():
            try: print('Model trên cổng:', ', '.join(x['id'] for x in goi('/v1/models?limit=100')['data']))
            except Exception: print('Không lấy được danh sách model.')
        return 0 if ok else 1
    d = doc(); mat = file_mat(d); khac = bool(d.get('apiKeyHelper')) and not la_api(d)
    if lenh == 'xem':
        print('Đang dùng: ' + ('API' if la_api(d) else 'apiKeyHelper khác, không do công cụ này đặt' if khac else 'tài khoản claude.ai'))
        if mat: print(f'CẢNH BÁO: apiKeyHelper trỏ tới file không còn tồn tại: {mat}\nMọi phiên Claude sẽ báo lỗi. Sửa: chạy claude-nguon tk (về tài khoản), rồi claude-nguon api nếu muốn dùng API.')
        return 1 if mat else 0
    if lenh == 'api':
        if khac: print('KHÔNG ĐỔI. settings.json đã có apiKeyHelper khác.' + (' File của nó không còn, chạy claude-nguon tk trước.' if mat else '')); return 1
        ok, vi = thu()
        if not ok: print('KHÔNG ĐỔI. ' + vi); return 1
        ghi(bat(d)); print(f'Đã chuyển sang API ({vi}).')
    elif khac and not mat: print(f'KHÔNG ĐỔI. apiKeyHelper trong {S} không do công cụ này đặt. Muốn về tài khoản thì tự xóa mục đó.'); return 1
    else:
        cu = json.dumps(d); co = bool(d.get('apiKeyHelper')); ten = d.get('model'); tat(d)
        if json.dumps(d) == cu: print('Đang dùng tài khoản claude.ai sẵn rồi.'); return 0
        ghi(d); print('Đã chuyển về tài khoản claude.ai.' if co else 'Đang dùng tài khoản claude.ai sẵn rồi.')
        if d.get('model') != ten: print(f'Đã đặt model từ {ten} về opus, vì tài khoản không có model đó.')
    print('Phiên đang mở: tải lại cửa sổ IDE (Ctrl+Shift+P > Developer: Reload Window), hoặc thoát rồi chạy claude --resume.')
    return 0
if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
