"""Trusted GitHub operations only; this process never connects to a submitted URL."""
import datetime as dt
import base64
import json
import os
from pathlib import Path
import re
import sys
import struct
import urllib.request
from metadata import REPO, MARK, DEFAULT, comment, encode, from_issue, make_record, safe_url, signature


def gh(path, payload=None):
    req=urllib.request.Request('https://api.github.com/repos/'+REPO+'/'+path,
        data=json.dumps(payload).encode() if payload is not None else None,
        headers={'Authorization':'Bearer '+os.environ['GH_TOKEN'],
                 'Accept':'application/vnd.github+json','User-Agent':'DearLicy-Friends',
                 'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=15) as r: return json.load(r)


def permitted(issue, previous, recent, now):
    """10 minute cooldown per form plus per-hour applicant and repository ceilings."""
    owner=issue['user']['login'].lower()
    def age(row,key):
        return (now - dt.datetime.fromisoformat(row[key].replace('Z','+00:00'))).total_seconds()
    if any(r.get('user',{}).get('login')=='github-actions[bot]' and
           r.get('body','').startswith('<!-- dearlicy-friend-preview -->') and
           age(r,'updated_at')<600 for r in previous):return False
    forms=[r for r in recent if not r.get('pull_request') and r['title'].startswith('[友链]')
           and age(r,'created_at')<=3600 and int(r['number'])<=int(issue['number'])]
    if len(recent)==100 and age(recent[-1],'created_at')<=3600:return False
    return len(forms)<=40 and sum(r['user']['login'].lower()==owner for r in forms)<=4


def approved_record(issue, comments, digest):
    for c in comments:
        if c.get('user',{}).get('login')!='github-actions[bot]' or c['user'].get('type')!='Bot':continue
        body=c.get('body',''); start=body.rfind(MARK)
        if start<0 or not body.endswith(' -->') or len(body)>29200:continue
        try: rec=json.loads(base64.b64decode(body[start+len(MARK):-4],validate=True))
        except (ValueError,TypeError):continue
        if (isinstance(rec,dict) and signature(rec)==digest and rec.get('issue')==int(issue['number'])
                and rec.get('url')==from_issue(issue)): return rec
    raise ValueError('找不到与当前申请一致的已审核预览，请核对指纹和网址。')


def apply(record, root=Path('.')):
    url=safe_url(record['url'],submitted=True)
    file=root/'source/_data/link.yml'; groups=json.loads(file.read_text())
    if any(safe_url(item['link']).rstrip('/')==url.rstrip('/') for g in groups for item in g['link_list']
           if str(item.get('link','')).startswith('https://')):
        raise ValueError('该网址已经收录，无需重复添加。')
    group=next((g for g in groups if g.get('class_name')=='友情链接'),None)
    if group is None:
        group={'class_name':'友情链接','class_desc':'经过站长确认的朋友们。','flink_style':'anzhiyu','link_list':[]}
        groups.insert(0,group)
    num=int(record['issue'])
    if num<=0:raise ValueError('申请编号无效。')
    avatar=DEFAULT
    if record['png']:
        png=base64.b64decode(record['png'],validate=True)
        if (len(png)>12288 or len(png)<32 or png[:16]!=b'\x89PNG\r\n\x1a\n\0\0\0\rIHDR'
             or not all(0<n<=48 for n in struct.unpack('>II',png[16:24]))):
            raise ValueError('图标无效。')
        avatar=f'/art/friends/{num}.png'; path=root/'source'/avatar[1:]
        path.parent.mkdir(exist_ok=True);path.write_bytes(png)
    # Original anzhiyu-flink-list escapes name & descr. No externally supplied HTML,
    # CSS, image URL, template or JavaScript is accepted.
    group['link_list'].append({'name':record['title'],'link':url,'descr':record['description'],
                                'avatar':avatar,'keywords':record['keywords'],'issue':num})
    file.write_text(json.dumps(groups,ensure_ascii=False,indent=2)+'\n')


def run():
    event=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())
    issue=event['issue']; n=int(issue['number']); mode=sys.argv[1]
    if event.get('repository',{}).get('full_name','').lower()!=REPO.lower() or n<1:
        raise ValueError('仓库不匹配。')
    if mode=='gate':
        previous=gh(f'issues/{n}/comments?per_page=100')
        recent=gh('issues?state=all&sort=created&direction=desc&per_page=100')
        yes=permitted(issue,previous,recent,dt.datetime.now(dt.timezone.utc))
        with open(os.environ['GITHUB_OUTPUT'],'a') as f:f.write('ready='+('yes' if yes else 'no')+'\n')
    elif mode=='preview':
        # Static failure strings only. Never log raw remote metadata or exception text.
        try: result=comment(make_record(from_issue(issue),n))
        except Exception:result='自动读取未成功（网址、网络、证书或页面格式不符合要求）。请检查 HTTPS 首页地址后编辑本申请重试。'
        with open(os.environ['GITHUB_OUTPUT'],'a') as f:
            f.write('payload='+base64.b64encode(result.encode()).decode()+'\n')
    elif mode=='reply':
        body=base64.b64decode(os.environ['PAYLOAD'],validate=True).decode()
        if not body or len(body)>29200: raise ValueError('预览输出无效。')
        # Update an existing preview rather than creating a comment on every edit.
        # New URL or title -> old digest no longer matches the current issue.
        live=gh(f'issues/{n}')
        if live['state']!='open' or live.get('body')!=issue.get('body') or live.get('title')!=issue.get('title'):
            return
        rows=gh(f'issues/{n}/comments?per_page=100')
        prefix='<!-- dearlicy-friend-preview -->\n'
        old=next((x for x in rows if x.get('user',{}).get('login')=='github-actions[bot]'
                  and x.get('body','').startswith(prefix)),None)
        if old:
            # Restrict PATCH to the repository issue-comment endpoint.
            cid=int(old['id'])
            req=urllib.request.Request(f'https://api.github.com/repos/{REPO}/issues/comments/{cid}',
                data=json.dumps({'body':prefix+body}).encode(),method='PATCH',
                headers={'Authorization':'Bearer '+os.environ['GH_TOKEN'],'Content-Type':'application/json',
                         'User-Agent':'DearLicy-Friends','Accept':'application/vnd.github+json'})
            with urllib.request.urlopen(req,timeout=15):pass
        else:gh(f'issues/{n}/comments',{'body':prefix+body})
    elif mode=='approve':
        c=event['comment']
        if (c['user']['login'].lower()!=REPO.split('/')[0].lower() or c.get('author_association')!='OWNER'
                or issue.get('state')!='open' or 'pull_request' in issue):
            raise ValueError('只有仓主能确认未关闭的友链申请。')
        m=re.fullmatch(r'/friend-approve ([a-f0-9]{64})',c.get('body','').strip())
        if not m: raise ValueError('收录指令无效。')
        live=gh(f'issues/{n}')
        if live['state']!='open' or from_issue(live)!=from_issue(issue):
            raise ValueError('申请已更改。')
        rows=gh(f'issues/{n}/comments?per_page=100')
        apply(approved_record(live,rows,m[1]))
    else:raise ValueError('未知操作。')

if __name__=='__main__': run()
