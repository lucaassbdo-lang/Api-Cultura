# API//CULTURA · versão Netlify

- `public/` — o site (index.html, imagens, vídeos, sons)
- `public/nuvem-netlify.js` — liga o site ao banco do Netlify (faz o papel do banco do Claude)
- `netlify/functions/nv.mjs` — a API que guarda tudo no Netlify Blobs
- `package.json` / `netlify.toml` — configuração

## Como subir (pelo GitHub, igual antes)
1. No repositório, apague tudo que tem lá.
2. Add file → Upload files → arraste TODO o conteúdo desta pasta (`public`, `netlify`, `package.json`, `netlify.toml`, este README).
3. Commit. O Netlify publica sozinho.

Arrastar a pasta direto no Netlify Drop NÃO serve: lá a função não roda e o site fica só local.

## O que fica compartilhado
Fichas, ZYX, Ao-Connect, chat, figurinhas, reinos, calendário, procurados, timeline, perfis, lixeira:
todo mundo com o link vê o mesmo. Atualiza sozinho a cada ~4 s (com a aba aberta).
Dados em Netlify → teu projeto → Blobs → stores `mesa-apicultura` e `arquivos-apicultura`.

## Diferenças pro link do Claude
- Começa vazio: o que foi criado no artifact do Claude não vem junto.
- "Digitando..." e ligação no chat não funcionam (as mensagens funcionam).
- Imagem/vídeo enviado: até ~5,8 MB por arquivo.
- Admin continua sendo `zarakiadmin` em Extras.
