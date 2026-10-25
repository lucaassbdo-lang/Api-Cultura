// Hall do RPG ao vivo: locais, quem está onde, mural de missões e o que rola em cada local.
// GET  /api/hall                       → locais, mural, presença
// GET  /api/hall/chat/:local?desde=t   → mensagens do local
// POST /api/hall/chat/:local {texto, tipo}   tipo: fala | acao | narra (narra só mestre)
// POST /api/hall/ir {local, personagem}
// POST /api/hall/inscrever {missao}    → entra/sai da missão
// PUT  /api/hall/locais {locais}       (mestre)
// PUT  /api/hall/mural {mural}         (mestre)
// POST /api/hall/limpar {local}        (mestre: limpa o chat do local)
// POST /api/hall/img {data}            → {url}  (qualquer conta: imagem do chat ou da besta)
// POST /api/hall/concluir {missao, fichas, moedas, contrib, itens, titulo}  (mestre: dá a recompensa nas fichas)
import { getStore } from "@netlify/blobs";
import { social, json, quem, ehMestre, limpa, novoId, altera, listaJSON, postaMsg, lerMsgs } from "../lib/auth.mjs";
const imgOk = (u) => (typeof u === "string" && /^\/api\/caderno\/img\/[a-z0-9]{8,24}$/.test(u) ? u : "");
const MOEDAS = ["ruby", "ametista", "ouro", "iron", "ouroiron"];

const SEED = [
  ["praca", "Centro da vila", "Onde fica a cafeteria, a guilda, o orfanato, o Bar do jair e a feirinha."],
  ["forja", "Forja local", "encontra-se  perto da saída para a floresta."],
  ["treino", "Área de treinamento", "encontra-se perto da saída para a floresta."],
  ["academia", "Academia", "50 Metros a esquerda da forja local."],
  ["mercado", "Mercado", "50 Metros a direita da forja local."],
  ["artefatos", "Loja de artefatos", "2 ruas a frente a forja local."],
  ["biblioteca", "Biblioteca", "loja vizinha da “loja de artefatos”"],
  ["forjaext", "Forja externa", "a 100 Metros a direita encontrada no meio da floresta."],
  ["cafeteria", "Cafeteria", "se encontra no centro da vila."],
  ["guilda", "Guilda", "se encontra no centro da vila."],
  ["bar", "Bar do jair", "se encontra no centro da vila."],
  ["feirinha", "Feirinha", "se encontra no centro da vila."],
  ["hoteis", "Hotéis", "existem 3 na vila 1 em cada ponta exceto na ponta superior esquerda."],
  ["floresta", "Saída para a floresta", ""]
].map(([id, nome, desc], i) => ({ id, nome, desc, cor: "", ordem: i, aberto: true }));
const MURAL0 = { missoes: [], avisos: [] };
const VIVO = 15 * 60 * 1000;

export default async (req) => {
  const st = social();
  const url = new URL(req.url);
  const [acao, alvo] = url.pathname.replace(/^\/api\/hall\/?/, "").split("/").filter(Boolean);
  let body = {};
  if (req.method === "POST" || req.method === "PUT") { try { body = await req.json(); } catch { body = {}; } }
  try {
    const eu = await quem(req);
    const locais = (await st.get("hall/locais", { type: "json" })) || SEED;
    if (!acao && req.method === "GET") {
      const mural = (await st.get("hall/mural", { type: "json" })) || MURAL0;
      const pres = (await listaJSON(st, "pres/")).filter((p) => Date.now() - p.t < VIVO);
      const npcs = (await st.get("hall/npcs", { type: "json" })) || [];
      const bichos = (await st.get("hall/bichos", { type: "json" })) || [];
      return json({ locais, mural, npcs, bichos, presenca: pres, eu: eu ? { id: eu.id, mestre: ehMestre(eu) } : null, agora: Date.now() });
    }
    if (acao === "chat" && req.method === "GET") return json({ msgs: await lerMsgs("chat/l/" + alvo, +url.searchParams.get("desde") || 0) });
    if (!eu) return json({ erro: "Entre na sua conta." }, 401);
    if (acao === "ir" && req.method === "POST") {
      const loc = locais.find((l) => l.id === body.local);
      if (!loc) { await st.delete("pres/" + eu.id); return json({ ok: true }); }
      if (loc.aberto === false && !ehMestre(eu)) return json({ erro: "Esse local está fechado pelo mestre." }, 403);
      const antes = await st.get("pres/" + eu.id, { type: "json" });
      const p = { conta: eu.id, nome: eu.nome, cor: eu.cor, mestre: ehMestre(eu), personagem: limpa(body.personagem, 60), ficha: limpa(body.ficha, 24), local: loc.id, t: Date.now() };
      await st.setJSON("pres/" + eu.id, p);
      if (!antes || antes.local !== loc.id) {
        const quemE = p.personagem ? `${p.personagem} (${eu.nome})` : eu.nome;
        await postaMsg("chat/l/" + loc.id, { id: novoId(6), t: Date.now(), sistema: true, texto: `${quemE} chegou.` }, 200);
        if (antes && antes.local) await postaMsg("chat/l/" + antes.local, { id: novoId(6), t: Date.now(), sistema: true, texto: `${quemE} saiu pra ${loc.nome}.` }, 200);
      }
      return json({ presenca: p });
    }
    if (acao === "img" && req.method === "POST") {
      const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ""));
      if (!m) return json({ erro: "Formato de imagem não aceito." }, 400);
      const buf = Buffer.from(m[2], "base64");
      if (buf.length > 700 * 1024) return json({ erro: "Imagem grande demais." }, 413);
      const id = novoId(16);
      await st.set("img/" + id, buf, { metadata: { ct: m[1], por: eu.id, t: Date.now() } });
      return json({ url: "/api/caderno/img/" + id });
    }
    if (acao === "chat" && req.method === "POST") {
      if (!locais.some((l) => l.id === alvo)) return json({ erro: "Local não existe." }, 404);
      const texto = limpa(body.texto, 1200).trim(), img = imgOk(body.img);
      if (!texto && !img) return json({ erro: "Mensagem vazia." }, 400);
      let tipo = ["fala", "acao", "narra"].includes(body.tipo) ? body.tipo : "fala";
      if (tipo === "narra" && !ehMestre(eu)) tipo = "acao";
      const p = await st.get("pres/" + eu.id, { type: "json" });
      const m = { id: novoId(6), t: Date.now(), autor: eu.id, nome: eu.nome, cor: eu.cor, mestre: ehMestre(eu), personagem: (p && p.personagem) || "", tipo, texto };
      if (img) m.img = img;
      await postaMsg("chat/l/" + alvo, m, 200);
      if (p) await st.setJSON("pres/" + eu.id, Object.assign(p, { t: Date.now() }));
      return json({ msg: m });
    }
    if (acao === "inscrever" && req.method === "POST") {
      const mural = await altera(st, "hall/mural", (M) => {
        const ms = M.missoes.find((x) => x.id === body.missao);
        if (!ms || ms.status === "concluida") return undefined;
        ms.inscritos = ms.inscritos || [];
        const i = ms.inscritos.findIndex((x) => x.id === eu.id);
        if (i >= 0) ms.inscritos.splice(i, 1);
        else ms.inscritos.push({ id: eu.id, nome: eu.nome, cor: eu.cor || "", personagem: limpa(body.personagem, 60), ficha: limpa(body.ficha, 24) });
        return M;
      }, MURAL0);
      return json({ mural });
    }
    if (!ehMestre(eu)) return json({ erro: "Só o mestre pode fazer isso." }, 403);
    if (acao === "locais" && req.method === "PUT") {
      const L = (Array.isArray(body.locais) ? body.locais : []).slice(0, 60).map((l, i) => ({ id: limpa(l.id, 24) || novoId(6), nome: limpa(l.nome, 60) || "Local", desc: limpa(l.desc, 1200), cor: limpa(l.cor, 9), img: typeof l.img === "string" && /^\/api\/caderno\/img\/[a-z0-9]{8,24}$/.test(l.img) ? l.img : "", ordem: i, aberto: l.aberto !== false }));
      await st.setJSON("hall/locais", L);
      return json({ locais: L });
    }
    if (acao === "mural" && req.method === "PUT") {
      const M = body.mural || {};
      const atual = (await st.get("hall/mural", { type: "json" })) || MURAL0;
      const insc = (id) => ((atual.missoes || []).find((x) => x.id === id) || {}).inscritos;
      const concl = (id) => ((atual.missoes || []).find((x) => x.id === id) || {}).concl;
      const bicho = (b) => (b && typeof b === "object" && (b.img || b.nome) ? { nome: limpa(b.nome, 80), img: imgOk(b.img) } : null);
      const mural = {
        missoes: (M.missoes || []).slice(0, 60).map((m) => ({ id: limpa(m.id, 12) || novoId(6), titulo: limpa(m.titulo, 120), texto: limpa(m.texto, 3000), rank: limpa(m.rank, 4), recompensa: limpa(m.recompensa, 200), contrib: +m.contrib || 0, local: limpa(m.local, 24), tipo: limpa(m.tipo, 20), prof: limpa(m.prof, 10), sub: limpa(m.sub, 60), dia: limpa(m.dia, 12), n: Math.max(0, Math.min(12, Math.floor(+m.n || 0))), cad: !!m.cad, img: typeof m.img === "string" && /^\/api\/caderno\/img\/[a-z0-9]{8,24}$/.test(m.img) ? m.img : "", destaque: !!m.destaque, status: ["aberta", "andamento", "concluida"].includes(m.status) ? m.status : "aberta", inscritos: insc(m.id) || (Array.isArray(m.inscritos) ? m.inscritos.slice(0, 30) : []), bicho: bicho(m.bicho), concl: concl(m.id) || null, criada: +m.criada || Date.now() })),
        avisos: (M.avisos || []).slice(0, 40).map((a) => ({ id: limpa(a.id, 12) || novoId(6), titulo: limpa(a.titulo, 120), texto: limpa(a.texto, 3000), fixo: !!a.fixo, t: +a.t || Date.now() }))
      };
      await st.setJSON("hall/mural", mural);
      return json({ mural });
    }
    if (acao === "concluir" && req.method === "POST") {
      const fs = getStore({ name: "fichas-mounteria", consistency: "strong" });
      const ids = (Array.isArray(body.fichas) ? body.fichas : []).map((x) => limpa(x, 24)).filter((x) => /^[a-z0-9]{4,24}$/.test(x)).slice(0, 20);
      if (!ids.length) return json({ erro: "Escolha quem participou." }, 400);
      const mo = {}; MOEDAS.forEach((k) => { mo[k] = Math.max(0, Math.min(99999, Math.floor(+((body.moedas || {})[k]) || 0))); });
      const contrib = Math.max(0, Math.min(9999, Math.floor(+body.contrib || 0))), itens = limpa(body.itens, 600).trim();
      const titulo = limpa(body.titulo, 120) || "Missão";
      const NOMES = { ruby: "ruby", ametista: "ametista", ouro: "ouro", iron: "Iron Rumble", ouroiron: "ouro e Iron Rumble" };
      const resumo = [MOEDAS.filter((k) => mo[k]).map((k) => `${mo[k]} ${NOMES[k]}`).join(", "), contrib ? `${contrib} de contribuição` : "", itens].filter(Boolean).join(" · ");
      const feitos = [];
      for (const id of ids) {
        try {
          const f = await altera(fs, "f/" + id, (f) => {
            if (!f) return undefined;
            f.mesa = f.mesa || {}; f.mesa.moedas = f.mesa.moedas || {};
            MOEDAS.forEach((k) => { f.mesa.moedas[k] = (+f.mesa.moedas[k] || 0) + mo[k]; });
            f.mesa.contrib = (+f.mesa.contrib || 0) + contrib;
            if (itens) f.inventario = (f.inventario ? f.inventario.replace(/\s+$/, "") + "\n" : "") + itens.split(/\n+/).map((l) => "• " + l.replace(/^[•\-\s]+/, "")).join("\n");
            f.hist = Array.isArray(f.hist) ? f.hist : [];
            f.hist.push({ t: Date.now(), txt: `✔ Missão concluída: ${titulo}${resumo ? " · " + resumo : ""}` });
            f.hist = f.hist.slice(-200); f.upd = Date.now();
            return f;
          }, null);
          if (f) feitos.push({ id, nome: [f.nome, f.sobrenome].filter(Boolean).join(" ") || "Sem nome" });
        } catch { /* segue pros outros */ }
      }
      let mural = null;
      if (body.missao) mural = await altera(st, "hall/mural", (M) => {
        const ms = (M.missoes || []).find((x) => x.id === body.missao);
        if (!ms) return undefined;
        ms.status = "concluida"; ms.destaque = false;
        ms.concl = { t: Date.now(), fichas: feitos, resumo };
        return M;
      }, MURAL0);
      return json({ ok: true, feitos, resumo, mural });
    }
    if (acao === "limpar" && req.method === "POST") { await st.setJSON("chat/l/" + limpa(body.local, 24), []); return json({ ok: true }); }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/hall", "/api/hall/*"] };
