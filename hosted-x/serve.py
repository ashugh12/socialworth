"""Bounded read-only HTTP adapter for the hosted experiment."""
import base64
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
import os
from threading import Lock

from evidence import analyze_x

active = Lock()


class Handler(BaseHTTPRequestHandler):
    def respond(self, status, payload):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == '/health':
            self.respond(200, {'ready':True,'mode':'public-only'})
        else:
            self.respond(404, {'error':'Not found'})

    def do_POST(self):
        if self.path != '/api/x/analyze':
            self.respond(404, {'error':'Not found'})
            return
        if not active.acquire(blocking=False):
            self.respond(503, {'error':'Browser is busy; please retry later.'})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 1024:
                raise ValueError('Invalid request length')
            body = json.loads(self.rfile.read(length))
            evidence, frame = analyze_x(body.get('profile', ''))
            if frame is not None:
                output = BytesIO()
                frame.save(output, format='JPEG', quality=75)
                evidence['screenPreview'] = base64.b64encode(output.getvalue()).decode()
            self.respond(200, evidence)
        except (TypeError, ValueError, AttributeError):
            self.respond(400, {'error':'Enter a valid X profile.'})
        finally:
            active.release()


if __name__ == '__main__':
    ThreadingHTTPServer((os.environ.get('HOST', '127.0.0.1'),int(os.environ.get('PORT', '7860'))),Handler).serve_forever()
