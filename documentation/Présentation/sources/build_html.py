import json, subprocess, soundfile as sf, os
TOTAL = 360.0
LEAD = 1.3          # la voix démarre après l'entrée du titre
sc = json.load(open('scenes.json'))
os.makedirs('out/audio', exist_ok=True)
for s in sc:
    w = f"audio/{s['id']}.wav"
    s['audio'] = sf.info(w).duration
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-af', 'apad=pad_dur=0.2', '-codec:a', 'libmp3lame', '-b:a', '128k', f"out/audio/{s['id']}.mp3"], check=True)
base = sum(s['audio'] + LEAD for s in sc)
pad = (TOTAL - base) / len(sc)
assert pad > 0.8, f"narration trop longue : {base:.1f}s"
for s in sc:
    s['lead'] = LEAD
    s['dur'] = round(s['audio'] + LEAD + pad, 2)
drift = TOTAL - sum(s['dur'] for s in sc)
sc[-1]['dur'] = round(sc[-1]['dur'] + drift, 2)
import re
for s in sc:
    if s['layout'] in ('duo',) and not s.get('points'): s['sub'] = re.split(r'(?<=[.?!])\s', s['text'])[0]
data = [{k: s[k] for k in s if k not in ('text', 'audio')} for s in sc]
from inject import page; html = page(data)
open('out/QREDO-presentation.html', 'w', encoding='utf-8').write(html)
json.dump(sc, open('timing.json', 'w'), ensure_ascii=False, indent=1)
json.dump([{'id': s['id'], 'titre': s['title'], 'texte': s['text']} for s in sc], open('out/voix_off.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
fmt = lambda x: f"{int(x//60)}:{int(x%60):02d}"
t, lines = 0, ['QREDO – Storyboard et texte de la voix off', f'Durée totale : {fmt(TOTAL)}', '']
for n, s in enumerate(sc, 1):
    lines += [f"{n:02d}. {fmt(t)} – {fmt(t+s['dur'])}  {s['title']}  ({s['kicker']})",
              f"    Images : {', '.join(s['imgs'])}", f"    Voix off : {s['text']}", '']
    t += s['dur']
open('out/QREDO-storyboard-voix-off.txt', 'w', encoding='utf-8').write('\n'.join(lines))
print(f"narration {sum(s['audio'] for s in sc):.1f}s, pad {pad:.2f}s, total {sum(s['dur'] for s in sc):.1f}s")
