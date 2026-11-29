"""Decode the local delivery files and capture Chrome while a real wheel drives the page."""

import base64
import hashlib
import json
import shutil
import statistics
import subprocess
import tempfile
import time
from bisect import bisect_right
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import expect

from scroll_checks import RUNWAY, VIEW, film_ready, observe_decoder, sample, walk_distance
from site_checks import DEMO, ROOT, fetch


def run_media(executable, *arguments):
    binary = shutil.which(executable)
    if not binary:
        raise RuntimeError(f"Install {executable} on PATH to check and record the delivered media")
    result = subprocess.run([binary, "-v", "error", *map(str, arguments)], capture_output=True, timeout=100)
    if result.returncode:
        raise AssertionError(result.stderr.decode("utf-8", errors="replace"))
    return result.stdout


def encoded_films(review):
    outcomes = {}
    with tempfile.TemporaryDirectory(prefix="matchday-film-audit-") as temp:
        for orientation, size in (("wide", [1600, 900]), ("tall", [720, 1520])):
            path = DEMO + "art/walkout-" + orientation + ".mp4"
            status, _, data = fetch(review.base, path)
            assert status == 200 and data[4:8] == b"ftyp", (status, path)
            local = Path(temp) / (orientation + ".mp4")
            local.write_bytes(data)
            metadata = json.loads(
                run_media(
                    "ffprobe",
                    "-show_entries",
                    "stream=codec_type,codec_name,width,height,avg_frame_rate,nb_frames,pix_fmt,duration:frame=key_frame,best_effort_timestamp_time",
                    "-of",
                    "json",
                    local,
                )
            )
            (stream,) = metadata["streams"]
            assert stream["codec_name"] == "h264" and stream["pix_fmt"] == "yuv420p", stream
            assert [stream["width"], stream["height"]] == size and stream["avg_frame_rate"] == "60/1", stream
            frames = metadata["frames"]
            assert len(frames) == int(stream["nb_frames"]) == 504, stream
            timecodes = [float(frame["best_effort_timestamp_time"]) for frame in frames]
            assert all(abs(b - a - 1 / 60) < 0.00002 for a, b in zip(timecodes, timecodes[1:])), timecodes
            keys = [i for i, frame in enumerate(frames) if frame["key_frame"]]
            key_gap = max(b - a for a, b in zip(keys, keys[1:] + [len(frames)]))
            # Generate a signature and pixel difference for every sequentially decoded source frame.
            decoded = run_media(
                "ffmpeg",
                "-i",
                local,
                "-an",
                "-vf",
                "scale=72:48:flags=area",
                "-pix_fmt",
                "rgb24",
                "-f",
                "rawvideo",
                "pipe:1",
            )
            bytes_per_frame = 72 * 48 * 3
            assert len(decoded) == len(frames) * bytes_per_frame
            signatures, consecutive = [], []
            previous = None
            for index in range(len(frames)):
                chunk = decoded[index * bytes_per_frame : (index + 1) * bytes_per_frame]
                signatures.append(hashlib.sha256(chunk).digest())
                picture = Image.frombytes("RGB", (72, 48), chunk)
                if previous is not None:
                    delta = ImageChops.difference(previous, picture)
                    consecutive.append(round(statistics.mean(ImageStat.Stat(delta).mean), 3))
                previous = picture
            per_quarter = [len(set(signatures[i : i + 126])) for i in range(0, len(frames), 126)]
            assert min(per_quarter) >= 110, (orientation, per_quarter)
            assert all(statistics.median(consecutive[i : i + 21]) > 0.18 for i in range(0, 231, 21)), (
                consecutive
            )
            fast_start = 0 < data.find(b"moov") < data.find(b"mdat")
            assert fast_start
            outcomes[orientation] = {
                "source": path,
                "bytes": len(data),
                "SHA256": hashlib.sha256(data).hexdigest(),
                "codec": stream["codec_name"],
                "size": size,
                "seconds": float(stream["duration"]),
                "frames": len(frames),
                "fps": 60,
                "keyframes": len(keys),
                "longestKeyIntervalFrames": key_gap,
                "fastStart": fast_start,
                "distinctDecodedFrameCount": len(set(signatures)),
                "distinctFramesInEachQuarter": per_quarter,
                "medianConsecutivePixelDelta": statistics.median(consecutive),
                "maximumConsecutivePixelDelta": max(consecutive),
            }
    return outcomes


def record_scroll(review):
    output = review.artifacts / "scroll-preview.mp4"
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="matchday-screen-") as temp:
        directory = Path(temp)
        captures, landmarks = [], []
        with review.visit(demo=True, width=1280, height=720) as (page, _):
            observe_decoder(page)
            page.goto(review.base + DEMO + "?motion=full")
            film_ready(page)
            sample(page)
            page.mouse.move(700, 397)
            route = walk_distance(page)
            session = page.context.new_cdp_session(page)

            def receive(event):
                number = len(captures)
                stamp = event["metadata"]["timestamp"]
                name = f"screen-{number:05d}.jpg"
                (directory / name).write_bytes(base64.b64decode(event["data"]))
                captures.append((name, stamp))
                session.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})

            session.on("Page.screencastFrame", receive)
            session.send(
                "Page.startScreencast",
                {"format": "jpeg", "quality": 85, "maxWidth": 1280, "maxHeight": 720, "everyNthFrame": 1},
            )
            page.wait_for_timeout(500)
            offset = page.evaluate("scrollY")

            def wheel_sequence(start, end, seconds, steps):
                nonlocal offset
                clock = time.monotonic()
                for index in range(1, steps + 1):
                    fraction = start + (end - start) * index / steps
                    target = round(route["start"] + fraction * route["length"])
                    page.mouse.wheel(0, target - offset)
                    offset = target
                    wait = clock + seconds * index / steps - time.monotonic()
                    if wait > 0:
                        page.wait_for_timeout(wait * 1000)
                if end < 1:
                    state, _ = sample(page)
                    landmarks.append(
                        {
                            "direction": "forward" if end > start else "reverse",
                            "progress": state["progress"],
                            "decodedSeconds": state["decodedSeconds"],
                        }
                    )

            wheel_sequence(0, 0.82, 6.2, 90)
            page.wait_for_timeout(350)
            wheel_sequence(0.82, 0.64, 1.25, 22)
            page.wait_for_timeout(240)
            wheel_sequence(0.64, 1, 2.8, 42)
            expect(page.locator(VIEW)).to_have_attribute("data-scene", "overview")
            pin = page.locator('[data-stand-hit="north"]')
            expect(pin).to_be_in_viewport()
            pin.hover()
            expect(page.locator(VIEW)).to_have_attribute("data-hover-zone", "north")
            page.wait_for_timeout(850)
            ended = time.time()
            session.send("Page.stopScreencast")
            session.detach()
            assert page.locator(RUNWAY).get_attribute("data-chapter") == "ground"
        assert len(captures) >= 65, ("Few delivered browser compositor frames", len(captures))
        # CDP can dispatch the acknowledgement of one frame inside another event.
        # Chrome's presentation timestamps determine display order in the recording.
        delivered = len(captures)
        frames_by_time = {stamp: name for name, stamp in captures}
        captures = [(frames_by_time[stamp], stamp) for stamp in sorted(frames_by_time)]
        timestamps = [entry[1] for entry in captures] + [max(ended, captures[-1][1] + 0.04)]
        span = timestamps[-1] - timestamps[0]
        assert 8 < span < 35 and all(a <= b for a, b in zip(timestamps, timestamps[1:])), (
            len(captures),
            span,
        )
        # At each 25 Hz output tick use the real compositor frame visible at that instant.
        # This preserves pauses without accumulating the image demuxer's timestamp rounding.
        manifest = ["ffconcat version 1.0"]
        for index in range(round(span * 25)):
            stamp = timestamps[0] + index / 25
            frame = bisect_right(timestamps, stamp) - 1
            manifest.append(f"file '{captures[frame][0]}'")
        timeline = directory / "timeline.ffconcat"
        timeline.write_text("\n".join(manifest) + "\n", encoding="ascii")
        ready = directory / "scroll-preview.mp4"
        run_media(
            "ffmpeg",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            timeline,
            "-vf",
            "fps=25,format=yuv420p",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "24",
            "-maxrate",
            "2400k",
            "-bufsize",
            "4800k",
            "-movflags",
            "+faststart",
            "-an",
            ready,
        )
        (stream,) = json.loads(
            run_media(
                "ffprobe",
                "-show_entries",
                "stream=width,height,avg_frame_rate,nb_frames,duration,codec_name",
                "-of",
                "json",
                ready,
            )
        )["streams"]
        assert stream["codec_name"] == "h264" and [stream["width"], stream["height"]] == [1280, 720], stream
        assert abs(float(stream["duration"]) - span) < 0.15, (span, stream)
        shutil.copyfile(ready, output)
    absolute = output.resolve()
    return {
        "file": absolute.relative_to(ROOT).as_posix() if absolute.is_relative_to(ROOT) else str(absolute),
        "viewport": [1280, 720],
        "capture": "Chrome compositor, CDP Page.startScreencast",
        "input": "154 native wheel events, forward/reverse/forward, ending on hovered N12",
        "observedFilmLandmarks": landmarks,
        "deliveredCompositorFrames": delivered,
        "distinctPresentationTimes": len(captures),
        "encodedFrames": int(stream["nb_frames"]),
        "fps": 25,
        "seconds": float(stream["duration"]),
        "bytes": output.stat().st_size,
    }
