# Post-traitement : audio réel + lecture automatique + transition Morph + avance automatique calée sur la voix
import zipfile, re, json, sys, shutil
src, dst = sys.argv[1], sys.argv[2]
sc = json.load(open('timing.json'))
zin = zipfile.ZipFile(src)
zout = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
NS = (' xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"'
      ' xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main"'
      ' xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main"')
for item in zin.infolist():
    data = zin.read(item.filename)
    m = re.fullmatch(r'ppt/slides/slide(\d+)\.xml', item.filename)
    if m:
        i = int(m.group(1)) - 1
        s = sc[i]
        x = data.decode('utf-8')
        x = x.replace('<a:videoFile r:link=', '<a:audioFile r:link=')
        x = x.replace('<p:sld xmlns:a=', '<p:sld' + NS + ' xmlns:a=', 1)
        mid = re.search(r'<p:cNvPr id="(\d+)" name="Media', x).group(1)
        adv = int(round(s['dur'] * 1000))
        lead = int(s['lead'] * 1000)
        aud = int(s['audio'] * 1000) + 300
        trans = ('<mc:AlternateContent><mc:Choice Requires="p159">'
                 f'<p:transition spd="slow" p14:dur="1200" advClick="1" advTm="{adv}"><p159:morph option="byObject"/></p:transition>'
                 '</mc:Choice><mc:Fallback>'
                 f'<p:transition spd="slow" advClick="1" advTm="{adv}"><p:fade/></p:transition>'
                 '</mc:Fallback></mc:AlternateContent>')
        timing = ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
                  '<p:par><p:cTn id="2" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
                  '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                  f'<p:par><p:cTn id="4" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="{lead}"/></p:stCondLst><p:childTnLst>'
                  f'<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="5" dur="{aud}" fill="hold"/><p:tgtEl><p:spTgt spid="{mid}"/></p:tgtEl></p:cBhvr></p:cmd>'
                  '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
                  '<p:audio><p:cMediaNode vol="90000" showWhenStopped="0"><p:cTn id="6" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>'
                  '<p:endCondLst><p:cond evt="onStopAudio" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:endCondLst></p:cTn>'
                  f'<p:tgtEl><p:spTgt spid="{mid}"/></p:tgtEl></p:cMediaNode></p:audio>'
                  '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>')
        x = x.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + trans + timing, 1)
        data = x.encode('utf-8')
    zout.writestr(item, data)
zout.close()
print('ok', dst)
