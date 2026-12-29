"""Genera el video: python render.py            -> ../dado-triple-promo.mp4
   Solo fotogramas:   python render.py 1,5,12 carpeta
   Usa el Chrome instalado (H.264 + AAC); no necesita ffmpeg."""
import http.server, json, os, struct, subprocess, sys, tempfile, threading, functools
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(os.path.join(here, '../../../..'))
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
got, done = {}, threading.Event()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        got[self.path] = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()
        if self.path in ('/done', '/error'): done.set()
u32 = lambda *v: struct.pack('>%dI' % len(v), *v); u16 = lambda *v: struct.pack('>%dH' % len(v), *v)
def box(t, *p): b = b''.join(p); return u32(len(b) + 8) + t + b
full = lambda t, *p, vf=0: box(t, u32(vf), *p)
MAT = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000)
def mux(m, v, a, out):
    W, Hh, FPS = m['W'], m['H'], m['FPS']; vs, as_ = m['v'], m['a']
    vdur = len(vs) * 1000 // FPS; adur = len(as_) * 1024 * 1000 // 48000
    avc1 = box(b'avc1', bytes(6), u16(1), bytes(16), u16(W, Hh), u32(0x480000, 0x480000, 0), u16(1), bytes(32), u16(24, 0xffff), box(b'avcC', bytes(m['vd'])))
    d = lambda t, b: bytes([t, len(b)]) + b
    es = d(3, u16(2) + b'\0' + d(4, b'\x40\x15' + bytes(3) + u32(160000, 160000) + d(5, bytes(m['ad']))) + d(6, b'\x02'))
    mp4a = box(b'mp4a', bytes(6), u16(1), bytes(8), u16(2, 16, 0, 0), u32(48000 << 16), full(b'esds', es))
    # bloques intercalados de medio segundo
    nv, na = FPS // 2, 24; ch = max(-(-len(vs) // nv), -(-len(as_) // na))
    def build(base):
        data, off, iv, ia, pv, pa = [], base, [], [], 0, 0
        for c in range(ch):
            for s, src, n, L, k in ((vs, v, nv, iv, 0), (as_, a, na, ia, 1)):
                g = s[c * n:(c + 1) * n]
                if not g: continue
                z = sum(q[0] for q in g); p = pa if k else pv
                data.append(src[p:p + z]); L.append((off, len(g))); off += z
                if k: pa += z
                else: pv += z
        def trak(i, dur, ts, tdur, h, name, mh, entry, s, delta, L, wh, vol):
            stsc, prev = [], None
            for j, (_, n) in enumerate(L):
                if n != prev: stsc.append(u32(j + 1, n, 1)); prev = n
            t = [full(b'stsd', u32(1), entry), full(b'stts', u32(1, len(s), delta)), full(b'stsc', u32(len(stsc)), *stsc),
                 full(b'stsz', u32(0, len(s)), u32(*[q[0] for q in s])), full(b'stco', u32(len(L)), u32(*[o for o, _ in L]))]
            if not vol:
                keys = [j + 1 for j, q in enumerate(s) if q[1]]; t.append(full(b'stss', u32(len(keys)), u32(*keys)))
            return box(b'trak', full(b'tkhd', u32(0, 0, i, 0, dur, 0, 0), u16(0, 0, vol, 0), MAT, u32(*wh), vf=3),
                box(b'mdia', full(b'mdhd', u32(0, 0, ts, tdur), u16(0x55c4, 0)), full(b'hdlr', u32(0), h, bytes(12), name),
                    box(b'minf', mh, box(b'dinf', full(b'dref', u32(1), full(b'url ', vf=1))), box(b'stbl', *t))))
        moov = box(b'moov', full(b'mvhd', u32(0, 0, 1000, max(vdur, adur), 0x10000), u16(0x100, 0), bytes(8), MAT, bytes(24), u32(3)),
            trak(1, vdur, FPS * 512, len(vs) * 512, b'vide', b'Video\0', full(b'vmhd', bytes(8), vf=1), avc1, vs, 512, iv, (W << 16, Hh << 16), 0),
            trak(2, adur, 48000, len(as_) * 1024, b'soun', b'Audio\0', full(b'smhd', bytes(4)), mp4a, as_, 1024, ia, (0, 0), 0x100))
        return moov, b''.join(data)
    ftyp = box(b'ftyp', b'isom', u32(512), b'isomiso2avc1mp41')
    n = len(build(0)[0]); moov, data = build(len(ftyp) + n + 8)
    with open(out, 'wb') as f: f.write(ftyp + moov + u32(len(data) + 8) + b'mdat' + data)
shots = sys.argv[1] if len(sys.argv) > 1 else None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_port}/docs/play-store/video/fuente/video.html?' + (f'shots={shots}' if shots else 'render=1')
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
    p = subprocess.Popen([CHROME, '--headless=new', f'--user-data-dir={prof}', '--no-first-run', '--window-size=1080,1920', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ok = done.wait(560); p.terminate(); p.wait()
if not ok or '/error' in got: sys.exit('Error: ' + got.get('/error', b'tiempo agotado').decode())
if shots:
    os.makedirs(sys.argv[2], exist_ok=True)
    for k, b in got.items():
        if k.startswith('/shot/'): open(os.path.join(sys.argv[2], k[6:] + '.jpg'), 'wb').write(b)
else:
    m = json.loads(got['/meta']); out = os.path.join(here, '..', 'dado-triple-promo.mp4'); mux(m, got['/v'], got['/a'], out)
    print('OK', os.path.getsize(out) / 1e6, 'MB', len(m['v']) / m['FPS'], 's; pico', m['peak'], 'rms', m['rms'])
