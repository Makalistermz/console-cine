/*
 * ConsoleVideo: um arquivo, dois ambientes.
 *
 * Navegador (F12 > Console): cole o arquivo inteiro e clique em "Escolher vídeo".
 * Terminal / VS Code:        node console-video.cjs video.mp4 [--ascii]
 *                            (precisa do ffmpeg; com ffplay também sai o som)
 */
(() => {
  const RAMPA = ' .:-=+*#%@';
  const luz = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  const letra = (r, g, b) => RAMPA[Math.floor(luz(r, g, b) / 256 * RAMPA.length)];
  const numero = (v, min, max, atual) =>
    Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : atual;

  /* ───────────────────────── NAVEGADOR ───────────────────────── */
  function navegador() {
    // não derruba um window.cv que já seja da página (ex.: OpenCV.js)
    const nome = !window.cv || window.cv.__consoleVideo ? 'cv' : 'consoleVideo';
    window[nome]?.parar();

    const config = { modo: 'imagem', largura: 400, fps: 12, qualidade: 0.6 };
    const video = document.createElement('video');
    video.playsInline = true;
    video.loop = true;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let timer = null, blobUrl = null, painel = null, quadros = 0;

    function renderizar() {
      if (!video.videoWidth || video.readyState < 2) return;
      const ascii = config.modo === 'ascii';
      const w = ascii ? Math.round(config.largura / 4) : config.largura;
      const h = Math.max(1, Math.round(w * video.videoHeight / video.videoWidth * (ascii ? 0.5 : 1)));
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(video, 0, 0, w, h);

      // limpar a cada quadro faz a tela piscar; limpa só de tempos em tempos
      if (quadros++ % 40 === 0) console.clear();

      try {
        if (ascii) {
          const { data } = ctx.getImageData(0, 0, w, h);
          let saida = '';
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const i = (y * w + x) * 4;
              saida += letra(data[i], data[i + 1], data[i + 2]);
            }
            saida += '\n';
          }
          // %s impede que os "%" do desenho sejam lidos como formatação
          console.log('%c%s', 'font:8px/8px monospace;', saida);
        } else {
          const url = canvas.toDataURL('image/jpeg', config.qualidade);
          console.log('%c ',
            `font-size:1px; line-height:${h}px; padding:${h / 2}px ${w / 2}px;` +
            `background:url("${url}") no-repeat center / ${w}px ${h}px;`);
        }
      } catch (erro) {
        api.pausar();
        console.error('Não consegui ler o vídeo (outro domínio sem CORS?).', erro.message);
      }
    }

    function pararLoop() { clearTimeout(timer); timer = null; }
    function iniciarLoop() {
      pararLoop();
      // setTimeout encadeado não acumula quadros se o console ficar lento
      const passo = () => { renderizar(); timer = setTimeout(passo, 1000 / config.fps); };
      passo();
    }
    function redesenhar() { quadros = 0; if (!timer) renderizar(); }
    video.addEventListener('seeked', redesenhar);
    video.addEventListener('error', () => {
      if (video.getAttribute('src')) {
        pararLoop();
        console.error('Vídeo não carregou. Confira o formato (mp4/webm) e o endereço. ' +
          'Se a página bloquear (CSP), use uma aba about:blank.');
      }
    });

    async function tocar() {
      if (!video.getAttribute('src')) return console.warn(`Escolha um vídeo primeiro: ${nome}.abrir()`);
      try {
        await video.play();
        quadros = 0;
        iniciarLoop();
      } catch (erro) {
        if (erro.name === 'NotAllowedError') console.warn(`O navegador bloqueou o som. Use ${nome}.mudo() e ${nome}.tocar().`);
      }
    }

    function soltar() {
      pararLoop();
      video.pause();
      video.removeAttribute('src');
      video.load();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = null;
    }

    function carregar(origem) {
      if (!origem) return console.warn(`Informe o endereço: ${nome}.url("https://.../video.mp4")`);
      soltar();
      if (origem instanceof Blob) {
        video.removeAttribute('crossorigin');
        video.src = blobUrl = URL.createObjectURL(origem);
      } else {
        video.crossOrigin = 'anonymous';
        video.src = origem;
      }
      tocar();
    }

    function abrir() {
      painel?.remove();
      painel = document.createElement('label');
      painel.textContent = '🎬 Escolher vídeo';
      painel.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;' +
        'padding:12px 18px;background:#111;color:#fff;border-radius:8px;font:14px sans-serif;cursor:pointer;';
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';
      input.style.display = 'none';
      input.onchange = () => {
        if (!input.files[0]) return;
        painel.remove();
        carregar(input.files[0]);
      };
      painel.appendChild(input);
      (document.body || document.documentElement).appendChild(painel);
    }

    const api = {
      __consoleVideo: true,
      abrir, tocar,
      url: carregar,
      pausar() { video.pause(); pararLoop(); },
      pular(s = 10) { if (video.duration) video.currentTime += numero(s, -1e9, 1e9, 10); },
      mudo() { video.muted = !video.muted; },
      modo(m) { config.modo = m === 'ascii' ? 'ascii' : 'imagem'; redesenhar(); },
      largura(px) { config.largura = Math.round(numero(px, 80, 1200, config.largura)); redesenhar(); },
      fps(n) { config.fps = numero(n, 1, 30, config.fps); },
      parar() { soltar(); painel?.remove(); },
    };
    window[nome] = api;
    abrir();
    console.log(`ConsoleVideo pronto: clique em "Escolher vídeo" na página.\n` +
      ['pausar()', 'tocar()', 'pular(10)', 'mudo()', 'modo("ascii")', 'largura(600)', 'fps(15)', 'url("video.mp4")', 'parar()']
        .map((c) => `${nome}.${c}`).join('\n'));
  }

  /* ───────────────────── TERMINAL (Node.js) ───────────────────── */
  function terminal() {
    const { spawn, spawnSync } = require('child_process');
    const fs = require('fs');
    const args = process.argv.slice(2);
    const arquivo = args.find((a) => !a.startsWith('--'));
    const tty = Boolean(process.stdout.isTTY);
    // sem terminal de verdade (ex.: console de depuração) cai no ascii sem cor
    const ascii = args.includes('--ascii') || !tty;
    const sair = (msg) => { console.error(msg); process.exitCode = 1; };

    if (!arquivo) return sair('Uso: node console-video.cjs video.mp4 [--ascii]');
    if (!/^https?:/.test(arquivo) && !fs.existsSync(arquivo)) return sair('Arquivo não encontrado: ' + arquivo);

    const info = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', arquivo], { encoding: 'utf8' });
    if (info.error) return sair('ffmpeg não encontrado. Instale e deixe no PATH: https://ffmpeg.org/download.html');
    const [vw, vh] = info.stdout.trim().split('x').map(Number);
    if (!vw || !vh) return sair('Não consegui ler o vídeo: ' + (info.stderr.trim() || arquivo));

    // cada caractere vale 1 pixel de largura e 2 de altura
    const maxCol = (process.stdout.columns || 80) - 1;
    const maxLin = (process.stdout.rows || 30) - 2;
    const w = Math.max(2, Math.min(maxCol, Math.floor(maxLin * 2 * vw / vh)));
    const linhas = Math.max(1, Math.round(w * vh / vw / 2));
    const h = linhas * 2;
    const fps = tty ? 15 : 5;
    const tamanho = w * h * 3;

    const ff = spawn('ffmpeg', ['-v', 'error', '-re', '-i', arquivo,
      '-vf', `fps=${fps},scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'],
      { stdio: ['ignore', 'pipe', 'inherit'] });
    const som = tty ? spawn('ffplay', ['-v', 'quiet', '-nodisp', '-autoexit', '-vn', arquivo], { stdio: 'ignore' }) : null;
    som?.on('error', () => {}); // sem ffplay: segue sem som

    function quadro(buf) {
      let saida = '';
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x++) {
          const a = (y * w + x) * 3, b = a + w * 3;
          if (ascii) {
            saida += letra((buf[a] + buf[b]) / 2, (buf[a + 1] + buf[b + 1]) / 2, (buf[a + 2] + buf[b + 2]) / 2);
          } else {
            saida += `\x1b[38;2;${buf[a]};${buf[a + 1]};${buf[a + 2]}m\x1b[48;2;${buf[b]};${buf[b + 1]};${buf[b + 2]}m▀`;
          }
        }
        saida += ascii ? '\n' : '\x1b[0m\n';
      }
      return saida;
    }

    let resto = Buffer.alloc(0), ocupado = false;
    if (tty) process.stdout.write('\x1b[2J\x1b[?25l');
    ff.stdout.on('data', (parte) => {
      resto = Buffer.concat([resto, parte]);
      while (resto.length >= tamanho) {
        const atual = resto.subarray(0, tamanho);
        resto = resto.subarray(tamanho);
        if (ocupado) continue; // terminal lento: descarta o quadro
        if (tty) {
          ocupado = !process.stdout.write('\x1b[H' + quadro(atual));
          if (ocupado) process.stdout.once('drain', () => { ocupado = false; });
        } else {
          console.clear();
          console.log(quadro(atual));
        }
      }
    });

    let encerrado = false;
    function encerrar() {
      if (encerrado) return;
      encerrado = true;
      ff.kill();
      som?.kill();
      if (tty) process.stdout.write('\x1b[0m\x1b[?25h\n');
      if (process.stdin.isTTY) { process.stdin.setRawMode(false); process.stdin.pause(); }
    }
    ff.on('close', encerrar);
    process.on('SIGINT', encerrar);
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(true);
      process.stdin.on('data', (t) => { if (t[0] === 3 || t.toString() === 'q') encerrar(); });
    }
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') navegador();
  else if (typeof require === 'function') terminal();
  else console.error('Este console não tem tela (DOM) nem Node.js; não dá para rodar vídeo aqui.');
})();