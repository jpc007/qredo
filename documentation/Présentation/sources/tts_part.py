import json,sys,soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('/home/claude/tts/kokoro.onnx','/home/claude/tts/voices.bin')
sc=json.load(open('scenes.json'))[int(sys.argv[1]):]
for s in sc:
    a,sr=k.create(s['text'],voice='ff_siwis',speed=0.9,lang='fr-fr')
    sf.write(f"audio/{s['id']}.wav",a,sr); print(s['id'],round(len(a)/sr,1),flush=True)
