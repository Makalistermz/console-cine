/*
    * console-cine: plays videos inside a console.
    *
    * Browser (F12 > Console): paste this whole file and click "Choose video".
    * Terminal: node console-cine.cjs video.mp4 [--ascii | --blocks]
    * (requires ffmpeg; ffplay is optional and adds sound)
*/

(() => {
    'use strict';

    /* ───────────────────────── Shared ───────────────────────── */

    const ASCII_RAMP = ' .:-=+*#%@';
    // In color mode the color carries the brightness, so only "solid" characters are used.
    const COLOR_RAMP = ':+*o#%&@';

    const luminance = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

    const toChar = (ramp, r, g, b) =>
      ramp[Math.floor((luminance(r, g, b) / 256) * ramp.length)];

    const clamp = (value, min, max, fallback) =>
      Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

    /* ───────────────────────── Browser ───────────────────────── */

    function runInBrowser() {
        const MODES = ['color', 'ascii', 'image'];
        const CELL = { width: 6, height: 12 };
        const FRAMES_PER_CLEAR = 40; // clearing on every frame makes the console flicker

        // Do not overwrite a window.cv that belongs to the page (e.g. OpenCV.js).
        const name = !window.cv || window.cv.isConsoleCine ? 'cv' : 'consoleCine';
        window[name]?.stop();

        const settings = { mode: 'color', width: 400, fps: 12 };
        const video = Object.assign(document.createElement('video'), { playsInline: true, loop: true });
        const sampler = document.createElement('canvas');
        const samplerContext = sampler.getContext('2d', { willReadFrequently: true });
        const textCanvas = document.createElement('canvas');
        const textContext = textCanvas.getContext('2d');

        let timer = null;
        let blobUrl = null;
        let picker = null;
        let frameCount = 0;

        function sampleFrame() {
        const isText = settings.mode !== 'image';
        const width = isText ? Math.round(settings.width / 4) : settings.width;
        const aspect = video.videoHeight / video.videoWidth;
        // Characters are about twice as tall as they are wide.
        const height = Math.max(1, Math.round(width * aspect * (isText ? 0.5 : 1)));

        sampler.width = width;
        sampler.height = height;
        samplerContext.drawImage(video, 0, 0, width, height);
        return { width, height };
        }

        function printImage(canvas, quality) {
            const { width, height } = canvas;
            const url = canvas.toDataURL('image/jpeg', quality);
            console.log(
                '%c ',
                `font-size:1px; line-height:${height}px; padding:${height / 2}px ${width / 2}px;` +
                `background:url("${url}") no-repeat center / ${width}px ${height}px;`
            );
        }

        // Draws colored characters on a canvas: far lighter than one %c per character.
        function printColor({ width, height }) {
            const { data } = samplerContext.getImageData(0, 0, width, height);

            textCanvas.width = width * CELL.width;
            textCanvas.height = height * CELL.height;
            textContext.fillStyle = '#000';
            textContext.fillRect(0, 0, textCanvas.width, textCanvas.height);
            textContext.font = 'bold 10px monospace';
            textContext.textBaseline = 'top';

            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const i = (y * width + x) * 4;
                    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
                    textContext.fillStyle = `rgb(${r},${g},${b})`;
                    textContext.fillText(toChar(COLOR_RAMP, r, g, b), x * CELL.width, y * CELL.height);
                }
            }
            printImage(textCanvas, 0.9);
        }

        function printAscii({ width, height }) {
            const { data } = samplerContext.getImageData(0, 0, width, height);
            let output = '';

            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const i = (y * width + x) * 4;
                    output += toChar(ASCII_RAMP, data[i], data[i + 1], data[i + 2]);
                }
                output += '\n';
            }
            // %s keeps the "%" characters from being read as format specifiers.
            console.log('%c%s', 'font:8px/8px monospace;', output);
        }

        function render() {
            if (!video.videoWidth || video.readyState < 2) return;
        
            try {
                const size = sampleFrame();
                if (frameCount++ % FRAMES_PER_CLEAR === 0) console.clear();
        
                if (settings.mode === 'color') printColor(size);
                else if (settings.mode === 'ascii') printAscii(size);
                else printImage(sampler, 0.6);
            } catch (error) {
                api.pause();
                console.error('Could not read the video (another domain without CORS?).', error.message);
            }
        }

        function stopLoop() {
            clearTimeout(timer);
            timer = null;
        }

        // A chained setTimeout does not pile up frames when the console is slow.
        function startLoop() {
            stopLoop();
            const tick = () => {
                render();
                timer = setTimeout(tick, 1000 / settings.fps);
            };
            tick();
        }

        // Refreshes the picture after a change made while paused.
        function redraw() {
            frameCount = 0;
            if (!timer) render();
        }

        async function play() {
            if (!video.getAttribute('src')) {
                console.warn(`Choose a video first: ${name}.open()`);
                return;
            }
            try {
                await video.play();
                frameCount = 0;
                startLoop();
            } catch (error) {
                if (error.name === 'NotAllowedError') {
                    console.warn(`The browser blocked the sound. Run ${name}.mute() and then ${name}.play().`);
                }
            }
        }

        function unload() {
            stopLoop();
            video.pause();
            video.removeAttribute('src');
            video.load();
            if (blobUrl) URL.revokeObjectURL(blobUrl);
            blobUrl = null;
        }

        function load(source) {
            if (!source) {
                console.warn(`Provide an address: ${name}.url("https://.../video.mp4")`);
                return;
            }
            unload();

            if (source instanceof Blob) {
                blobUrl = URL.createObjectURL(source);
                video.removeAttribute('crossorigin');
                video.src = blobUrl;
            } else {
                video.crossOrigin = 'anonymous';
                video.src = source;
            }
            play();
        }

        function openPicker() {
            picker?.remove();
            picker = document.createElement('label');
            picker.textContent = '🎬 Choose video';
            picker.style.cssText =
                'position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:12px 18px;' +
                'background:#111;color:#fff;border-radius:8px;font:14px sans-serif;cursor:pointer;';

            const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/*' });
            input.style.display = 'none';
            input.onchange = () => {
                const [file] = input.files;
                if (!file) return;
                picker.remove();
                load(file);
            };

            picker.appendChild(input);
            (document.body || document.documentElement).appendChild(picker);
        }

        const api = {
            isConsoleCine: true,
            open: openPicker,
            url: load,
            play,
            pause() {
                video.pause();
                stopLoop();
            },
            skip(seconds = 10) {
                if (video.duration) video.currentTime += clamp(seconds, -1e9, 1e9, 10);
            },
            mute() {
                video.muted = !video.muted;
            },
            mode(value) {
                settings.mode = MODES.includes(value) ? value : 'color';
                redraw();
            },
            width(pixels) {
                settings.width = Math.round(clamp(pixels, 80, 1200, settings.width));
                redraw();
            },
            fps(value) {
                settings.fps = clamp(value, 1, 30, settings.fps);
            },
            stop() {
                unload();
                picker?.remove();
            },
        };

        video.addEventListener('seeked', redraw);
        video.addEventListener('error', () => {
            if (!video.getAttribute('src')) return;
            stopLoop();
            console.error(
                'The video did not load. Check the format (mp4/webm) and the address. ' +
                'If the page blocks it (CSP), use an about:blank tab.'
            );
        });

        window[name] = api;
        openPicker();

        const commands = [
            'play()', 'pause()', 'skip(10)', 'mute()',
            'mode("color")', 'mode("ascii")', 'mode("image")',
            'width(600)', 'fps(15)', 'url("video.mp4")', 'open()', 'stop()',
        ];
        console.log(
            'console-cine is ready: click "Choose video" on the page.\n' +
              commands.map((command) => `${name}.${command}`).join('\n')
        );
    }

    /* ───────────────────────── Terminal ───────────────────────── */

    function runInTerminal() {
        const { spawn, spawnSync } = require('child_process');
        const fs = require('fs');

        const args = process.argv.slice(2);
        const file = args.find((arg) => !arg.startsWith('--'));
        const isTty = Boolean(process.stdout.isTTY);
        // Without a real terminal (e.g. a debug console) fall back to colorless ASCII.
        const style = args.includes('--ascii') || !isTty ? 'ascii'
        : args.includes('--blocks') ? 'blocks'
        : 'color';

        const fail = (message) => {
            console.error(message);
            process.exitCode = 1;
        };

        if (!file) return fail('Usage: node console-cine.cjs video.mp4 [--ascii | --blocks]');
        if (!/^https?:/.test(file) && !fs.existsSync(file)) return fail(`File not found: ${file}`);

        const probe = spawnSync(
            'ffprobe',
            ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                '-of', 'csv=p=0:s=x', file],
            { encoding: 'utf8' }
        );
        if (probe.error) return fail('ffmpeg not found. Install it: https://ffmpeg.org/download.html');

        const [videoWidth, videoHeight] = probe.stdout.trim().split('x').map(Number);
        if (!videoWidth || !videoHeight) return fail(`Could not read the video: ${probe.stderr.trim() || file}`);

        // Each character cell covers 1 pixel in width and 2 in height.
        const maxColumns = (process.stdout.columns || 80) - 1;
        const maxRows = (process.stdout.rows || 30) - 2;
        const width = Math.max(2, Math.min(maxColumns, Math.floor((maxRows * 2 * videoWidth) / videoHeight)));
        const height = Math.max(1, Math.round((width * videoHeight) / videoWidth / 2)) * 2;
        const fps = isTty ? 15 : 5;
        const frameSize = width * height * 3; // rgb24

        const ffmpeg = spawn(
            'ffmpeg',
            ['-v', 'error', '-re', '-i', file, '-vf', `fps=${fps},scale=${width}:${height}`,
                '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'],
            { stdio: ['ignore', 'pipe', 'inherit'] }
        );
        const audio = isTty
        ? spawn('ffplay', ['-v', 'quiet', '-nodisp', '-autoexit', '-vn', file], { stdio: 'ignore' })
        : null;
        audio?.on('error', () => {}); // no ffplay: keep going without sound

        const foreground = (r, g, b) => `\x1b[38;2;${r};${g};${b}m`;
        const background = (r, g, b) => `\x1b[48;2;${r};${g};${b}m`;

        function drawCell(frame, top) {
            const bottom = top + width * 3;

            if (style === 'blocks') {
                return (
                    foreground(frame[top], frame[top + 1], frame[top + 2]) +
                    background(frame[bottom], frame[bottom + 1], frame[bottom + 2]) +
                    '▀'
                );
            }

            const r = (frame[top] + frame[bottom]) >> 1;
            const g = (frame[top + 1] + frame[bottom + 1]) >> 1;
            const b = (frame[top + 2] + frame[bottom + 2]) >> 1;

            return style === 'ascii'
                ? toChar(ASCII_RAMP, r, g, b)
                : foreground(r, g, b) + toChar(COLOR_RAMP, r, g, b);
        }

        function drawFrame(frame) {
            const lineEnd = style === 'ascii' ? '\n' : '\x1b[0m\n';
            let output = '';

            for (let y = 0; y < height; y += 2) {
                for (let x = 0; x < width; x++) {
                    output += drawCell(frame, (y * width + x) * 3);
                }
                output += lineEnd;
            }
            return output;
        }

        let pending = Buffer.alloc(0);
        let busy = false;

        function show(frame) {
            if (!isTty) {
                console.clear();
                console.log(drawFrame(frame));
                return;
            }
            if (busy) return; // slow terminal: drop the frame
            busy = !process.stdout.write('\x1b[H' + drawFrame(frame));
            if (busy) process.stdout.once('drain', () => { busy = false; });
        }

        let closed = false;

        function close() {
            if (closed) return;
            closed = true;
            ffmpeg.kill();
            audio?.kill();
            if (isTty) process.stdout.write('\x1b[0m\x1b[?25h\n'); // restore colors and cursor
            if (process.stdin.isTTY) {
                process.stdin.setRawMode(false);
                process.stdin.pause();
            }
        }

        if (isTty) process.stdout.write('\x1b[2J\x1b[?25l'); // clear screen and hide cursor

        ffmpeg.stdout.on('data', (chunk) => {
            pending = Buffer.concat([pending, chunk]);
            while (pending.length >= frameSize) {
                show(pending.subarray(0, frameSize));
                pending = pending.subarray(frameSize);
            }
        });
        ffmpeg.on('close', close);
        process.on('SIGINT', close);

        if (process.stdin.isTTY) {
            process.stdin.setRawMode(true);
            process.stdin.on('data', (key) => {
                const isCtrlC = key[0] === 3;
                if (isCtrlC || key.toString() === 'q') close();
            });
        }
    }

    /* ───────────────────────── Entry point ───────────────────────── */

    if (typeof window !== 'undefined' && typeof document !== 'undefined') runInBrowser();
    else if (typeof require === 'function') runInTerminal();
    else console.error('This console has no DOM and no Node.js, so it cannot play video.');
})();