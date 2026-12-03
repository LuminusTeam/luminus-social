#!/usr/bin/env python3
"""Lokal testserver som efterliknar Vercel för vretasound.com: rena adresser (cleanUrls) och omdirigeringen från /.
AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.

  python3 tools/vss-levande/server.py public 8801          # som i drift
  python3 tools/vss-levande/server.py public 8803 1200     # levande.js svarar 1,2 s för sent (provet av ett sent skript)

Läser bara filer. Saknas en bild eller låt i utcheckningen kan VSS_CACHE peka på en katalog med samma sökvägar;
där får audio/stigen.mp3 svara för alla låtar. Lyssnar bara på 127.0.0.1.
"""
import os
import sys
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROT = os.path.abspath(sys.argv[1])
PORT = int(sys.argv[2])
# tredje argumentet: fördröjning i millisekunder för levande.js (för provet av ett sent skript)
SEN = int(sys.argv[3]) / 1000 if len(sys.argv) > 3 else 0
CACHE = os.path.abspath(os.environ.get("VSS_CACHE", os.path.join(ROT, "..", ".vss-cache")))
TYPER = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
         ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png",
         ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml"}


class H(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def hitta(self, p):
        p = p.split("?")[0].split("#")[0]
        if p.startswith("/audio/") and p.endswith(".mp3") and not os.path.isfile(os.path.join(ROT, p.lstrip("/"))):
            return os.path.join(CACHE, "audio", "stigen.mp3") if os.path.isfile(os.path.join(CACHE, "audio", "stigen.mp3")) else None
        rel = p.lstrip("/")
        for bas in (ROT, CACHE):
            full = os.path.normpath(os.path.join(bas, rel))
            if not full.startswith(bas):
                continue
            for k in (full, full + ".html", os.path.join(full, "index.html")):
                if os.path.isfile(k):
                    return k
        return None

    def do_GET(self):
        if self.path.split("?")[0] == "/":
            self.send_response(307)
            self.send_header("Location", "/vreta-sound-system")
            self.end_headers()
            return
        if self.path.startswith("/favicon"):
            self.send_response(204)
            self.end_headers()
            return
        f = self.hitta(self.path)
        if SEN and self.path.split("?")[0].endswith("/levande.js"):
            time.sleep(SEN)
        if not f:
            self.send_response(404)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(b"404")
            return
        data = open(f, "rb").read()
        start, slut, kod = 0, len(data) - 1, 200
        r = self.headers.get("Range")
        if r and r.startswith("bytes="):
            a, _, b = r[6:].partition("-")
            start = int(a or 0)
            slut = int(b) if b else slut
            kod = 206
        bit = data[start:slut + 1]
        self.send_response(kod)
        self.send_header("Content-Type", TYPER.get(os.path.splitext(f)[1], "application/octet-stream"))
        self.send_header("Content-Length", str(len(bit)))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-store")
        if kod == 206:
            self.send_header("Content-Range", f"bytes {start}-{slut}/{len(data)}")
        self.end_headers()
        try:
            self.wfile.write(bit)
        except (BrokenPipeError, ConnectionResetError):
            pass


ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
