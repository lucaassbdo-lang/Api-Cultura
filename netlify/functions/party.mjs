// Party da mesa: o mestre (líder) cria, os players entram com código.
// GET    /api/party                 → parties em que eu estou (mestre vê todas)
// POST   /api/party {nome}          → cria (mestre)
// POST   /api/party/entrar {codigo} → entra
// GET    /api/party/:id             → party + membros + fichas dos membros
// POST   /api/party/:id/sair
// POST   /api/party/:id/remover {conta}   (líder ou mestre)
// POST   /api/party/:id/codigo            (líder ou mestre: código novo)
// DELETE /api/party/:id                   (líder ou mestre)
import { getStore } from "@netlify/blobs";
import { social, contas, json, quem, pub, ehMestre, limpa, novoId, codigo, altera, listaJSON } from "../lib/auth.mjs";

const fichasSt = () => getStore({ name: "fichas-mounteria", consistency: "strong" });
const resumo = (f) => ({ id: f.id, nome: [f.nome, f.sobrenome].filter(Boolean).join(" ") || "Sem nome", raca: f.raca || "", classe: f.classe || "", nivel: f.nivel || 1, cor: f.cor || "", dono: f.dono || "", rank: (f.mesa && f.mesa.rank) || "F", mesa: f.mesa || {}, a: f.a || {}, foto: f.foto ? 1 : 0 });

export default async (req) => {
  const st = social();
  const [id, acao] = new URL(req.url).pathname.replace(/^\/api\/party\/?/, "").split("/").filter(Boolean);
  let body = {};
  if (req.method === "POST") { try { body = await req.json(); } catch { body = {}; } }
  try {
    const eu = await quem(req);
    if (!eu) return json({ erro: "Entre na sua conta." }, 401);
    const manda = (p) => p && (p.lider === eu.id || ehMestre(eu));
    if (!id) {
      if (req.method === "GET") {
        const L = (await listaJSON(st, "p/")).filter((p) => ehMestre(eu) || p.lider === eu.id || p.membros.includes(eu.id));
        return json({ parties: L.map((p) => (manda(p) ? p : Object.assign({}, p, { codigo: undefined }))) });
      }
      if (req.method === "POST") {
        if (!ehMestre(eu)) return json({ erro: "Só o mestre cria party." }, 403);
        const nome = limpa(body.nome, 40).trim() || "Party";
        const p = { id: novoId(8), nome, lider: eu.id, codigo: codigo(), membros: [], criada: Date.now() };
        await st.setJSON("p/" + p.id, p);
        return json({ party: p });
      }
    }
    if (id === "entrar" && req.method === "POST") {
      const cod = limpa(body.codigo, 10).trim().toUpperCase();
      const p = (await listaJSON(st, "p/")).find((x) => x.codigo === cod);
      if (!p) return json({ erro: "Código não encontrado." }, 404);
      const n = await altera(st, "p/" + p.id, (x) => { if (!x.membros.includes(eu.id) && x.lider !== eu.id) x.membros.push(eu.id); return x; });
      return json({ party: Object.assign({}, n, { codigo: undefined }) });
    }
    const p = await st.get("p/" + id, { type: "json" });
    if (!p) return json({ erro: "Party não existe." }, 404);
    if (req.method === "GET") {
      if (!manda(p) && !p.membros.includes(eu.id)) return json({ erro: "Você não está nessa party." }, 403);
      const ids = [p.lider, ...p.membros];
      const cs = (await Promise.all(ids.map((i) => contas().get("c/" + i, { type: "json" })))).filter(Boolean).map(pub);
      const fs = (await listaJSON(fichasSt(), "f/")).filter((f) => f.dono && ids.includes(f.dono)).map(resumo);
      return json({ party: manda(p) ? p : Object.assign({}, p, { codigo: undefined }), membros: cs, fichas: fs });
    }
    if (req.method === "POST" && acao === "sair") {
      await altera(st, "p/" + id, (x) => { x.membros = x.membros.filter((m) => m !== eu.id); return x; });
      return json({ ok: true });
    }
    if (!manda(p)) return json({ erro: "Só o líder da party pode fazer isso." }, 403);
    if (req.method === "POST" && acao === "remover") {
      const n = await altera(st, "p/" + id, (x) => { x.membros = x.membros.filter((m) => m !== body.conta); return x; });
      return json({ party: n });
    }
    if (req.method === "POST" && acao === "codigo") {
      const n = await altera(st, "p/" + id, (x) => { x.codigo = codigo(); return x; });
      return json({ party: n });
    }
    if (req.method === "POST" && acao === "nome") {
      const n = await altera(st, "p/" + id, (x) => { x.nome = limpa(body.nome, 40).trim() || x.nome; return x; });
      return json({ party: n });
    }
    if (req.method === "DELETE") { await st.delete("p/" + id); return json({ ok: true }); }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/party", "/api/party/*"] };
