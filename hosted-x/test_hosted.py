"""Run a public, disposable-browser test through the hosted HTTP endpoint."""
import base64
import json
import os
import time
from urllib.request import Request, urlopen
from PIL import Image
from io import BytesIO
from playwright.sync_api import sync_playwright
from evidence import count, parse_handle, visible_posts
from datetime import datetime, timedelta, timezone

assert parse_handle('@OpenAI') == 'OpenAI'
assert parse_handle('https://x.com/OpenAI') == 'OpenAI'
for invalid in ['https://example.com/OpenAI', 'https://x.com/OpenAI/status/123']:
    try:
        parse_handle(invalid)
    except ValueError:
        pass
    else:
        raise AssertionError('Invalid profile accepted')
assert count('1,234 views') == 1234 and count('2.5K views') == 2500 and count('Like') is None
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    page = browser.new_page()
    page.set_content('''<article data-testid="tweet"><a href="/OpenAI/status/123"><time datetime="'''+datetime.now(timezone.utc).isoformat()+'''">now</time></a><p data-testid="tweetText">Public test</p><button data-testid="like" aria-label="4 Likes">4</button><button data-testid="reply" aria-label="2 Replies">2</button><a href="/OpenAI/status/123/analytics" aria-label="150 Views">150</a></article>''')
    rows, oldest = visible_posts(page,'OpenAI',datetime.now(timezone.utc)-timedelta(days=7))
    assert len(rows)==1 and rows[0]['likes']==4 and rows[0]['views']==150 and rows[0]['reposts'] is None
    assert not visible_posts(page,'Different',datetime.now(timezone.utc)-timedelta(days=7))[0]
    browser.close()
print('Fixture: verified profile identity, counters, and explicit missing values.')

origin='http://127.0.0.1:7860'
for attempt in range(20):
    try:
        with urlopen(origin+'/health',timeout=2) as response:
            assert json.load(response)['ready']
        break
    except OSError:
        time.sleep(1)
else:
    raise SystemExit('Hosted test service did not start')
request=Request(origin+'/api/x/analyze',data=json.dumps({'profile':os.environ['TEST_X_PROFILE']}).encode(),headers={'Content-Type':'application/json'},method='POST')
with urlopen(request,timeout=150) as response:
    result=json.load(response)
preview=result.pop('screenPreview',None)
if preview:
    image=Image.open(BytesIO(base64.b64decode(preview)))
    result['screenDimensions']=list(image.size)
# Keep the CI result concise. Do not publish captured post text or screenshots.
result.pop('postEvidence',None)
print(json.dumps(result,indent=2))
if os.environ.get('GITHUB_STEP_SUMMARY'):
    with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as out:
        out.write('## Hosted X connector result\n\n```json\n'+json.dumps(result,indent=2)+'\n```\n')
if result.get('status')!='observed' or not preview or result.get('metrics',{}).get('views') is None:
    raise SystemExit('Public engagement unavailable; the complete requested workflow is not verified.')
print('Hosted public engagement and Freefall screen evidence verified.')
