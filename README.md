# API//CULTURA · Compêndio

Site estático. Não precisa de build.

## Subir no Netlify

**Jeito mais rápido:** abra https://app.netlify.com/drop e arraste esta pasta inteira (a que tem o `index.html`).

**Com repositório (atualiza sozinho a cada push):**
1. Suba esta pasta num repositório do GitHub.
2. No Netlify: Add new site → Import an existing project → escolha o repositório.
3. Build command: deixe vazio. Publish directory: `.`
4. Deploy.

## O que tem aqui
- `index.html`: o site inteiro (rotas por `#`, então não precisa de redirect).
- `img/`: artes, banners, ícones.
- `manifest.webmanifest`: permite instalar como app no celular.
- `netlify.toml`: cache longo nas imagens.

## Arena
- Aba **⚔ Arena**: luta 3D pra 2 jogadores no mesmo PC (teclado ou dois controles).
- O motor 3D (three.js) carrega do cdnjs na primeira vez que alguém abre a Arena.

## Retratos
- Imagem enviada na ficha tem o fundo liso removido automaticamente no navegador, com controle de força do recorte, zoom e posição.
- O fundo atrás dos retratos muda conforme o estilo (API//CULTURA, Menu clássico, Dossiê, Terminal).

## Observações
- As fichas ficam salvas no navegador de quem monta (localStorage). Pra trocar de aparelho, use **Baixar .json** e **Importar .json**.
- Fichas montadas na versão do claude.ai não aparecem aqui automaticamente: baixe o .json lá e importe aqui.
- Pra trocar uma imagem, substitua o arquivo em `img/` com o mesmo nome (`a-` = arte, `b-` = banner).
