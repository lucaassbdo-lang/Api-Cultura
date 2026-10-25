# Mounteria · Compêndio

Site do sistema Mounteria, com contas, fichas, hall ao vivo, guildas e party salvos na nuvem do Netlify.

## Estrutura
- `public/` — o site (index.html, imagens, manifest)
- `netlify/functions/` — a API: fichas, lugares, 2d20, contas, party, guildas, hall e backup do mestre
- `netlify/lib/` — peças usadas pelas funções (`auth.mjs` das contas e `trava.mjs` do 2d20)
- `package.json` — diz ao Netlify pra instalar o `@netlify/blobs`
- `netlify.toml` — publica a pasta `public` e usa as funções de `netlify/functions`

## Subir pelo GitHub
1. Repositório separado do API//CULTURA.
2. Add file → Upload files → **arraste** as pastas `public` e `netlify` inteiras e os arquivos soltos (`package.json`, `netlify.toml`, `README.md`). Não use o seletor de arquivos: ele não pega pastas.
3. No Netlify: Add new project → Import an existing project → GitHub → esse repositório. Não precisa mexer no Configure.

## Primeiro acesso do mestre
1. Abra o site, clique em **Entrar ou criar conta** → **Criar conta** e marque **Sou o mestre da mesa**.
2. A primeira conta marcada vira o mestre. Depois disso, só o mestre promove outras contas (Party → Contas da mesa).
3. Opcional: em Netlify → Site configuration → Environment variables, crie `SESSAO_SEGREDO` com um texto longo qualquer. Sem ela, o site gera um segredo sozinho e guarda na nuvem.

## O que o mestre pode
- Abrir e mexer em qualquer ficha. Na ficha aparece a caixa **Mestre**: dar skill, dar item, moedas, contribuição, trocar o dono e zerar o 2d20 do dono.
- Criar party e passar o código. Na party ele vê todas as fichas com HP, mana e sanidade, zera o 2d20 de raça ou de classe de quem quiser e tira gente da party.
- Hall do RPG: editar os locais, narrar, publicar missões no mural (com destaque) e avisos, limpar a conversa de um local.
- Backup: baixa tudo da mesa num .json e restaura de volta.

## Players
- Cada player cria a conta dele. A ficha fica com o dono: outros players só veem.
- Entram na party com o código, jogam no hall e criam guildas com chat.

## Nuvem
- Fichas apagadas ficam 30 dias na Lixeira.
- Stores no Netlify → projeto → Blobs: `fichas-mounteria`, `lugares-mounteria`, `rolagens-mounteria`, `contas-mounteria` e `social-mounteria`.
- Senhas são guardadas com hash (scrypt), nunca em texto.

## 2d20
- Raça e classe: 2d20, vale o maior dado. Cada um tem 2 chances e fica o melhor resultado. Quem rola é o servidor.
- Vale por conta e por PC: as chances usadas numa conta ficam gravadas naquele PC também. Só o mestre zera.
- O IP não é guardado: vira um código embaralhado (hash). Gente na mesma rede divide a rolagem do PC.
