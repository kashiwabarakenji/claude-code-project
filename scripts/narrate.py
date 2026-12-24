"""ナレーション音声を合成する。

  pip install pyopenjtalk-plus numpy   (ffmpeg も必要)
  python scripts/narrate.py

入力: src/platonic/narration.json  (read があれば text の代わりに読み上げる)
出力: public/narration/<id>.mp3, src/platonic/durations.json (秒)

別の音声に差し替える場合は、同じ名前で音声を置き、durations.json を更新すれば
映像側のタイミングは自動で追従する。
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import pyopenjtalk

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "narration"
TARGET_RMS = 0.23  # 完成動画で約 -16 LUFS
PEAK = 0.85
SPEED = 1.1

lines = json.loads((ROOT / "src/platonic/narration.json").read_text(encoding="utf-8"))
OUT.mkdir(parents=True, exist_ok=True)
durations = {}
for line in lines:
    text = line.get("read", line["text"])
    wave, rate = pyopenjtalk.tts(text, speed=SPEED)
    active = np.flatnonzero(np.abs(wave) > np.abs(wave).max() * 0.01)
    wave = wave[max(0, active[0] - rate // 50) : active[-1] + rate // 10]  # 前後の無音を詰める
    voiced = wave[np.abs(wave) > np.abs(wave).max() * 0.05]
    gain = TARGET_RMS / np.sqrt(np.mean(voiced**2))
    pcm = (wave * gain).astype("<f4").tobytes()
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
         "-af", f"alimiter=limit={PEAK}:level=false",  # はみ出す山だけを抑える
         "-codec:a", "libmp3lame", "-b:a", "96k", str(OUT / f"{line['id']}.mp3")],
        input=pcm, check=True)
    durations[line["id"]] = round(len(wave) / rate, 3)
    print(f"{line['id']:7}{durations[line['id']]:6.2f}s  {pyopenjtalk.g2p(text, kana=True)}")

(ROOT / "src/platonic/durations.json").write_text(json.dumps(durations, indent=2) + "\n")
print("合計", round(sum(durations.values()), 1), "秒")
