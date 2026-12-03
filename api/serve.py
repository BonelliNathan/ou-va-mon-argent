#!/usr/bin/env python3
"""API locale en lecture seule sur data/. Stdlib only. http://127.0.0.1:8765/"""
from __future__ import annotations
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, unquote

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = unquote(urlparse(self.path).path)
        if path in ("/", "/health"):
            body = json.dumps({
                "ok": True,
                "endpoints": ["/health", "/list", "/file/<chemin relatif sous data/>"],
                "note": "Local only. Ne pas exposer.",
            }).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/list":
            files = sorted(str(p.relative_to(DATA)) for p in DATA.rglob("*") if p.is_file() and p.suffix in {".json", ".csv"})
            body = json.dumps({"files": files}, ensure_ascii=False, indent=2).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path.startswith("/file/"):
            rel = path[len("/file/"):]
            target = (DATA / rel).resolve()
            if not str(target).startswith(str(DATA.resolve())) or not target.is_file():
                self.send_error(404)
                return
            data = target.read_bytes()
            ctype = "application/json" if target.suffix == ".json" else "text/csv"
            self.send_response(200)
            self.send_header("Content-Type", ctype + "; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        self.send_error(404)

    def log_message(self, fmt, *args):
        print("[api]", fmt % args)


if __name__ == "__main__":
    host, port = "127.0.0.1", 8765
    print(f"Serving {DATA} on http://{host}:{port}/")
    ThreadingHTTPServer((host, port), Handler).serve_forever()
