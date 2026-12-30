# 🎬 console-cine

[English](README.md)

Assista vídeos dentro do console, desenhados com **caracteres coloridos**.
Um único arquivo, sem bibliotecas de JavaScript, que roda no DevTools do navegador e no terminal com Node.js (inclusive o integrado do VS Code).

## No navegador

1. Abra o DevTools (`F12`) e vá na aba **Console**.
2. Cole todo o conteúdo de `console-cine.cjs` e aperte Enter.
   Se o Chrome bloquear a colagem, digite `allow pasting` antes.
3. Clique em **🎬 Choose video**, no canto da página.

| Comando | O que faz |
|---|---|
| `cv.play()` / `cv.pause()` | toca e pausa |
| `cv.skip(10)` | avança 10 segundos (negativo volta) |
| `cv.mute()` | liga e desliga o som |
| `cv.mode("color")` | caracteres coloridos (padrão) |
| `cv.mode("ascii")` | caracteres sem cor |
| `cv.mode("image")` | imagem real |
| `cv.width(600)` | resolução, de 80 a 1200 |
| `cv.fps(15)` | quadros por segundo, de 1 a 30 |
| `cv.url("video.mp4")` | toca um vídeo por link direto |
| `cv.open()` | escolhe outro arquivo |
| `cv.stop()` | encerra |

Se a página já usar `window.cv`, os comandos passam a ser `consoleCine.*`.

## No terminal

Requisitos: [Node.js](https://nodejs.org) e [FFmpeg](https://ffmpeg.org/download.html) (`ffmpeg` e `ffprobe`; o `ffplay` é opcional e dá o som). No Windows, os executáveis podem ficar na própria pasta do projeto.

```bash
node console-cine.cjs video.mp4            # caracteres coloridos
node console-cine.cjs video.mp4 --blocks   # blocos coloridos, mais resolução
node console-cine.cjs video.mp4 --ascii    # sem cor
```

Aperte `q` para sair. Para mais detalhe, aumente a janela ou diminua a fonte do terminal antes de rodar.

## Limitações

- Links do YouTube não funcionam: use um arquivo ou link direto (`.mp4`, `.webm`).
- Links de outro domínio precisam permitir CORS.
- Páginas com CSP restritiva bloqueiam o vídeo. Use uma aba `about:blank`.
- O Console de Depuração do VS Code não foi testado. Prefira a aba **Terminal**.

## Licença

[MIT](LICENSE)
