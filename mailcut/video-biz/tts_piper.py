# Probe-Ton (nur zum Testen der Szenen): Piper, Absatz für Absatz mit Pause
import wave, sys, subprocess, io
from piper import PiperVoice
from scripts_biz import N
name=sys.argv[1]; lang=name.split('_')[1]
v=PiperVoice.load({'de':'voices/de_DE-thorsten-high.onnx','tr':'voices/tr_TR-dfki-medium.onnx'}[lang])
paras=N[name].split('\n\n'); frames=b''; rate=None
for p in paras:
    buf=io.BytesIO()
    with wave.open(buf,'wb') as w: v.synthesize_wav(p,w)
    buf.seek(0)
    with wave.open(buf,'rb') as r:
        rate=r.getframerate(); frames+=r.readframes(r.getnframes())+b'\x00\x00'*int(rate*0.9)
with wave.open(f'audio/{name}.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(frames)
subprocess.run(['ffmpeg','-v','error','-y','-i',f'audio/{name}.wav','-b:a','160k',f'audio/{name}.mp3'],check=True)
print('ok',name)
