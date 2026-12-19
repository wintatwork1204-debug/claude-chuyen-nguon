"""Chạy: python3 -m pytest -q   (không gọi mạng ngoài, không đọc key thật)"""
import http.server, importlib, json, os, subprocess, sys, threading
import pytest
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
GOC = {'model': 'opus', 'hooks': {'x': []}, 'env': {'RIENG': '1'}}
class M(http.server.BaseHTTPRequestHandler):
    ma = 200
    def do_POST(self):
        self.rfile.read(int(self.headers['content-length'])); self.send_response(M.ma); self.end_headers(); self.wfile.write(b'{"content":[]}')
    def log_message(self, *a): pass
@pytest.fixture
def m(tmp_path, monkeypatch):
    s = http.server.HTTPServer(('127.0.0.1', 0), M); threading.Thread(target=s.serve_forever, daemon=True).start(); M.ma = 200
    (tmp_path / 's.json').write_text(json.dumps(GOC)); (tmp_path / 'k.env').write_text(f'ANTHROPIC_API_KEY="bi-mat"\nANTHROPIC_BASE_URL=http://127.0.0.1:{s.server_port}/v1\n')
    for k, f in (('SETTINGS', 's.json'), ('KEY', 'k.env'), ('CHAN', 'chan.txt')): monkeypatch.setenv('CLAUDE_NGUON_' + k, str(tmp_path / f))
    x = importlib.reload(importlib.import_module('claude_nguon')); yield x; s.shutdown()
def test_bat_tat_tra_ve_nguyen_ven(m, capsys):
    assert m.main(['api']) == 0; d = m.doc()
    assert m.la_api(d) and d['env']['RIENG'] == '1' and not d['env']['ANTHROPIC_BASE_URL'].endswith('/v1') and d['hooks'] == GOC['hooks']
    assert 'bi-mat' not in open(m.S).read() + capsys.readouterr().out
    assert m.main(['api']) == 0 and m.main(['tk']) == 0 and m.doc() == GOC and m.main(['tk']) == 0 and m.doc() == GOC
def test_chua_co_settings(m):
    os.remove(m.S); assert m.main(['xem']) == 0 and m.main(['api']) == 0 and m.la_api(m.doc()) and m.main(['tk']) == 0 and m.doc() == {}
def test_doi_ten_model(m):
    open(m.F, 'a').write('MODEL_OPUS=model-khac\n'); m.main(['api']); assert m.doc()['env']['ANTHROPIC_DEFAULT_OPUS_MODEL'] == 'model-khac'
@pytest.mark.parametrize('hong', ['401', 'tat', 'trong'])
def test_cong_hong_thi_khong_doi(m, hong):
    if hong == '401': M.ma = 401
    elif hong == 'tat': open(m.F, 'w').write('ANTHROPIC_API_KEY=x\nANTHROPIC_BASE_URL=http://127.0.0.1:1\n')
    else: open(m.F, 'w').write('')
    assert m.main(['api']) == 1 and m.doc() == GOC
def test_khong_dung_vao_cau_hinh_khac(m):
    k = {'apiKeyHelper': 'cai-khac', 'env': {'ANTHROPIC_BASE_URL': 'http://khac'}}
    open(m.S, 'w').write(json.dumps(k)); assert m.main(['api']) == 1 and m.main(['tk']) == 1 and m.doc() == k
CU = 'bash "/khong-co/.claude/bin/claude-khoa-cty.sh"'
def dat(m, **k): open(m.S, 'w').write(json.dumps({**GOC, **k}))
def test_helper_ban_cu(m, capsys):
    dat(m, apiKeyHelper=CU, env={**GOC['env'], 'ANTHROPIC_BASE_URL': 'http://cu', **{b: 'x' for b in m.BIEN.values()}})
    assert m.la_api(m.doc()) and m.main(['tk']) == 0 and m.doc() == GOC and 'Đã chuyển về tài khoản' in capsys.readouterr().out
    dat(m, apiKeyHelper=CU); assert m.main(['api']) == 0 and m.doc()['apiKeyHelper'] == m.HELPER
@pytest.mark.parametrize('ten,sau', [('claude-pro', 'opus'), ('claude-balance[1m]', 'opus'), ('claude-fast', 'opus'), ('rieng-cua-cong[1m]', 'opus'),
                                     ('sonnet', 'sonnet'), ('claude-sonnet-5-5', 'claude-sonnet-5-5')])
def test_tk_dat_lai_model_rieng_cua_cong(m, ten, sau):
    open(m.F, 'a').write('MODEL_OPUS=rieng-cua-cong[1m]\nMODEL_SONNET=claude-sonnet-5-5\n')
    for h in ({'apiKeyHelper': m.HELPER}, {}):   # cả khi helper đã bị gỡ tay
        dat(m, model=ten, **h); assert m.main(['tk']) == 0 and m.doc() == {**GOC, 'model': sau}
def test_helper_tro_toi_file_da_mat(m, tmp_path, capsys):
    f = tmp_path / 'co ten cach.sh'
    for h in (f'bash "{f}"', f'"{f}" a', CU, m.HELPER.replace('claude_nguon.py', 'mat.py')):
        dat(m, apiKeyHelper=h); assert m.main(['xem']) == 1; o = capsys.readouterr().out
        assert 'không còn tồn tại' in o and 'claude-nguon tk' in o
        assert m.main(['tk']) == 0 and m.doc() == GOC
    f.write_text('')
    for h in (f'bash "{f}"', m.HELPER, 'vault read /secret/khong-phai-file', 'lenh "hong'):
        capsys.readouterr(); dat(m, apiKeyHelper=h); assert m.main(['xem']) == 0 and 'không còn tồn tại' not in capsys.readouterr().out
def khoa(m, cwd): return subprocess.run(m.HELPER, shell=True, capture_output=True, text=True, env={**os.environ, 'CLAUDE_PROJECT_DIR': str(cwd)}).stdout
def test_khoa_va_repo_bi_chan(m, tmp_path):
    assert khoa(m, tmp_path / 'a') == 'bi-mat'
    open(m.CHAN, 'w').write(f'# ghi chú\n{tmp_path}/a b\n')
    assert khoa(m, tmp_path / 'a b') == khoa(m, tmp_path / 'a b/con') == 'repo-nay-khong-duoc-dung-api' and khoa(m, tmp_path / 'a b2') == 'bi-mat'
    open(m.F, 'w').write(''); assert khoa(m, tmp_path) == 'chua-co-key'
def test_cai_tren_may_moi(tmp_path):
    e = {k: v for k, v in os.environ.items() if not k.startswith('CLAUDE_NGUON')}; e['HOME'] = str(tmp_path)
    r = lambda *a: subprocess.run([sys.executable, D + '/claude_nguon.py', *a], env=e, capture_output=True, text=True)
    assert r('cai').returncode == 0 and r('cai').returncode == 0; f = tmp_path / '.claude/secrets/claude-cong-ty.env'
    assert f.stat().st_mode & 0o777 == 0o600 and (tmp_path / '.local/bin/claude-nguon').is_symlink()
    assert r('api').returncode == 1 and 'chưa có key' in r('kiem').stdout and not (tmp_path / '.claude/settings.json').exists()
    assert 'tài khoản' in subprocess.run([str(tmp_path / '.local/bin/claude-nguon')], env=e, capture_output=True, text=True).stdout
def test_helper_windows():
    import claude_nguon as c
    h = c.lenh_helper(True, 'C:\\Users\\Nguyen Van A\\Python312\\python.exe', 'C:\\Users\\Nguyen Van A\\kit\\claude_nguon.py')
    assert h == '"C:/Users/Nguyen Van A/Python312/python.exe" "C:/Users/Nguyen Van A/kit/claude_nguon.py" khoa-cho-cli' and c.la_api({'apiKeyHelper': h})
def test_cai_windows_gia_lap(tmp_path, monkeypatch):
    monkeypatch.setenv('HOME', str(tmp_path)); [monkeypatch.delenv(k, raising=False) for k in list(os.environ) if k.startswith('CLAUDE_NGUON')]
    c = importlib.reload(importlib.import_module('claude_nguon')); monkeypatch.setattr(c, 'WIN', True)
    assert c.main(['cai']) == 0
    cmd = (tmp_path / '.local/bin/claude-nguon.cmd').read_bytes().decode()
    assert cmd.startswith('@echo off\r\n') and c.TOI in cmd and cmd.rstrip().endswith('%*')
    j = json.load(open(tmp_path / '.claude/claude-nguon-lenh.json')); assert j == {'python': sys.executable, 'script': c.TOI}
    assert not (tmp_path / '.local/bin/claude-nguon').exists()
