"""Bounded HTTPS reader for the DearLicy/TDK field contract. No web server."""
import base64
import hashlib
import html
from html.parser import HTMLParser
import io
import ipaddress
import json
from pathlib import Path
import re
import socket
import subprocess
import tempfile
import unicodedata
from urllib.parse import urljoin, urlsplit, urlunsplit

REPO = 'DearLicy/dearlicy.github.io'
MARK = '<!-- dearlicy-friend:v1:'
DEFAULT = '/art/mark.svg'


def clean(value, limit):
    return ' '.join(''.join(c for c in str(value) if unicodedata.category(c) not in ('Cc','Cf')).split())[:limit].strip()


def safe_url(value, *, submitted=False):
    if (not isinstance(value, str) or len(value) > 768 or
            re.search(r'[\s\x00-\x1f\x7f\\<>"\'\x60]', value)):
        raise ValueError('请填写单行 HTTPS 网址。')
    p = urlsplit(value)
    host = (p.hostname or '').lower()
    if (p.scheme != 'https' or not host or p.port not in (None, 443) or
            '@' in p.netloc or not host.isascii() or len(host) > 253 or
            not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}',host) or
            host.endswith(('.localhost','.local','.internal','.home.arpa','.test','.invalid','.onion')) or
            (submitted and (p.query or p.fragment))):
        raise ValueError('仅支持公开域名的 HTTPS 首页，不接受账号、非标准端口或带参数的申请。')
    if not (p.path+p.query).isascii() or re.search(r'%(?:0[0-9a-f]|1[0-9a-f]|7f)',p.path+p.query,re.I):
        raise ValueError('请使用规范编码的网址。')
    return urlunsplit(('https',host,p.path or '/',p.query,''))


def from_issue(issue):
    if not issue.get('title','').startswith('[友链]') or 'pull_request' in issue:
        raise ValueError('不是友链申请。')
    b = issue.get('body') or ''
    m = re.findall(r'^### 网站地址\s*\n\s*([^\s]+)\s*(?=\n###|\Z)', b.replace('\r',''),re.M)
    if len(b)>4096 or len(m)!=1: raise ValueError('请用友链申请表单填写一个网址。')
    return safe_url(m[0],submitted=True)


def resolve_public(host):
    found = []
    for family, _, _, _, sa in socket.getaddrinfo(host,443,type=socket.SOCK_STREAM):
        ip = ipaddress.ip_address(sa[0])
        transition = (ip.version == 6 and (ip.ipv4_mapped or ip.sixtofour or ip.teredo or
                       ip in ipaddress.ip_network('64:ff9b::/96') or ip in ipaddress.ip_network('64:ff9b:1::/48')))
        if not ip.is_global or ip.is_multicast or ip.is_reserved or transition:
            raise ValueError('站点解析不符合公网要求。')
        found.append(str(ip))
    if not found: raise ValueError('无法解析公开站点。')
    return sorted(set(found),key=lambda x: ':' in x)[0]


def retrieve(url, *, limit=384*1024):
    for hop in range(4):
        url=safe_url(url); host=urlsplit(url).hostname; ip=resolve_public(host)
        addr='['+ip+']' if ':' in ip else ip
        with tempfile.TemporaryDirectory() as td:
            head, body=Path(td)/'headers', Path(td)/'body'
            cmd=['curl','--disable','--globoff','--silent','--noproxy','*','--proto','=https','--tlsv1.2',
                 '--connect-timeout','3','--max-time','8','--max-filesize',str(limit),
                 '--resolve',f'{host}:443:{addr}','--user-agent','DearLicy-FriendLinks/1.0',
                 '--header','Accept-Encoding: identity','--dump-header',str(head),'--output',str(body),
                 '--write-out','%{http_code}','--url',url]
            res=subprocess.run(cmd,capture_output=True,timeout=11,check=False)
            if res.returncode or not head.exists() or head.stat().st_size>128*1024:
                raise ValueError('网站未响应、证书无效或内容过大。')
            headers={}
            for line in head.read_text('iso-8859-1').splitlines():
                if line.startswith('HTTP/'): headers.clear()
                elif ':' in line:
                    k,v=line.split(':',1);headers[k.lower()]=v.strip()
            if res.stdout in (b'301',b'302',b'303',b'307',b'308') and headers.get('location'):
                url=urljoin(url, headers['location']);continue
            if res.stdout!=b'200' or not body.exists() or body.stat().st_size>limit:
                raise ValueError('网站没有返回可用内容。')
            return url, headers, body.read_bytes()
    raise ValueError('重定向次数过多。')


class Head(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title='';self.intitle=False;self.done=False;self.meta={};self.icons=[];self.canonical=''
    def handle_starttag(self, tag, attrs):
        if tag=='body': self.done=True
        if self.done:return
        a=dict(attrs); rel=(a.get('rel') or '').lower().split()
        if tag=='title':self.intitle=True
        elif tag=='meta':
            k=(a.get('name') or a.get('property') or '').lower()
            if k in {'description','keywords','og:description','og:title'} and a.get('content'):
                self.meta.setdefault(k,a['content'])
        elif tag=='link' and a.get('href'):
            if 'canonical' in rel and not self.canonical: self.canonical=a['href']
            if ('icon' in rel or 'apple-touch-icon' in rel) and len(self.icons)<8:
                self.icons.append((0 if 'icon' in rel else 1,a['href']))
    def handle_endtag(self, tag):
        if tag=='title':self.intitle=False
        if tag=='head':self.done=True
    def handle_data(self,s):
        if self.intitle and not self.done and len(self.title)<250:self.title+=s


def icon_png(data):
    from PIL import Image
    with Image.open(io.BytesIO(data),formats=['PNG','ICO','JPEG','WEBP','GIF']) as im:
        if im.width*im.height>1024*1024: raise ValueError('过大的图标')
        im.thumbnail((48,48))
        # Recreate fresh pixels: never publish source metadata, SVG, or appended bytes.
        fresh=Image.new('RGBA',im.size);fresh.paste(im.convert('RGBA'))
        b=io.BytesIO();fresh.save(b,'PNG')
        return base64.b64encode(b.getvalue()).decode('ascii')


def make_record(url, number, fetch=retrieve):
    url=safe_url(url,submitted=True)
    end,headers,raw=fetch(url)
    mime=headers.get('content-type','').lower()
    if mime.split(';')[0].strip() not in ('text/html','application/xhtml+xml'):
        raise ValueError('目标不是 HTML 首页。')
    charset=re.search(r'charset\s*=\s*["\x27]?([a-z0-9_-]+)',mime+' '+raw[:2048].decode('ascii','ignore').lower())
    enc=(charset[1] if charset else 'utf-8')
    if enc not in ('gbk','gb2312','gb18030','big5','iso-8859-1','windows-1252','utf-8'): enc='utf-8'
    parser=Head();parser.feed(raw.decode(enc,'replace'))
    title=clean(parser.title or parser.meta.get('og:title') or urlsplit(url).hostname,70)
    descr=clean(parser.meta.get('description') or parser.meta.get('og:description',''),160)
    icons=sorted(parser.icons,key=lambda x:x[0])[:2]+[(9,'/favicon.ico')]
    icon=''; icon_url=''
    for _,href in icons:
        try:
            iurl=safe_url(urljoin(end,href))
            final,_,data=fetch(iurl,limit=192*1024)
            icon=icon_png(data);icon_url=final;break
        except (ValueError,OSError,TimeoutError,subprocess.SubprocessError,RuntimeError): continue
    canonical=end
    if parser.canonical:
        try: canonical=safe_url(urljoin(end,parser.canonical))
        except ValueError:pass
    return {'issue':int(number),'url':url,'title':title,'description':descr,
            'keywords':clean(parser.meta.get('keywords',''),120),'canonical':canonical,
            'favicon_url':icon_url,'png':icon}


def encode(obj):
    return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()


def signature(record): return hashlib.sha256(encode(record)).hexdigest()


def comment(record):
    v=lambda s:html.escape(s).replace('@','&#64;')
    lines='\n'.join(label+'：'+v(record[key] or '无') for label,key in (
        ('网址','url'),('名称','title'),('简介','description'),('关键词','keywords'),
        ('规范地址','canonical'),('图标来源','favicon_url')))
    encoded=base64.b64encode(encode(record)).decode()
    return (f'已从申请网址提取资料（尚未收录）。\n\n<pre>{lines}</pre>\n\n'
            f'仓主确认后，请单独回复：\n\n`/friend-approve {signature(record)}`\n\n'
            f'{MARK}{encoded} -->')
