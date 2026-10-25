// Forja da mesa: o ferreiro sugere um item, o mestre aprova (ajustando o que quiser) e o item cai no inventário da ficha.
// GET  /api/forja                         → mestre: todas as sugestões · player: as dele
// POST /api/forja {ficha, item}           → player manda sugestão (a ficha tem que ser dele)
// POST /api/forja {ficha, item, base, nota} → player manda melhoria de um item já aprovado (base = id dele)
// POST /api/forja/:id/aprovar {item}      → mestre aprova e põe no inventário da ficha
// POST /api/forja/:id/recusar {motivo}    → mestre recusa
// POST /api/forja/dar {ficha, item}       → mestre gera e dá direto pra ficha
import { getStore } from "@netlify/blobs";
import { social, json, quem, ehMestre, limpa, novoId, altera } from "../lib/auth.mjs";

const fichasSt = () => getStore({ name: "fichas-mounteria", consistency: "strong" });
const PATENTES = ["Gambiarra", "Comum", "Incomum", "Raro", "Lendário", "Único"];
const TIPOS = ["Arma", "Armadura", "Acessório", "Ferramenta", "Outro"];
const okId = (id) => typeof id === "string" && /^[a-z0-9]{4,24}$/.test(id);

const item = (x = {}) => ({
  nome: limpa(x.nome, 80).trim(),
  tipo: TIPOS.includes(x.tipo) ? x.tipo : "Arma",
  materiais: limpa(x.materiais, 400),
  patente: PATENTES.includes(x.patente) ? x.patente : "",
  durabilidade: Math.max(0, Math.min(999, Math.floor(+x.durabilidade || 0))),
  encant: limpa(x.encant, 400),
  efeito: limpa(x.efeito, 800),
  desc: limpa(x.desc, 1200),
  dado: Math.max(0, Math.min(999, Math.floor(+x.dado || 0)))
});
const linha = (i) => `• ${i.nome}${i.patente ? ` [${i.patente}${i.durabilidade ? `, ${i.durabilidade} de durabilidade` : ""}]` : ""} (${i.tipo})${i.efeito ? ` — ${i.efeito}` : ""}${i.encant ? ` · Encantamento: ${i.encant}` : ""}${i.materiais ? ` · Feito de: ${i.materiais}` : ""}`;

async function poeNoInventario(fid, it, quemDeu) {
  const st = fichasSt(), key = "f/" + fid;
  for (let k = 0; k < 6; k++) {
    const r = await st.getWithMetadata(key, { type: "json" });
    if (!r) throw new Error("ficha não existe");
    let etag = r.etag;
    if (!etag) { const { blobs } = await st.list({ prefix: key }); const b = blobs.find((x) => x.key === key); etag = b && b.etag; }
    const f = r.data;
    f.inventario = ((f.inventario || "").trim() ? f.inventario.trim() + "\n" : "") + linha(it);
    f.hist = Array.isArray(f.hist) ? f.hist : [];
    f.hist.push({ t: Date.now(), txt: `Forja: ${it.nome} entrou no inventário (${quemDeu}).` });
    f.hist = f.hist.slice(-200);
    f.upd = Date.now();
    const w = await st.setJSON(key, f, etag ? { onlyIfMatch: etag } : {});
    if (!w || w.modified !== false) return f;
    await new Promise((res) => setTimeout(res, 60));
  }
  throw new Error("a ficha estava sendo salva, tenta de novo");
}

async function trocaNoInventario(fid, velho, novo) {
  const st = fichasSt(), key = "f/" + fid;
  for (let k = 0; k < 6; k++) {
    const r = await st.getWithMetadata(key, { type: "json" });
    if (!r) throw new Error("ficha não existe");
    let etag = r.etag;
    if (!etag) { const { blobs } = await st.list({ prefix: key }); const b = blobs.find((x) => x.key === key); etag = b && b.etag; }
    const f = r.data, inv = (f.inventario || "").split("\n"), la = linha(velho), ln = linha(novo);
    const i = inv.findIndex((l) => l.trim() === la.trim());
    if (i >= 0) inv[i] = ln; else inv.push(ln);
    f.inventario = inv.filter((l, j) => l.trim() || j < inv.length - 1).join("\n").trim();
    f.hist = Array.isArray(f.hist) ? f.hist : [];
    f.hist.push({ t: Date.now(), txt: `Forja: ${novo.nome} foi melhorado${novo.patente && novo.patente !== velho.patente ? ` (${velho.patente || "sem patente"} → ${novo.patente})` : ""}.` });
    f.hist = f.hist.slice(-200);
    f.upd = Date.now();
    const w = await st.setJSON(key, f, etag ? { onlyIfMatch: etag } : {});
    if (!w || w.modified !== false) return f;
    await new Promise((res) => setTimeout(res, 60));
  }
  throw new Error("a ficha estava sendo salva, tenta de novo");
}

export default async (req) => {
  const st = social();
  const [a, b] = new URL(req.url).pathname.replace(/^\/api\/forja\/?/, "").split("/").filter(Boolean);
  let body = {};
  if (req.method === "POST") { try { body = await req.json(); } catch { body = {}; } }
  try {
    const eu = await quem(req);
    if (!eu) return json({ erro: "Entre na sua conta." }, 401);
    const todas = async () => (await st.get("forja/sug", { type: "json" })) || [];
    if (req.method === "GET" && !a) {
      const L = await todas();
      return json({ sugestoes: ehMestre(eu) ? L : L.filter((x) => x.autor === eu.id) });
    }
    if (req.method === "POST" && !a) {
      if (!okId(body.ficha)) return json({ erro: "Escolha a ficha do ferreiro." }, 400);
      const f = await fichasSt().get("f/" + body.ficha, { type: "json" });
      if (!f) return json({ erro: "Ficha não encontrada." }, 404);
      if (f.dono && f.dono !== eu.id && !ehMestre(eu)) return json({ erro: "Essa ficha não é sua." }, 403);
      const it = item(body.item);
      if (!it.nome) return json({ erro: "Dê um nome pro item." }, 400);
      const s = { id: novoId(8), t: Date.now(), autor: eu.id, autorNome: eu.nome, ficha: body.ficha, fichaNome: [f.nome, f.sobrenome].filter(Boolean).join(" ") || "Sem nome", item: it, status: "pendente", resposta: "" };
      if (body.base) {
        const base = (await todas()).find((x) => x.id === body.base);
        if (!base || base.status !== "aprovada" || base.base || base.ficha !== body.ficha) return json({ erro: "Esse item não pode ser melhorado." }, 400);
        if ((await todas()).some((x) => x.base === base.id && x.status === "pendente")) return json({ erro: "Esse item já tem uma melhoria esperando o mestre." }, 409);
        s.base = base.id; s.antes = base.item; s.nota = limpa(body.nota, 600);
      }
      await altera(st, "forja/sug", (L) => { L.unshift(s); return L.slice(0, 300); }, []);
      return json({ sugestao: s });
    }
    if (!ehMestre(eu)) return json({ erro: "Só o mestre." }, 403);
    if (req.method === "POST" && a === "dar") {
      if (!okId(body.ficha)) return json({ erro: "Escolha a ficha." }, 400);
      const it = item(body.item);
      if (!it.nome) return json({ erro: "O item precisa de nome." }, 400);
      await poeNoInventario(body.ficha, it, "dado pelo mestre");
      return json({ ok: true, linha: linha(it) });
    }
    if (req.method === "POST" && b && (b === "aprovar" || b === "recusar")) {
      const L = await todas();
      const s = L.find((x) => x.id === a);
      if (!s) return json({ erro: "Sugestão não existe." }, 404);
      if (s.status !== "pendente") return json({ erro: "Essa sugestão já foi respondida." }, 409);
      let it = s.item;
      const base = s.base ? L.find((x) => x.id === s.base) : null;
      if (b === "aprovar") { it = item(Object.assign({}, s.item, body.item || {})); if (base) await trocaNoInventario(s.ficha, base.item, it); else await poeNoInventario(s.ficha, it, "forjado e aprovado pelo mestre"); }
      const novo = await altera(st, "forja/sug", (X) => { const y = X.find((x) => x.id === a); if (!y) return undefined; y.status = b === "aprovar" ? "aprovada" : "recusada"; y.item = it; y.resposta = limpa(body.motivo, 600); y.resp = Date.now();
        if (b === "aprovar" && y.base) { const z = X.find((x) => x.id === y.base); if (z) { z.versoes = (Array.isArray(z.versoes) ? z.versoes : []).concat([{ t: Date.now(), item: z.item, nota: y.nota || "" }]).slice(-30); z.item = it; z.upd = Date.now(); } }
        return X; }, []);
      return json({ sugestoes: novo });
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/forja", "/api/forja/*"] };
