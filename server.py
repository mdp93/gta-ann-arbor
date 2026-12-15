#!/usr/bin/env python3
"""Multi-threaded HTTP/1.1 static server for GTA: Ann Arbor on 127.0.0.1:8080.

Uses ThreadingHTTPServer with a 128-connection listen backlog and HTTP/1.1 keep-alive
so parallel ES module graph fetches (23+ modules with Cache-Control: no-store) never
overflow the socket backlog or drop connections.
"""
import http.server
import os
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "8080"))


class GameRequestHandler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/favicon.ico":
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


class ThreadedGameServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


if __name__ == "__main__":
    with ThreadedGameServer(("127.0.0.1", PORT), GameRequestHandler) as httpd:
        print(f"Serving GTA: Ann Arbor (Threaded HTTP/1.1) on http://127.0.0.1:{PORT}/ ...", flush=True)
        httpd.serve_forever()
