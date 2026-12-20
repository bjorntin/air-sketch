#!/usr/bin/env python3
"""Serve Air Sketch locally or over HTTPS on the LAN."""
import argparse
import re
import shutil
import socket
import ssl
import subprocess
import tempfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PUBLIC = Path(__file__).resolve().parents[1] / 'public'


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        '.mjs': 'text/javascript',
        '.wasm': 'application/wasm',
        '.webmanifest': 'application/manifest+json',
    }

    def send_head(self):
        path = Path(self.translate_path(self.path))
        if path == PUBLIC:
            path /= 'index.html'
        if not path.resolve().is_relative_to(PUBLIC) or not path.is_file():
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Permissions-Policy', 'camera=(self), microphone=()')
        super().end_headers()


def lan_addresses():
    if shutil.which('ifconfig') or shutil.which('ip'):
        command = ['ifconfig'] if shutil.which('ifconfig') else ['ip', '-4', 'addr']
        output = subprocess.check_output(command, text=True)
        addresses = re.findall(r'inet (\d+\.\d+\.\d+\.\d+)', output)
    else:
        addresses = socket.gethostbyname_ex(socket.gethostname())[2]
    return sorted({ip for ip in addresses if not ip.startswith('127.')})


def certificate(addresses):
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    with tempfile.TemporaryDirectory() as directory:
        names = ['DNS:localhost', 'IP:127.0.0.1', *('IP:' + ip for ip in addresses)]
        Path(directory, 'cert.cnf').write_text(
            '[req]\ndistinguished_name=dn\nprompt=no\nx509_extensions=ext\n'
            '[dn]\nCN=localhost\n[ext]\nsubjectAltName=' + ','.join(names) + '\n'
        )
        subprocess.run([
            'openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '7',
            '-config', 'cert.cnf', '-keyout', 'key.pem', '-out', 'cert.pem',
        ], cwd=directory, check=True, stderr=subprocess.PIPE)
        context.load_cert_chain(Path(directory, 'cert.pem'), Path(directory, 'key.pem'))
    return context


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--https', action='store_true')
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    host = '0.0.0.0' if args.https else '127.0.0.1'
    handler = partial(Handler, directory=str(PUBLIC))
    with ThreadingHTTPServer((host, args.port), handler) as server:
        addresses = lan_addresses() if args.https else []
        if args.https:
            server.socket = certificate(addresses).wrap_socket(server.socket, server_side=True)
        for name in ['localhost', *addresses]:
            print(f'{"https" if args.https else "http"}://{name}:{server.server_port}/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
