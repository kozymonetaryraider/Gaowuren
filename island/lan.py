"""Share only the built GPU game on the Mac's current private Wi-Fi subnet."""

import fcntl
import gzip
import hashlib
import ipaddress
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


PAGE = Path(__file__).resolve().parents[1] / "output" / "子网群岛-显卡岛.html"
PORT = 8787
# Stopping is a same-user file operation. No HTTP endpoint controls the server.
FLAG = Path(tempfile.gettempdir()) / ("gpu-island-%s-%s.running" % (os.getuid(), PORT))


def wifi():
    description = subprocess.check_output(["/sbin/ifconfig", "en0"], text=True)
    local = [ipaddress.ip_network(prefix) for prefix in
             ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")]
    for ip, mask in re.findall(r"\binet ([\d.]+) netmask (0x[\da-fA-F]+)", description):
        interface = ipaddress.ip_interface(f"{ip}/{ipaddress.IPv4Address(int(mask, 16))}")
        if any(interface.network.subnet_of(net) for net in local):
            return interface
    raise SystemExit("没有找到可供局域网使用的 Wi-Fi 地址，请先连接 Wi-Fi。")


def serve():
    interface = wifi()
    address = f"{interface.ip}:{PORT}"
    page = PAGE.read_bytes()
    compressed = gzip.compress(page, compresslevel=4)
    tag = 'W/"' + hashlib.sha256(page).hexdigest() + '"'

    class GameServer(ThreadingHTTPServer):
        request_queue_size = 32

        def verify_request(self, request, client_address):
            request.settimeout(20)
            return ipaddress.ip_address(client_address[0]) in interface.network

    class GameHandler(BaseHTTPRequestHandler):
        server_version = "Island"
        sys_version = ""

        def log_message(self, *args):
            pass

        def do_HEAD(self):
            self.do_GET()

        def do_GET(self):
            if self.headers.get("Host") != address:
                self.send_error(403)
                return
            if self.path.partition("?")[0] not in ("/", "/index.html"):
                self.send_error(404)
                return
            cached = self.headers.get("If-None-Match") == tag
            self.send_response(304 if cached else 200)
            self.send_header("ETag", tag)
            self.send_header("Vary", "Accept-Encoding")
            self.send_header("Cache-Control", "private, no-cache")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Frame-Options", "DENY")
            if cached:
                self.end_headers()
                return
            encodings = [item.strip() for item in self.headers.get("Accept-Encoding", "").split(",")]
            body = page
            if "gzip" in encodings:
                self.send_header("Content-Encoding", "gzip")
                body = compressed
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                try:
                    self.wfile.write(body)
                except (BrokenPipeError, ConnectionResetError, TimeoutError):
                    pass

    with FLAG.open("a") as flag:
        try:
            fcntl.flock(flag, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit("已经在共享。若 Wi-Fi 发生变化，请先停止再重新启动。")
        try:
            with GameServer((str(interface.ip), PORT), GameHandler) as server:
                server.timeout = 0.5
                print(f"显卡岛已启动。同一 Wi-Fi 的设备请打开 http://{address}/", flush=True)
                print("保留此窗口。按 Ctrl+C 或双击「停止显卡岛局域网试玩」结束共享。", flush=True)
                while FLAG.exists() and os.path.samestat(FLAG.stat(), os.fstat(flag.fileno())):
                    server.handle_request()
        except (KeyboardInterrupt, FileNotFoundError):
            pass
        finally:
            if FLAG.exists() and os.path.samestat(FLAG.stat(), os.fstat(flag.fileno())):
                FLAG.unlink(missing_ok=True)


if __name__ == "__main__":
    if sys.argv[1:] == ["--stop"]:
        FLAG.unlink(missing_ok=True)
        print("已请求停止本机的显卡岛局域网试玩。")
    elif not sys.argv[1:]:
        serve()
