# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.58.0"]
# ///
"""Render both scroll films and six stills from the running Astro dev server.

Requires Chrome and FFmpeg with libx264 and libwebp. Render into a staging
folder first, then review the clips and copy them into the public image folder.
"""
import argparse
import base64
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--base", required=True, help="Local Astro dev origin serving the TypeScript modules")
parser.add_argument("--output", type=Path, required=True)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)

# Keep capture outside the production application. The UI and seat labels
# normally sit on different DOM layers, so the recording only needs the canvas.
setup = """async () => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, options, ...rest) {
        if (type === 'webgl2') options = {...options, preserveDrawingBuffer: true};
        return original.call(this, type, options, ...rest);
    };
    const {createWorld} = await import('/src/emirates/world.ts');
    const host = document.querySelector('#host');
    const world = await createWorld(host, document.querySelector('#markers'),
        () => {}, () => {}, () => {throw Error('Lost WebGL context')});
    world.show(true);
    const canvas = host.querySelector('canvas');
    window.frame = async ([progress, deck, format]) => {
        world.setView({kind:'boarding', progress, deck}, false);
        await new Promise(requestAnimationFrame);
        return canvas.toDataURL('image/' + format, .982).split(',')[1];
    };
}"""


def render(browser, label, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1.5)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.route("**/_flight_capture", lambda route: route.fulfill(
        content_type="text/html",
        body='<!doctype html><style>body{margin:0}#host{width:100vw;height:100vh}</style>'
             '<div id="host"></div><div id="markers"></div>'))
    page.goto(args.base.rstrip("/") + "/_flight_capture")
    page.evaluate(setup)

    def frame(progress, deck="upper", fmt="jpeg"):
        data = page.evaluate("args => frame(args)", [progress, deck, fmt])
        if errors:
            raise RuntimeError(errors[0])
        return base64.b64decode(data)

    scale = f"scale={width}:{height}:flags=lanczos"
    # Small groups of pictures support seeking backwards and forwards.
    with subprocess.Popen([
        "ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", "40",
        "-vcodec", "mjpeg", "-i", "pipe:0", "-vf",
        scale + ":out_color_matrix=bt709:out_range=tv,format=yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-g", "10",
        "-threads", "6", "-movflags", "+faststart", "-an",
        str(args.output / f"boarding-{label}.mp4")
    ], stdin=subprocess.PIPE) as encoder:
        for i in range(281):
            encoder.stdin.write(frame(i / 280))
            if i % 70 == 0:
                print(label, i, flush=True)
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("Failed to encode flight")

    for name, progress, deck in [("boarding", 0, "upper"), ("upper", 1, "upper"), ("main", 1, "main")]:
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", "pipe:0", "-vf", scale,
            "-quality", "91", str(args.output / f"{name}-{label}.webp")
        ], input=frame(progress, deck, "png"), check=True)
    page.close()


with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    render(chrome, "wide", 1440, 810)
    render(chrome, "phone", 600, 1230)
    chrome.close()
