# 🎬 console-cine

[Português](README.pt-BR.md)

Watch videos inside a console, drawn with **colored characters**.
A single file with no JavaScript dependencies that runs in the browser DevTools and in a Node.js terminal.

## Browser

1. Open DevTools (`F12`) and go to the **Console** tab.
2. Paste the whole content of `console-cine.cjs` and press Enter.
   If Chrome blocks pasting, type `allow pasting` first.
3. Click **🎬 Choose video** in the corner of the page.

| Command | What it does |
|---|---|
| `cv.play()` / `cv.pause()` | plays and pauses |
| `cv.skip(10)` | skips 10 seconds (negative goes back) |
| `cv.mute()` | toggles the sound |
| `cv.mode("color")` | colored characters (default) |
| `cv.mode("ascii")` | characters without color |
| `cv.mode("image")` | the actual picture |
| `cv.width(600)` | resolution, from 80 to 1200 |
| `cv.fps(15)` | frames per second, from 1 to 30 |
| `cv.url("video.mp4")` | plays a video from a direct link |
| `cv.open()` | picks another file |
| `cv.stop()` | shuts everything down |

If the page already uses `window.cv`, the commands become `consoleCine.*`.

## Terminal

Requirements: [Node.js](https://nodejs.org) and [FFmpeg](https://ffmpeg.org/download.html) (`ffmpeg` and `ffprobe`; `ffplay` is optional and adds sound). On Windows, the executables can sit in the project folder.

```bash
node console-cine.cjs video.mp4            # colored characters
node console-cine.cjs video.mp4 --blocks   # colored blocks, more detail
node console-cine.cjs video.mp4 --ascii    # no color
```

Press `q` to quit. For more detail, enlarge the window or reduce the terminal font before running.

## Limitations

- YouTube links do not work: use a file or a direct link (`.mp4`, `.webm`).
- Links from another domain must allow CORS.
- Pages with a strict CSP block the video. Use an `about:blank` tab.
- The VS Code Debug Console has not been tested. Prefer the **Terminal** tab.

## License

[MIT](LICENSE)