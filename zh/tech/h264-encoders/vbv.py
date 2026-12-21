"""Run with Python 3, FFmpeg and ffprobe. Temporary files are removed on exit."""
import json
import subprocess
import tempfile
from pathlib import Path

source = "color=black:s=1280x720:r=30:d=2[a];testsrc2=s=1280x720:r=30:d=4[b];[a][b]concat=n=2:v=1:a=0"
rate = 1_500_000

def run(folder, buf, qp):
    path = folder / f"{buf}-{qp}.mp4"
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-f", "lavfi", "-i", source,
           "-c:v", "libx264", "-preset", "veryfast", "-tune", "zerolatency",
           "-threads", "1", "-bf", "0", "-g", "240", "-b:v", str(rate),
           "-maxrate", str(rate), "-bufsize", str(buf),
           "-x264-params", f"scenecut=0:qpmax={qp}:vbv-init=0.9", str(path)]
    log = subprocess.run(cmd, check=True, capture_output=True, text=True).stderr
    if "Error parsing" in log:
        raise ValueError(log)
    raw = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                                  "packet=size,pts_time,flags", "-of", "json", str(path)])
    packets = json.loads(raw)["packets"]
    assert len(packets) == 180
    assert all(abs(float(p["pts_time"]) - i/30) < 1e-5 for i,p in enumerate(packets))
    assert [i for i,p in enumerate(packets) if "K" in p["flags"]] == [0]
    bits = [8*int(p["size"]) for p in packets]
    backlog = peak = 0
    for size in bits:
        backlog = max(0, backlog - rate//30) + size
        peak = max(peak, backlog)
    print(buf, qp, bits[60], max(sum(bits[i:i+3]) for i in range(178)),
          round(sum(bits[60:])/4000, 1), log.count("VBV underflow"),
          round(peak*1000/rate, 1), round(backlog*1000/rate, 1))

if __name__ == "__main__":
    print("buf_bits qpmax cut_bits peak_3_bits motion_kbps underflows peak_ms end_ms")
    with tempfile.TemporaryDirectory() as folder:
        for size in (150000, 750000):
            for cap in (51, 28):
                run(Path(folder), size, cap)
