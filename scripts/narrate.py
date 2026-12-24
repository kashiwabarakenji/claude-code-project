"""ナレーション音声を合成する。

  pip install pyopenjtalk-plus numpy   (ffmpeg も必要)
  python scripts/narrate.py platonic truncation ...   (省略時は全動画)

入力: src/videos/<動画>/narration.json  (read があれば text の代わりに読み上げる)
出力: public/narration/<動画>/<id>.mp3, src/videos/<動画>/durations.json (秒)

別の音声に差し替える場合は、同じ名前で音声を置き、durations.json を更新すれば
映像側のタイミングは自動で追従する。
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import pyopenjtalk

ROOT = Path(__file__).resolve().parent.parent
VIDEOS = ROOT / "src" / "videos"
TARGET_RMS = 0.23  # 完成動画で約 -16 LUFS
PEAK = 0.85
SPEED = 1.1


def synthesize(text: str, path: Path) -> float:
    """音声を path に書き、長さ（秒）を返す"""
    wave, rate = pyopenjtalk.tts(text, speed=SPEED)
    active = np.flatnonzero(np.abs(wave) > np.abs(wave).max() * 0.01)
    wave = wave[max(0, active[0] - rate // 50) : active[-1] + rate // 10]  # 前後の無音を詰める
    voiced = wave[np.abs(wave) > np.abs(wave).max() * 0.05]
    gain = TARGET_RMS / np.sqrt(np.mean(voiced**2))
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
         "-af", f"alimiter=limit={PEAK}:level=false",  # はみ出す山だけを抑える
         "-codec:a", "libmp3lame", "-b:a", "96k", str(path)],
        input=(wave * gain).astype("<f4").tobytes(), check=True)
    return round(len(wave) / rate, 3)


for video in sys.argv[1:] or sorted(p.parent.name for p in VIDEOS.glob("*/narration.json")):
    lines = json.loads((VIDEOS / video / "narration.json").read_text(encoding="utf-8"))
    out = ROOT / "public" / "narration" / video
    out.mkdir(parents=True, exist_ok=True)
    durations = {}
    for line in lines:
        text = line.get("read", line["text"])
        durations[line["id"]] = synthesize(text, out / f"{line['id']}.mp3")
        print(f"{line['id']:7}{durations[line['id']]:6.2f}s  {pyopenjtalk.g2p(text, kana=True)}")
    (VIDEOS / video / "durations.json").write_text(json.dumps(durations, indent=2) + "\n")
    print(f"== {video}: 合計 {sum(durations.values()):.1f} 秒")
