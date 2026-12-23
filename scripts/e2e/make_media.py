"""
Generates the media the browser tests play, into public/e2e-media/ (ignored by git).
Synthetic on purpose: no third-party content. The audio is speech-band noise
bursts exactly where the subtitle cues are, so voice auto-sync can be measured.
Usage: python3 scripts/e2e/make_media.py   (needs ffmpeg or `pip install imageio-ffmpeg`)
"""
import os, random, shutil, subprocess

try:
    import imageio_ffmpeg
    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError:
    FFMPEG = shutil.which("ffmpeg") or "ffmpeg"

OUT = "public/e2e-media"
DURATION = 180
os.makedirs(OUT, exist_ok=True)

random.seed(7)
cues, t = [], 2.0
while t < DURATION - 6:
    length = random.choice([0.9, 1.3, 1.8, 2.4, 3.1])
    cues.append((round(t, 2), round(t + length, 2)))
    t += length + random.choice([0.4, 0.8, 1.5, 2.6, 4.0])

def stamp(s, sep):
    ms = int(round(s * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}{sep}{ms % 1000:03}"

with open(f"{OUT}/fr.vtt", "w", encoding="utf-8") as f:
    f.write("WEBVTT\n\n" + "".join(f"{stamp(a, '.')} --> {stamp(b, '.')}\nRéplique {i + 1} <i>française</i>\n\n" for i, (a, b) in enumerate(cues)))
# Deliberately 3 s early and in a legacy code page: import, decoding and sync tests.
with open(f"{OUT}/early.fr.srt", "w", encoding="cp1252") as f:
    f.write("".join(f"{i + 1}\n{stamp(max(0, a - 3), ',')} --> {stamp(max(0.1, b - 3), ',')}\nDécalé n°{i + 1}\n\n" for i, (a, b) in enumerate(cues)))

gate = "+".join(f"between(t,{a},{b})" for a, b in cues)
voice = f"anoisesrc=d={DURATION}:a=0.5:r=48000,highpass=f=300,lowpass=f=3000,volume='{gate}':eval=frame"

def run(*args):
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", *args], check=True)

video = f"testsrc2=size=1280x720:rate=25:duration={DURATION}"
run("-f", "lavfi", "-i", video, "-f", "lavfi", "-i", voice, "-f", "lavfi", "-i", f"sine=frequency=440:duration={DURATION}:sample_rate=48000",
    "-filter_complex", "[0:v]split=2[a][b];[a]scale=1280:720[v720];[b]scale=640:360[v360]",
    "-map", "[v360]", "-map", "[v720]", "-map", "1:a", "-map", "2:a",
    "-c:v", "libx264", "-preset", "veryfast", "-g", "50", "-keyint_min", "50", "-sc_threshold", "0", "-pix_fmt", "yuv420p",
    "-b:v:0", "300k", "-b:v:1", "900k", "-c:a", "aac", "-b:a", "96k",
    "-f", "hls", "-hls_time", "4", "-hls_playlist_type", "vod", "-hls_segment_type", "fmp4",
    "-var_stream_map", "v:0,agroup:a v:1,agroup:a a:0,agroup:a,language:fr,name:fr,default:yes a:1,agroup:a,language:en,name:en",
    "-master_pl_name", "master.m3u8", "-hls_segment_filename", f"{OUT}/%v_%03d.m4s", f"{OUT}/%v.m3u8")
run("-f", "lavfi", "-i", video, "-f", "lavfi", "-i", voice, "-c:v", "libx264", "-preset", "veryfast", "-g", "50",
    "-pix_fmt", "yuv420p", "-b:v", "500k", "-c:a", "aac", "-shortest", "-movflags", "+faststart", f"{OUT}/movie.mp4")
print(f"{len(cues)} cues, media in {OUT}")
