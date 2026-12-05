import re,html,sys
t=open(sys.argv[1],encoding='utf-8',errors='ignore').read()
t=re.sub(r'<(script|style|svg|noscript)[^>]*>.*?</\1>','',t,flags=re.S|re.I)
t=re.sub(r'</t[dh]>',' | ',t)
t=re.sub(r'</(tr|p|li|h\d|div|br)>','\n',t)
t=re.sub(r'<[^>]+>',' ',t)
t=html.unescape(t)
t=re.sub(r'[ \t\xa0]+',' ',t)
t=re.sub(r'\n\s*\n+','\n',t)
a=int(sys.argv[2]) if len(sys.argv)>2 else 0
b=int(sys.argv[3]) if len(sys.argv)>3 else len(t)
print(t[a:b])
