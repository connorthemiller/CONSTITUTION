#!/usr/bin/env python3
"""
Simple HTTP server for testing observer-shell on local network.
Run this and access from your phone using the displayed IP address.
"""
import http.server
import socketserver
import socket
import os

PORT = 8000

# Change to the directory where this script is located
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# Get local IP address
def get_local_ip():
    try:
        # Create a socket to get the local IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        return local_ip
    except Exception:
        return "localhost"

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Add CORS headers for local development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def log_message(self, format, *args):
        # Custom log format
        print(f"[{self.log_date_time_string()}] {format % args}")

local_ip = get_local_ip()

print("\n" + "="*60)
print("🌐 Observer Shell Local Server")
print("="*60)
print(f"\n✅ Server running on port {PORT}\n")
print("Access from this computer:")
print(f"  → http://localhost:{PORT}/observer.html\n")
print("Access from your phone (same WiFi network):")
print(f"  → http://{local_ip}:{PORT}/observer.html\n")
print("Press Ctrl+C to stop the server")
print("="*60 + "\n")

with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n\n🛑 Server stopped")
        httpd.shutdown()
