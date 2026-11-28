# KON//FUSÃO

RPG de Naruto (clãs, classes, Chaos) mesclado com a escala do API//CULTURA. Site de uma página só, com ficha, arena, mesa tática e o Palco (arena cinematográfica).

## Páginas
- `index.html`: o site principal (já minificado, é o que o Netlify serve)
- `mesa-livre.html`: Mesa Tática avulsa (serve pra outros RPGs)
- `palco.html`: protótipo do Palco, a arena em cenas ligadas por distância
- `assets/`: imagens, músicas, vídeos e sons
- `netlify/functions/`: `arena.mjs` e `dados.mjs` (sincronização online via Netlify Blobs)

## Deploy no Netlify
Conecte este repositório no Netlify. Não precisa de comando de build: o `netlify.toml` já publica a raiz (`publish = "."`) e as functions.

## Editar o site
O código-fonte fica em `fonte/`. Depois de mexer:

```
cd fonte
npm install
python3 build.py
```

Isso regenera `index.html`, `mesa-livre.html` e `palco.html` na raiz. Faça o commit dos arquivos gerados também, porque o Netlify serve o que está na raiz.
