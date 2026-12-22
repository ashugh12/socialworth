"""Capture a signed-in creator's rendered X analytics and open a Socialworth card.

Run on the creator's device with Freefall and Agent Reach installed in the same
Python environment. The browser retains the creator's own login. No cookies,
credentials, raw post text, or screen images are exported.
"""
import argparse
import base64
import json
from io import BytesIO
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock
import re
import time
from urllib.parse import urlparse
import webbrowser

from agent_reach.runtime import browser, cdp
from freefall.capture import ChangeGate
from PIL import Image

ANALYTICS = 'https://x.com/i/account_analytics'
CREATOR = 'https://socialworth-cards.dotingferry32.chatgpt.site/'
ORIGIN = CREATOR.rstrip('/')
PORT = 47691
ACTIVE = Lock()
LABELS = {'impressions': 'Impressions', 'engagementRate': 'Engagement rate', 'interactions': 'Engagements', 'profileVisits': 'Profile visits', 'replies': 'Replies', 'likes': 'Likes', 'reposts': 'Reposts', 'bookmarks': 'Bookmarks', 'shares': 'Shares'}
ACCOUNT = r'''(()=>{if(location.origin!=='https://x.com'||location.pathname!=='/i/account_analytics')return null;const button=document.querySelector('button[aria-label="Account menu"], [data-testid="SideNav_AccountSwitcher_Button"]');const handle=button?.getBoundingClientRect().width?button.innerText.match(/@([A-Za-z0-9_]{1,15})\b/)?.[1]:null;return {handle,text:document.body.innerText.slice(0,20000)}})()'''


def number(value):
    match = re.fullmatch(r'([\d,]+(?:\.\d+)?)\s*([KMB%]?)', value or '', re.I)
    if not match:
        return None
    result = float(match[1].replace(',', '')) * {'K': 1000, 'M': 1000000, 'B': 1000000000}.get(match[2].upper(), 1)
    return int(result) if result.is_integer() else result


def metrics(text, days):
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if 'Account overview' not in lines or 'Impressions' not in lines:
        return None
    start = lines.index('Impressions')
    result = {}
    for key, label in LABELS.items():
        try:
            result[key] = number(lines[lines.index(label, start) + 1])
        except (ValueError, IndexError):
            result[key] = None
    if any(result[key] is None for key in ('impressions', 'interactions', 'likes', 'replies', 'reposts')):
        return None
    try:
        followers = lines.index('Verified followers', start)
        separator = lines.index('/', followers + 1, followers + 12)
        result['audience'] = number(lines[separator + 1])
        result['verifiedFollowers'] = number(lines[followers + 1])
    except (ValueError, IndexError):
        result['audience'] = result['verifiedFollowers'] = None
    return {**result, 'windowDays': days}


class ScopedBrowser:
    def __init__(self):
        self.gate = ChangeGate()
        self.frames = 0
        self.target = None

    def select(self):
        for target in cdp._json('/json/list') or []:
            if target.get('type') == 'page' and urlparse(target.get('url', '')).netloc == 'x.com' and urlparse(target['url']).path == '/i/account_analytics':
                self.target = target['id']
                return True
        self.target = None
        return False

    def call(self, method, params):
        if not self.target:
            return None
        return cdp.call(method, params, target_id=self.target)

    def evaluate(self, expression):
        result = self.call('Runtime.evaluate', {'expression': expression, 'returnByValue': True}) or {}
        return result.get('result', {}).get('value')

    def capture(self):
        # The entire desktop remains outside scope. Freefall's real change gate
        # observes only frames from the already verified analytics browser tab.
        if not self.evaluate("location.origin==='https://x.com'&&location.pathname==='/i/account_analytics'"):
            return
        screenshot = self.call('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False}) or {}
        if screenshot.get('data'):
            with Image.open(BytesIO(base64.b64decode(screenshot['data']))) as image:
                keep, _, _ = self.gate.check(image.convert('RGB'), time.monotonic())
            if keep:
                self.frames += 1

    def scroll(self, dy):
        viewport = self.evaluate('({width:innerWidth,height:innerHeight})')
        if viewport:
            self.call('Input.dispatchMouseEvent', {'type': 'mouseWheel', 'x': int(viewport['width'] * .7), 'y': int(viewport['height'] * .75), 'deltaX': 0, 'deltaY': dy})
            time.sleep(1)

    def range(self, label, days, handle, previous=None):
        expression = f'''(()=>{{if(location.origin!=='https://x.com'||location.pathname!=='/i/account_analytics')return false;const b=[...document.querySelectorAll('button,[role="button"]')].find(e=>e.innerText.trim()==={json.dumps(label)}&&e.getBoundingClientRect().width>0);if(!b)return false;const r=b.getBoundingClientRect();return {{x:r.x+r.width/2,y:r.y+r.height/2}}}})()'''
        point = self.evaluate(expression)
        if not point:
            return None
        for event in ('mousePressed', 'mouseReleased'):
            self.call('Input.dispatchMouseEvent', {'type': event, **point, 'button': 'left', 'clickCount': 1})
        for _ in range(5):
            time.sleep(2)
            snap = self.evaluate(ACCOUNT)
            if not snap or (snap.get('handle') or '').lower() != handle.lower():
                return None
            selected = self.evaluate(f'''(()=>{{const b=[...document.querySelectorAll('button,[role="button"]')].find(e=>e.innerText.trim()==={json.dumps(label)}&&e.getBoundingClientRect().width>0);return !!b&&(b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-selected')==='true'||getComputedStyle(b).backgroundColor!=='rgba(0, 0, 0, 0)')}})()''')
            data = metrics(snap['text'], days)
            if selected and data and (not previous or any(data[k] != previous[k] for k in ('impressions', 'interactions', 'likes', 'replies', 'reposts'))):
                return data
        return None


def scan(expected=None, timeout=300):
    browser.start(ANALYTICS)
    scoped = ScopedBrowser()
    cutoff = time.monotonic() + timeout
    redirected = False
    while time.monotonic() < cutoff:
        browser.touch()
        if scoped.select():
            snap = scoped.evaluate(ACCOUNT)
            if snap and snap.get('handle') and metrics(snap['text'], 7):
                break
        elif not redirected and any(t.get('type') == 'page' and t.get('url', '').split('?')[0] == 'https://x.com/home' for t in cdp._json('/json/list') or []):
            browser.open_url(ANALYTICS)
            redirected = True
        time.sleep(2)
    else:
        raise RuntimeError('Creator analytics did not load. Sign in to X in the dedicated Agent Reach window and try again.')
    handle = snap['handle']
    if expected and expected.lower() != handle.lower():
        raise RuntimeError('The signed-in X account does not match the requested profile.')
    week = scoped.range('7D', 7, handle)
    if not week:
        raise RuntimeError('The seven-day range could not be verified.')
    scoped.capture()
    scoped.scroll(760)
    scoped.capture()
    scoped.scroll(-1400)
    quarter = scoped.range('3M', 90, handle, week)
    if quarter:
        scoped.capture()
        scoped.range('7D', 7, handle, quarter)
    if not scoped.frames:
        raise RuntimeError('No verified analytics frame was captured.')
    return {'version': 1, 'handle': handle, 'week': week, 'quarter': quarter, 'frames': scoped.frames, 'observed': round(time.time() * 1000)}


class LocalConnector(BaseHTTPRequestHandler):
    """Read-only loopback connector for the creator's own Socialworth tab."""
    def log_message(self, format, *args):
        return  # Never log private analytics or browser contents.

    def allowed(self):
        return self.headers.get('Origin') == ORIGIN and self.headers.get('Host') == f'127.0.0.1:{PORT}'

    def respond(self, status, payload=None):
        body = json.dumps(payload).encode() if payload is not None else b''
        self.send_response(status)
        if self.allowed():
            self.send_header('Access-Control-Allow-Origin', ORIGIN)
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-Socialworth-Freefall')
            if self.headers.get('Access-Control-Request-Private-Network') == 'true':
                self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if body:
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                pass

    def do_OPTIONS(self):
        if self.path not in ('/health', '/capture') or not self.allowed():
            self.respond(403)
        else:
            self.respond(204)

    def do_GET(self):
        if not self.allowed() or self.path != '/health':
            self.respond(403)
            return
        self.respond(200, {'ready': True, 'busy': ACTIVE.locked(), 'mode': 'Freefall local'})

    def do_POST(self):
        if not self.allowed() or self.path != '/capture' or self.headers.get('X-Socialworth-Freefall') != '1' or not self.headers.get('Content-Type', '').startswith('application/json'):
            self.respond(403)
            return
        if not ACTIVE.acquire(blocking=False):
            self.respond(409, {'error': 'A local scan is already running.'})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 1024:
                raise ValueError('Invalid request.')
            params = json.loads(self.rfile.read(length))
            expected = params.get('handle')
            if expected is not None and (not isinstance(expected, str) or not re.fullmatch(r'[A-Za-z0-9_]{1,15}', expected)):
                raise ValueError('Invalid X handle.')
            self.respond(200, scan(expected))
        except (ValueError, TypeError, AttributeError):
            self.respond(400, {'error': 'Enter a valid profile.'})
        except RuntimeError as error:
            self.respond(422, {'error': str(error)})
        except Exception:
            self.respond(503, {'error': 'The local X browser could not finish the scan. Restart the Freefall connector.'})
        finally:
            ACTIVE.release()


def serve():
    server = ThreadingHTTPServer(('127.0.0.1', PORT), LocalConnector)
    print('Freefall ready. Open Socialworth and click Connect X with Freefall. Press Ctrl+C to stop.', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--handle', help='Expected X handle (optional)')
    parser.add_argument('--timeout', type=int, default=300)
    parser.add_argument('--serve', action='store_true', help='Listen on loopback for the Socialworth Connect X button')
    parser.add_argument('--no-open', action='store_true', help='Return numeric evidence locally for testing')
    args = parser.parse_args()
    if args.serve:
        serve()
        return
    expected = args.handle.removeprefix('@') if args.handle else None
    if expected and not re.fullmatch(r'[A-Za-z0-9_]{1,15}', expected):
        parser.error('Enter a valid X handle.')
    print('Opening your X creator analytics in the dedicated browser. Sign in there if needed.', flush=True)
    evidence = scan(expected, args.timeout)
    if args.no_open:
        print(json.dumps(evidence))
        return
    encoded = base64.urlsafe_b64encode(json.dumps(evidence, separators=(',', ':')).encode()).decode().rstrip('=')
    # URL fragments stay in the creator's browser; the website immediately
    # removes the fragment and gives the creator control of card sharing.
    webbrowser.open(CREATOR + '#freefall=' + encoded)
    print('Captured your metrics and opened Socialworth.', flush=True)


if __name__ == '__main__':
    main()
