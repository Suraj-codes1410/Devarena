#!/usr/bin/env python3
"""
DevArena Studio - Local Development HTTP Server
Serves static assets with appropriate WebAssembly MIME types,
Cross-Origin-Opener-Policy, and Cross-Origin-Embedder-Policy headers.
"""
import http.server
import socketserver
import sys
import os

PORT = 8000

class DevArenaHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Allow SharedArrayBuffer and high-resolution timers if needed
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-cache, must-revalidate')
        super().end_headers()

    def guess_type(self, path):
        if path.endswith('.wasm'):
            return 'application/wasm'
        if path.endswith('.mjs') or path.endswith('.js'):
            return 'application/javascript'
        if path.endswith('.json'):
            return 'application/json'
        if path.endswith('.zip'):
            return 'application/zip'
        return super().guess_type(path)

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    # Allow port reuse immediately
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", port), DevArenaHandler) as httpd:
        print(f"DevArena Studio serving at http://localhost:{port}/")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")
