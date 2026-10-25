// Guildas dos players, com chat.
// GET    /api/guildas                 → todas (dados públicos)
// POST   /api/guildas {nome, desc, cor, aberta}
// PUT    /api/guildas/:id {...}        (líder ou mestre)
// DELETE /api/guildas/:id              (líder ou mestre)
// POST   /api/guildas/:id/entrar {codigo?}
// POST   /api/guildas/:id/sair
// POST   /api/guildas/:id/remover {conta}  (líder ou mestre)
// POST   /api/guildas/:id/img {data|tirar} (líder ou mestre: foto da guilda, dataURL já reduzida)
// GET    /api/guildas/:id/chat?desde=t     (membros ou mestre)
// POST   /api/guildas/:id/chat {texto}
import { social, contas, json, quem, pub, ehMestre, limpa, novoId, codigo, altera, listaJSON, postaMsg, lerMsgs } from "../lib/auth.mjs";

const pubG = (g, eu) => {
  const dentro = eu && (g.membros.includes(eu.id) || g.lider === eu.id);
  const o = Object.assign({}, g, { dentro });
  if (!(eu && (g.lider === eu.id || ehMestre(eu)))) delete o.codigo;
  return o;
};

export default async (req) => {
  const st = social();
  const url = new URL(req.url);
  const [id, acao] = url.pathname.replace(/^\/api\/guildas\/?/, "").split("/").filter(Boolean);
  let body = {};
  if (req.method === "POST" || req.method === "PUT") { try { body = await req.json(); } catch { body = {}; } }
  try {
    const eu = await quem(req);
    if (!id && req.method === "GET") {
      const L = await listaJSON(st, "g/");
      const nomes = {};
      for (const c of await listaJSON(contas(), "c/")) nomes[c.id] = c.nome;
      return json({ guildas: L.sort((a, b) => b.membros.length - a.membros.length).map((g) => Object.assign(pubG(g, eu), { nomes: [g.lider, ...g.membros].map((i) => nomes[i] || i) })) });
    }
    if (!eu) return json({ erro: "Entre na sua conta." }, 401);
    if (!id && req.method === "POST") {
      const nome = limpa(body.nome, 32).trim();
      if (nome.length < 3) return json({ erro: "Dá um nome de pelo menos 3 letras pra guilda." }, 400);
      if ((await listaJSON(st, "g/")).some((g) => g.nome.toLowerCase() === nome.toLowerCase())) return json({ erro: "Já existe uma guilda com esse nome." }, 409);
      const g = { id: novoId(8), nome, desc: limpa(body.desc, 600), cor: limpa(body.cor, 9) || "#c58bff", aberta: body.aberta !== false, codigo: codigo(), lider: eu.id, membros: [], criada: Date.now() };
      await st.setJSON("g/" + g.id, g);
      await postaMsg("chat/g/" + g.id, { id: novoId(6), t: Date.now(), sistema: true, texto: `${eu.nome} fundou a guilda ${nome}.` });
      return json({ guilda: pubG(g, eu) });
    }
    const g = await st.get("g/" + id, { type: "json" });
    if (!g) return json({ erro: "Guilda não existe." }, 404);
    const manda = g.lider === eu.id || ehMestre(eu), dentro = g.lider === eu.id || g.membros.includes(eu.id);
    if (acao === "entrar" && req.method === "POST") {
      if (dentro) return json({ guilda: pubG(g, eu) });
      if (!g.aberta && limpa(body.codigo, 10).trim().toUpperCase() !== g.codigo) return json({ erro: "Essa guilda é fechada. Peça o código pro líder." }, 403);
      const n = await altera(st, "g/" + id, (x) => { if (!x.membros.includes(eu.id)) x.membros.push(eu.id); return x; });
      await postaMsg("chat/g/" + id, { id: novoId(6), t: Date.now(), sistema: true, texto: `${eu.nome} entrou na guilda.` });
      return json({ guilda: pubG(n, eu) });
    }
    if (acao === "sair" && req.method === "POST") {
      if (g.lider === eu.id) return json({ erro: "O líder não pode sair. Passe a liderança ou apague a guilda." }, 400);
      await altera(st, "g/" + id, (x) => { x.membros = x.membros.filter((m) => m !== eu.id); return x; });
      await postaMsg("chat/g/" + id, { id: novoId(6), t: Date.now(), sistema: true, texto: `${eu.nome} saiu da guilda.` });
      return json({ ok: true });
    }
    if (acao === "chat") {
      if (!dentro && !ehMestre(eu)) return json({ erro: "Só quem é da guilda vê o chat." }, 403);
      if (req.method === "GET") return json({ msgs: await lerMsgs("chat/g/" + id, +url.searchParams.get("desde") || 0) });
      if (req.method === "POST") {
        const texto = limpa(body.texto, 800).trim();
        if (!texto) return json({ erro: "Mensagem vazia." }, 400);
        const m = { id: novoId(6), t: Date.now(), autor: eu.id, nome: eu.nome, cor: eu.cor, mestre: ehMestre(eu), texto };
        await postaMsg("chat/g/" + id, m);
        return json({ msg: m });
      }
    }
    if (!manda) return json({ erro: "Só o líder da guilda pode fazer isso." }, 403);
    if (acao === "img" && req.method === "POST") {
      const velha = (g.img || "").split("/").pop();
      let url = "";
      if (!body.tirar) {
        const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ""));
        if (!m) return json({ erro: "Formato de imagem não aceito." }, 400);
        const buf = Buffer.from(m[2], "base64");
        if (buf.length > 900 * 1024) return json({ erro: "Imagem grande demais." }, 413);
        const iid = novoId(16);
        await st.set("img/" + iid, buf, { metadata: { ct: m[1], por: eu.id, t: Date.now(), guilda: id } });
        url = "/api/caderno/img/" + iid;
      }
      const n = await altera(st, "g/" + id, (x) => { x.img = url; return x; });
      if (velha && /^[a-z0-9]{8,24}$/.test(velha)) await st.delete("img/" + velha).catch(() => {});
      return json({ guilda: pubG(n, eu) });
    }
    if (acao === "remover" && req.method === "POST") {
      const n = await altera(st, "g/" + id, (x) => { x.membros = x.membros.filter((m) => m !== body.conta); return x; });
      return json({ guilda: pubG(n, eu) });
    }
    if (acao === "lider" && req.method === "POST") {
      const n = await altera(st, "g/" + id, (x) => { if (!x.membros.includes(body.conta)) return undefined; x.membros = x.membros.filter((m) => m !== body.conta).concat([x.lider]); x.lider = body.conta; return x; });
      return json({ guilda: pubG(n, eu) });
    }
    if (!acao && req.method === "PUT") {
      const n = await altera(st, "g/" + id, (x) => {
        if (body.nome) x.nome = limpa(body.nome, 32).trim() || x.nome;
        if (body.desc != null) x.desc = limpa(body.desc, 600);
        if (body.cor) x.cor = limpa(body.cor, 9);
        if (body.aberta != null) x.aberta = !!body.aberta;
        if (body.novoCodigo) x.codigo = codigo();
        return x;
      });
      return json({ guilda: pubG(n, eu) });
    }
    if (!acao && req.method === "DELETE") { const iid = (g.img || "").split("/").pop(); if (iid) await st.delete("img/" + iid).catch(() => {}); await st.delete("g/" + id); await st.delete("chat/g/" + id); return json({ ok: true }); }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/guildas", "/api/guildas/*"] };
