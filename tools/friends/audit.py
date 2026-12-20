"""Read-only liveness observations for already-listed public links."""
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import json
import os
from pathlib import Path
import subprocess

from metadata import clean, retrieve, safe_url

MAX_SITES = 150


def targets(groups):
    items = {}
    for group in groups:
        for item in group.get('link_list', ()):
            try:
                href = safe_url(item.get('link'))
            except (ValueError, TypeError):
                continue
            items.setdefault(href, clean(item.get('name', ''), 70))
    return list(items.items())


def observe(item, fetch=retrieve):
    href, name = item
    try:
        end, headers, _ = fetch(href)
    except (ValueError, OSError, TimeoutError, subprocess.SubprocessError):
        return {'url': href, 'name': name, 'status': 'review', 'reason': '本次未验证成功：响应、网络、证书或内容限制。'}
    if headers.get('content-type','').partition(';')[0].lower() not in ('text/html','application/xhtml+xml'):
        return {'url': href, 'name': name, 'status': 'review', 'reason': '目标不是可识别的网页。'}
    if safe_url(end).split('/',3)[2] != href.split('/',3)[2]:
        return {'url': href, 'name': name, 'status': 'review', 'reason': '站点跳转到其他域名，请确认是否迁站。'}
    return {'url': href, 'name': name, 'status': 'ok'}


def main():
    link_data = json.loads(Path('source/_data/link.yml').read_text())
    sites = targets(link_data)
    date = dt.datetime.now(dt.timezone.utc).date()
    # Rotate the batch rather than permanently skipping the tail of a large list.
    start = ((date.toordinal() // 7) * MAX_SITES) % len(sites) if len(sites) > MAX_SITES else 0
    batch = (sites[start:] + sites[:start])[:MAX_SITES]
    with ThreadPoolExecutor(max_workers=8) as pool:
        observed = list(pool.map(observe, batch))
    review = [item for item in observed if item['status'] == 'review']
    report = Path('friend-audit.json')
    report.write_text(json.dumps({'checked_at': dt.datetime.now(dt.timezone.utc).isoformat(),
        'listed': len(sites), 'checked': len(batch), 'obs': observed}, ensure_ascii=False, indent=2) + '\n')
    def esc(s):
        return str(s).replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
    lines = ['## 友链巡检', f'本次检查 {len(batch)}/{len(sites)} 个已收录网址；{len(review)} 个待复核。',
        '', '此处不是失联判定。超时、访问限制或临时故障不会从网站移除友链。']
    if review:
        lines += ['', '### 待复核', '<pre>', *(esc(i['name'] + '  ' + i['url'] + '  ' + i['reason']) for i in review), '</pre>']
    summary = '\n'.join(lines) + '\n'
    if path := os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(path, 'a') as f:
            f.write(summary)
    print(f'Audited {len(batch)} listed sites; {len(review)} require review. No site data changed.')


if __name__ == '__main__':
    main()
