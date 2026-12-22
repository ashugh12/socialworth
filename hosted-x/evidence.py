"""Read-only public X evidence in a disposable hosted browser."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urlparse

import pytesseract
from playwright.sync_api import sync_playwright
from freefall.capture import ChangeGate
from freefall.capture.backends import MSSBackend
from freefall.types import DisplayGeometry

WIDTH, HEIGHT = 1280, 900
HANDLE = re.compile(r"^[A-Za-z0-9_]{1,15}$")
STATUS = re.compile(r"^/([A-Za-z0-9_]{1,15})/status/(\d+)$")
PUBLIC_HOSTS = ('x.com', 'twitter.com', 'www.x.com', 'www.twitter.com')


def parse_handle(value):
    value = str(value).strip()
    if HANDLE.fullmatch(value.removeprefix('@')):
        return value.removeprefix('@')
    url = urlparse(value if '://' in value else 'https://' + value)
    handle = url.path.strip('/')
    if url.scheme != 'https' or url.netloc not in ('x.com', 'twitter.com', 'www.x.com', 'www.twitter.com') or not HANDLE.fullmatch(handle):
        raise ValueError('Enter an X profile URL or @handle.')
    return handle


def count(text):
    match = re.search(r'(?<![\w.])(\d[\d,]*(?:\.\d+)?)\s*([KMB])?\b', str(text or ''), re.I)
    if not match:
        return None
    return round(float(match[1].replace(',', '')) * {'K': 1000, 'M': 1000000, 'B': 1000000000}.get((match[2] or '').upper(), 1))


def visible_counter(article, selector):
    for node in article.locator(selector).all():
        if node.is_visible():
            label = node.get_attribute('aria-label') or node.inner_text()
            value = count(label)
            if value is not None:
                return value
    return None


def visible_posts(page, handle, cutoff):
    rows, oldest = [], None
    for article in page.locator('article').all():
        if not article.is_visible():
            continue
        clock = article.locator('time').first
        if not clock.count() or not clock.is_visible():
            continue
        link = clock.locator('xpath=ancestor::a[1]')
        href = link.get_attribute('href') if link.count() else None
        url = urlparse(href or '')
        if url.netloc and url.netloc not in PUBLIC_HOSTS:
            continue
        match = STATUS.fullmatch(url.path)
        if not match or match[1].lower() != handle.lower():
            continue
        try:
            posted = datetime.fromisoformat(clock.get_attribute('datetime').replace('Z', '+00:00'))
        except (ValueError, AttributeError):
            continue
        if posted > datetime.now(timezone.utc):
            continue
        oldest = min(oldest, posted) if oldest else posted
        if posted < cutoff:
            continue
        counters = {
            'likes': visible_counter(article, '[data-testid="like"], [data-testid="unlike"]'),
            'replies': visible_counter(article, '[data-testid="reply"]'),
            'reposts': visible_counter(article, '[data-testid="retweet"], [data-testid="unretweet"]'),
            'views': visible_counter(article, 'a[href$="/analytics"], [data-testid="analytics"]'),
        }
        content = article.locator('[data-testid="tweetText"]').first
        rows.append({'id': match[2], 'url': 'https://x.com/' + handle + '/status/' + match[2], 'at': posted.isoformat(), 'text': content.inner_text()[:240] if content.count() and content.is_visible() else '', **counters})
    return rows, oldest


def agent_reach_public(handle):
    # Explicit public-web only: no authenticated browsing, no login fallback.
    command = ['agent-reach', 'twitter', 'search', f'from:{handle}', '--backend', 'public-web', '--limit', '5', '--timeout', '30']
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=40, check=False, env=os.environ.copy())
        record = json.loads(result.stdout)
        links = []
        for item in record.get('items', []):
            url = urlparse(item.get('url') or '')
            match = STATUS.fullmatch(url.path)
            if url.netloc in ('x.com', 'twitter.com', 'www.x.com', 'www.twitter.com') and match and match[1].lower() == handle.lower():
                links.append('https://x.com/' + handle + '/status/' + match[2])
        return {'status': 'public search' if record.get('ok') else 'unavailable', 'matchedPostLinks': list(dict.fromkeys(links)), 'code': record.get('error', {}).get('code') if record.get('error') else None}
    except (OSError, ValueError, subprocess.SubprocessError):
        return {'status': 'unavailable', 'matchedPostLinks': []}


def public_embed(page, handle, cutoff):
    # The first-party, documented X timeline widget is a separate public surface.
    page.set_content(f'<a class="twitter-timeline" data-height="760" href="https://twitter.com/{handle}">Public timeline</a><script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>', wait_until='domcontentloaded', timeout=10000)
    page.wait_for_timeout(7000)
    for child in page.frames:
        if urlparse(child.url).hostname in ('platform.twitter.com', 'syndication.twitter.com', 'platform.x.com', 'syndication.x.com'):
            rows, oldest = visible_posts(child, handle, cutoff)
            return rows, oldest, 'public widget rendered' if rows else 'widget frame without visible authored posts'
    return [], None, 'public widget unavailable'


def browser_evidence(handle):
    cutoff = datetime.now(timezone.utc) - timedelta(days=7)
    collected = {}; frames = 0; oldest = None; audience = None; screen_check = None
    first_frame = None
    access = 'public page not confirmed'
    embed_access = 'not needed'
    # Xvfb has a dedicated empty display and a fresh profile for every request.
    display = ':97'
    xvfb = subprocess.Popen(['Xvfb', display, '-screen', '0', f'{WIDTH}x{HEIGHT}x24', '-nolisten', 'tcp'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    old_display = os.environ.get('DISPLAY')
    os.environ['DISPLAY'] = display
    try:
        time.sleep(0.7)
        if xvfb.poll() is not None:
            raise RuntimeError('Hosted display did not start')
        gate = ChangeGate()
        capture = MSSBackend()
        geometry = DisplayGeometry(1, 0, 0, WIDTH, HEIGHT, 1)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path='/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else pw.chromium.executable_path, headless=False, args=['--no-sandbox', '--disable-dev-shm-usage', '--window-position=0,0', f'--window-size={WIDTH},{HEIGHT}'])
            try:
                context = browser.new_context(viewport={'width':WIDTH,'height':HEIGHT}, accept_downloads=False)
                page = context.new_page()
                try:
                    page.goto('https://x.com/' + handle, wait_until='domcontentloaded', timeout=22000)
                except Exception:
                    pass
                page.wait_for_timeout(5500)
                # Only the remote, disposable display is captured. Freefall handles capture and changed-frame selection.
                for index in range(8):
                    frame = capture.grab(geometry, WIDTH)
                    keep, _, _ = gate.check(frame, time.monotonic())
                    if keep:
                        frames += 1
                        if first_frame is None:
                            first_frame = frame.copy()
                    if index == 0:
                        try:
                            screen_text = pytesseract.image_to_string(frame.crop((0, 115, WIDTH, HEIGHT)), timeout=8).lower()
                            screen_check = 'handle visible in page area' if re.search(r'(?<!\w)' + re.escape(handle.lower()) + r'(?!\w)', screen_text) else 'page identity not verified by OCR'
                        except Exception:
                            screen_check = 'OCR unavailable'
                    rows, date = visible_posts(page, handle, cutoff)
                    for row in rows:
                        collected[row['id']] = row
                    if date:
                        oldest = min(oldest, date) if oldest else date
                    if audience is None:
                        sel = page.locator(f'a[href="/{handle}/followers" i], a[href="/{handle}/verified_followers" i]')
                        for item in sel.all():
                            if item.is_visible():
                                audience = count(item.inner_text())
                                if audience is not None:
                                    break
                    # Do not proceed through a sign-in restriction, CAPTCHA or challenge.
                    current = urlparse(page.url)
                    text = page.locator('body').inner_text(timeout=5000).lower()
                    restricted = '/login' in current.path or '/i/flow/login' in current.path or 'verify you are human' in text or 'unusual activity' in text or ('log in' in text and not rows and audience is None)
                    if restricted:
                        access = 'Sign-in or platform restriction observed'
                        break
                    if rows or audience is not None:
                        access = 'Public profile content visible'
                    if oldest and oldest < cutoff:
                        break
                    if not rows and index >= 1:
                        break
                    page.mouse.wheel(0, 780)
                    page.wait_for_timeout(1100)
                if not any(any(row[key] is not None for key in ('likes', 'replies', 'reposts', 'views')) for row in collected.values()):
                    try:
                        rows, date, embed_access = public_embed(page, handle, cutoff)
                        for row in rows:
                            collected[row['id']] = row
                        if date:
                            oldest = min(oldest, date) if oldest else date
                        frame = capture.grab(geometry, WIDTH)
                        keep, _, _ = gate.check(frame, time.monotonic())
                        if keep:
                            frames += 1
                            if rows:
                                first_frame = frame.copy()
                    except Exception as error:
                        embed_access = 'public widget failed: ' + type(error).__name__
            finally:
                browser.close()
    finally:
        if old_display is None:
            os.environ.pop('DISPLAY', None)
        else:
            os.environ['DISPLAY'] = old_display
        xvfb.terminate()
        try: xvfb.wait(timeout=4)
        except subprocess.TimeoutExpired: xvfb.kill()
    rows = sorted(collected.values(), key=lambda row: row['at'], reverse=True)
    totals = {key: sum(row[key] for row in rows if row[key] is not None) if any(row[key] is not None for row in rows) else None for key in ('likes','replies','reposts','views')}
    complete = [row for row in rows if any(row[key] is not None for key in totals)]
    return {'status':'observed' if complete else 'unavailable','handle':handle,'followers':audience,'posts':len(rows) if rows else None,'metrics':totals,'coverage':'captured timeline spans seven days' if oldest and oldest < cutoff else 'partial visible public sample','postEvidence':rows[:6],'capturedFrames':frames,'access':access,'embedAccess':embed_access,'freefall':{'capture':'MSSBackend and ChangeGate','screenIdentity':screen_check}}, first_frame


def analyze_x(value):
    handle = parse_handle(value)
    with ThreadPoolExecutor(max_workers=1) as executor:
        search = executor.submit(agent_reach_public, handle)
        try:
            evidence, screenshot = browser_evidence(handle)
        except Exception as error:
            evidence, screenshot = {'status':'unavailable','handle':handle,'freefall':{'capture':'unavailable'},'reason':type(error).__name__}, None
        evidence['agentReach'] = search.result()
    evidence['observedAt'] = datetime.now(timezone.utc).isoformat()
    return evidence, screenshot
