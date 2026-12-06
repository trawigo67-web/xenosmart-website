"""Absatzanfänge per Whisper-Wortzeiten finden (faster-whisper small, CPU)."""
import sys, json, re, unicodedata
from faster_whisper import WhisperModel
from scripts_biz import N
k = sys.argv[1]; lang = k.split('_')[1]
norm = lambda w: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', w.lower().replace('ı', 'i')).encode('ascii', 'ignore').decode())
m = WhisperModel('small', device='cpu', compute_type='int8')
import subprocess, numpy as np
pcm = subprocess.run(['ffmpeg','-v','error','-i',f'audio/{k}.mp3','-f','s16le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
segs, _ = m.transcribe(audio, language=lang, word_timestamps=True, vad_filter=False, beam_size=1)
words = [(norm(w.word), w.start, w.end) for s in segs for w in s.words if norm(w.word)]
json.dump(words, open(f'audio/{k}.words.json', 'w'))
paras = N[k].split('\n\n'); out = [0.0]; pos = 0
for p in paras[1:]:
    first = [norm(x) for x in p.split()[:4] if norm(x)]
    best = None
    for i in range(pos, min(len(words), pos + 400)):
        sc = sum(1 for j, f in enumerate(first) if i + j < len(words) and (words[i + j][0] == f or words[i + j][0][:4] == f[:4]))
        if sc >= 2 and (best is None or sc > best[0]): best = (sc, i)
        if best and best[0] == len(first): break
    if best:
        i = best[1]; pos = i + 1
        prev_end = words[i - 1][2] if i > 0 else 0
        out.append(round((prev_end + words[i][1]) / 2, 2))
    else: out.append(None)
print(json.dumps(out))
json.dump(out, open(f'audio/{k}.starts.json', 'w'))
