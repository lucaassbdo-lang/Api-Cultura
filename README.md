# API//CULTURA · Compêndio

Site do sistema do mestre j.ky, com fichas salvas na nuvem do Netlify.

## Estrutura
- `public/` — o site (index.html, imagens, manifest)
- `netlify/functions/fichas.mjs` — a API que guarda as fichas no Netlify Blobs
- `package.json` — diz ao Netlify pra instalar o `@netlify/blobs`
- `netlify.toml` — configuração (publica a pasta `public`, função em `netlify/functions`)

## Como atualizar pelo GitHub
1. No repositório, apague os arquivos antigos da raiz que não existem mais aqui (`index.html`, `img/`, `manifest.webmanifest`).
2. Add file → Upload files → arraste TODO o conteúdo desta pasta (as pastas `public` e `netlify` inteiras + os arquivos soltos).
3. Commit. O Netlify publica sozinho.

O `netlify.toml` manda publicar a pasta `public`, então não importa o que estiver escrito no painel em "Publish directory".

## Fichas na nuvem
- Todo mundo com o link vê e edita todas as fichas.
- Salva sozinho; quem está com a ficha aberta recebe mudanças em ~12 s.
- Se duas pessoas mexem ao mesmo tempo, junta campo por campo (se for o mesmo campo, vale o último a salvar).
- Fichas apagadas ficam na Lixeira por 30 dias.
- Os dados ficam em Netlify → teu projeto → Blobs → store `fichas-mesa`.
