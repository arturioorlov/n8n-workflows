"""Private FFmpeg worker for the subtitles workflow. Requires Python 3.10+."""
import base64
import hmac
import json
import math
import os
import subprocess
import tempfile
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

MAX_BYTES = 96 * 1024 * 1024


def decode(value, kind):
    data = base64.b64decode(value, validate=True)
    if kind == "mp4" and data[4:8] != b"ftyp":
        raise ValueError("Expected MP4")
    if kind == "png" and not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("Expected PNG")
    return data


def ffmpeg(directory, *args):
    subprocess.run(
        ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y", *args],
        cwd=directory, check=True, timeout=150, stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def render(payload, folder):
    (folder / "avatar.mp4").write_bytes(decode(payload["avatar"], "mp4"))
    srt = payload["srt"]
    if not isinstance(srt, str) or len(srt) > 60000 or " --> " not in srt:
        raise ValueError("Invalid captions")
    (folder / "words.srt").write_text(srt, encoding="utf-8")
    slides = payload["slides"]
    if not 1 <= len(slides) <= 8:
        raise ValueError("Invalid slide count")
    manifest = ["ffconcat version 1.0"]
    for index, slide in enumerate(slides):
        duration = float(slide["duration"])
        if not math.isfinite(duration) or not 0 < duration <= 120:
            raise ValueError("Invalid duration")
        name = f"frame-{index}.png"
        (folder / name).write_bytes(decode(slide["png"], "png"))
        manifest.extend([f"file {name}", f"duration {duration:.3f}"])
    manifest.append(f"file frame-{len(slides)-1}.png")
    (folder / "frames.txt").write_text("\n".join(manifest) + "\n", encoding="ascii")
    # Keep the speaker in the lower panel. Hold the last illustration until audio ends.
    graph = (
        "[0:v]scale=720:820:force_original_aspect_ratio=increase,crop=720:820,"
        "setsar=1,fps=25[speaker];"
        "[1:v]scale=720:460:force_original_aspect_ratio=increase,crop=720:460,"
        "setsar=1,fps=25,tpad=stop_mode=clone:stop_duration=120[art];"
        "[art][speaker]vstack=inputs=2:shortest=1,"
        "subtitles=words.srt:force_style='FontSize=18,Alignment=2,MarginV=22,Outline=2'[out]"
    )
    ffmpeg(folder, "-f", "mov", "-i", "avatar.mp4", "-f", "concat", "-safe", "1",
           "-i", "frames.txt", "-filter_complex", graph, "-map", "[out]", "-map", "0:a:0",
           "-t", "120", "-shortest", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", "result.mp4")


def mix(payload, folder):
    bed = Path(os.environ["STUDIO_BED"]).resolve(strict=True)
    (folder / "cut.mp4").write_bytes(decode(payload["video"], "mp4"))
    ffmpeg(folder, "-f", "mov", "-i", "cut.mp4", "-stream_loop", "-1", "-i", str(bed),
           "-filter_complex", "[1:a]volume=0.10[bed];[0:a][bed]amix=inputs=2:duration=first:normalize=0[a]",
           "-map", "0:v", "-map", "[a]", "-t", "120", "-c:v", "copy", "-c:a", "aac",
           "-movflags", "+faststart", "result.mp4")


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        auth = self.headers.get("Authorization", "").encode()
        if not hmac.compare_digest(auth, self.server.authorization):
            return self.send_error(403)
        action = {"/render": render, "/mix": mix}.get(self.path)
        if not action:
            return self.send_error(404)
        try:
            self.connection.settimeout(180)
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BYTES:
                return self.send_error(413)
            payload = json.loads(self.rfile.read(size))
            with tempfile.TemporaryDirectory() as path:
                folder = Path(path)
                action(payload, folder)
                video = (folder / "result.mp4").read_bytes()
        except subprocess.SubprocessError:
            return self.send_error(500, "FFmpeg rendering failed")
        except (KeyError, ValueError, TypeError, OSError, OverflowError):
            return self.send_error(400, "Check media input and renderer configuration")
        self.send_response(200)
        self.send_header("Content-Type", "video/mp4")
        self.send_header("Content-Disposition", 'attachment; filename="studio.mp4"')
        self.send_header("Content-Length", str(len(video)))
        self.end_headers()
        self.wfile.write(video)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    key = os.environ.get("STUDIO_TOKEN", "")
    if len(key) < 32 or not key.isascii() or not key.isalnum():
        raise SystemExit("Set STUDIO_TOKEN to at least 32 random ASCII letters or digits")
    with HTTPServer(("127.0.0.1", 8789), Handler) as service:
        service.authorization = ("Bearer " + key).encode()
        service.serve_forever()
