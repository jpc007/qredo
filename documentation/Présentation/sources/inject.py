import base64,json
N='/home/claude/pres/npm/node_modules/'
F=[('Archivo',w,f'@fontsource/archivo/files/archivo-latin-{w}-normal.woff2') for w in (600,800,900)]+\
  [('IBM Plex Sans',w,f'@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-{w}-normal.woff2') for w in (400,500,600)]+\
  [('IBM Plex Mono',500,'@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2')]
def page(data):
    t=open('/home/claude/pres/template.html',encoding='utf-8').read()
    css=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode(open(N+p,'rb').read()).decode()}) format('woff2')}}" for n,w,p in F)
    return t.replace('/*FONTS*/',css).replace('/*GSAP*/',open(N+'gsap/dist/gsap.min.js',encoding='utf-8').read()).replace('/*SCENES*/[]',json.dumps(data,ensure_ascii=False))
