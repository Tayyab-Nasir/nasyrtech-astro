"""Verify the published head declaration, without making a connection to the CDN."""
from html.parser import HTMLParser
from pathlib import Path
import argparse

EXPECTED = {'rel':'preconnect','href':'https://d8j0ntlcm91z4.cloudfront.net'}
class Hints(HTMLParser):
    def __init__(self):
        super().__init__();self.head=False;self.hints=[]
    def handle_starttag(self, tag, attrs):
        if tag=='head': self.head=True
        data=dict(attrs)
        if self.head and tag=='link' and 'preconnect' in (data.get('rel') or '').lower().split():self.hints.append(data)
    def handle_endtag(self, tag):
        if tag=='head':self.head=False

def declarations(root):
    urls=Path(__file__).with_name('publication-2026-11-28.txt').read_text(encoding='ascii').splitlines()
    entries=[(x,root/x.strip('/')/'index.html') for x in urls]+[('404.html',root/'404.html')]
    failures=[]
    for url,f in entries:
        h=Hints();h.feed(f.read_text(encoding='utf8').partition('</head>')[0]+'</head>')
        if h.hints!=[EXPECTED]:failures.append((url,h.hints))
    print(f'{len(entries)-len(failures)}/{len(entries)} approved CDN preconnect declarations; first missing/different: {failures[:2]}; zero external requests')
    return not failures
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('client',type=Path);raise SystemExit(not declarations(p.parse_args().client))
