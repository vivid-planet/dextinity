# Puts the icons into the stylesheet and drops the old .woff copies, to keep the number of files low
import glob,os,re,sys,urllib.parse
a=sys.argv[1]+'/assets/'
def r(m): return 'url("data:image/svg+xml,'+urllib.parse.quote(open(a+m[1],encoding='utf8').read(),safe=" =:/'<>;,()")+'#icon")'
for f in glob.glob(a+'*.css'):
    t=open(f,encoding='utf8').read()
    t,n=re.subn(r'url\("?\./([^)#"]+\.svg)#icon"?\)',r,t)
    t=re.sub(r',\s*url\([^)]+\.woff\)\s*format\([^)]*\)','',t)
    open(f,'w',encoding='utf8').write(t); print(f,n)
used=''.join(open(f,encoding='utf8').read() for f in glob.glob(a+'*.js')+glob.glob(a+'*.css'))
for f in glob.glob(a+'*.svg')+glob.glob(a+'*.woff*'):
    if os.path.basename(f) not in used: os.remove(f)
