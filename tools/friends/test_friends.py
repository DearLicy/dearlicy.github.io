import datetime as dt
import base64
import io
import json
from pathlib import Path
import socket
import tempfile
import unittest
from unittest.mock import patch
from PIL import Image
import metadata as m
import manage as cli

ISSUE={'number':7,'title':'[友链] 示例','body':'### 网站地址\n\nhttps://docs.example.org/blog/','user':{'login':'Alice'}}
def render_icon():
    b=io.BytesIO(); Image.new('RGB',(128,64),'red').save(b,'PNG');return b.getvalue()

class FriendTests(unittest.TestCase):
    def test_public_form(self):
        self.assertEqual(m.from_issue(ISSUE),'https://docs.example.org/blog/')
        for b in ('','### 网站地址\n\nhttps://a.example/ with extra text',
                  '### 网站地址\n\nhttps://a.example/\n### 网站地址\n\nhttps://b.example/'):
            with self.assertRaises(ValueError):m.from_issue(dict(ISSUE,body=b))

    def test_public_policy(self):
        for url in ('http://example.org/','https://example.org:81/','https://name@example.org/',
                    'https://127.0.0.1/','https://[::1]/','https://a.internal/',
                    'https://site.example/a\n b','file:///tmp/name','https://example.org/x?secret=a'):
            with self.subTest(url=url),self.assertRaises(ValueError):m.safe_url(url,submitted=True)

    def test_mixed_dns_is_rejected(self):
        def rr(val):return (socket.AF_INET,socket.SOCK_STREAM,0,'',(val,443))
        for ip in ('10.0.0.1','169.254.169.254','127.2.3.4','100.64.0.1','224.0.0.1'):
            with patch.object(m.socket,'getaddrinfo',return_value=[rr('8.8.8.8'),rr(ip)]),self.assertRaises(ValueError):
                m.resolve_public('example.org')
        with patch.object(m.socket,'getaddrinfo',return_value=[rr('8.8.8.8')]):self.assertEqual(m.resolve_public('x'),'8.8.8.8')

    def test_redirect_is_revalidated_before_new_socket(self):
        from types import SimpleNamespace
        calls=[]
        def fake(cmd,**kw):
            calls.append(cmd)
            Path(cmd[cmd.index('--dump-header')+1]).write_text('HTTP/1.1 302 Found\nLocation: https://127.0.0.1/not-read\n')
            return SimpleNamespace(returncode=0,stdout=b'302')
        with patch.object(m,'resolve_public',return_value='8.8.8.8'),patch.object(m.subprocess,'run',side_effect=fake),self.assertRaises(ValueError):
            m.retrieve('https://example.org/')
        self.assertEqual(len(calls),1); self.assertIn('example.org:443:8.8.8.8',calls[0]);self.assertIn('--globoff',calls[0]);self.assertNotIn('-L',calls[0])

    def record(self, with_icon=True):
        html='<head><meta content="真实简介" name="description"><meta name="keywords" content="a, b"><title>A &amp; B</title><link rel="icon" href="icon.png"></head><body><title>fake</title>'
        def fixture(url,**kw):
            if not kw:return url,{'content-type':'text/html;charset=utf-8'},html.encode()
            if with_icon:return url,{'content-type':'image/png'},render_icon()
            raise ValueError('not found')
        return m.make_record(m.from_issue(ISSUE),7,fixture)

    def test_fields_local_icon(self):
        r=self.record();self.assertEqual((r['title'],r['description'],r['keywords']),('A & B','真实简介','a, b'))
        self.assertEqual(r['favicon_url'],'https://docs.example.org/blog/icon.png')
        with Image.open(io.BytesIO(base64.b64decode(r['png']))) as im:self.assertEqual(im.size,(48,24));self.assertFalse(im.info)
        self.assertEqual(r['canonical'],r['url']);self.assertFalse(self.record(False)['png'])

    def test_approval_identity_fingerprint_current_url(self):
        r=self.record();r['description']='<b>@Someone</b>'
        c={'user':{'login':'github-actions[bot]','type':'Bot'},'body':m.comment(r)}
        self.assertNotIn('<b>@Someone',c['body'])
        self.assertEqual(cli.approved_record(ISSUE,[c],m.signature(r)),r)
        for issue,rows,d in [(ISSUE,[dict(c,user={'login':'Alice','type':'User'})],m.signature(r)),
                             (ISSUE,[c],'a'*64),(dict(ISSUE,body='### 网站地址\n\nhttps://other.example/'),[c],m.signature(r))]:
            with self.assertRaises(ValueError):cli.approved_record(issue,rows,d)

    def test_native_merge_fallback_and_known_duplicate(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td);(p/'source/_data').mkdir(parents=True);(p/'source/art').mkdir()
            f=p/'source/_data/link.yml';f.write_text('[{"class_name":"原分类","link_list":[]}]')
            r=self.record();cli.apply(r,p);groups=json.loads(f.read_text()); self.assertEqual(groups[1]['class_name'],'原分类')
            self.assertEqual(groups[0]['link_list'][0]['avatar'],'/art/friends/7.png')
            self.assertTrue((p/'source/art/friends/7.png').exists())
            with self.assertRaises(ValueError):cli.apply(r,p)
            fallback=dict(self.record(False),issue=8,url='https://other.example.org/');cli.apply(fallback,p)
            self.assertEqual(json.loads(f.read_text())[0]['link_list'][1]['avatar'],m.DEFAULT)

    def test_bucket_and_cooldown(self):
        now=dt.datetime.now(dt.timezone.utc); stamp=now.isoformat()
        rows=[dict(ISSUE,number=i,created_at=stamp) for i in range(1,5)]
        self.assertTrue(cli.permitted(ISSUE,[],rows,now))
        self.assertFalse(cli.permitted(ISSUE,[],rows+[dict(ISSUE,created_at=stamp)],now))
        bot={'user':{'login':'github-actions[bot]'},'body':'<!-- dearlicy-friend-preview -->','updated_at':stamp}
        self.assertFalse(cli.permitted(ISSUE,[bot],[],now))
