// API das fichas da mesa · Netlify Functions + Netlify Blobs
// GET    /api/fichas                    → lista {id, etag} das fichas ativas
// GET    /api/fichas?lixeira=1          → fichas apagadas (últimos 30 dias)
// GET    /api/fichas/:id                → ficha completa + etag
// PUT    /api/fichas/:id                → salva {ficha, etag}; 409 se outra pessoa salvou antes
// DELETE /api/fichas/:id                → manda pra lixeira
// POST   /api/fichas/:id/restaurar      → tira da lixeira
import { getStore } from "@netlify/blobs";

const MAX = 4 * 1024 * 1024;
const TRINTA_DIAS = 30 * 24 * 3600 * 1000;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
async function lerComEtag(store, key) {
  const r = await store.getWithMetadata(key, { type: "json" });
  if (!r) return null;
  let etag = r.etag;
  if (!etag) {
    const m = await store.getMetadata(key).catch(() => null);
    etag = m && m.etag;
  }
  if (!etag) {
    const { blobs } = await store.list({ prefix: key });
    const b = blobs.find((x) => x.key === key);
    etag = b && b.etag;
  }
  return { data: r.data, etag };
}
const okId = (id) => typeof id === "string" && /^[a-z0-9]{4,24}$/.test(id);

export default async (req) => {
  const store = getStore({ name: "fichas-mesa", consistency: "strong" });
  const url = new URL(req.url);
  const [id, acao] = url.pathname.replace(/^\/api\/fichas\/?/, "").split("/").filter(Boolean);
  try {
    if (!id) {
      if (req.method !== "GET") return json({ erro: "método" }, 405);
      if (url.searchParams.get("lixeira")) {
        const { blobs } = await store.list({ prefix: "t/" });
        const itens = [];
        for (const b of blobs) {
          const d = await store.get(b.key, { type: "json" });
          if (!d) continue;
          if (Date.now() - (d._apagada || 0) > TRINTA_DIAS) { await store.delete(b.key); continue; }
          itens.push({ id: b.key.slice(2), nome: [d.nome, d.sobrenome].filter(Boolean).join(" ") || "Sem nome", raca: d.raca || "", classe: d.classe || "", cor: d.cor || "", apagada: d._apagada || 0 });
        }
        return json({ itens });
      }
      const { blobs } = await store.list({ prefix: "f/" });
      return json({ itens: blobs.map((b) => ({ id: b.key.slice(2), etag: b.etag })) });
    }
    if (!okId(id)) return json({ erro: "id inválido" }, 400);
    const key = "f/" + id;

    if (req.method === "GET") {
      const r = await lerComEtag(store, key);
      if (!r) return json({ erro: "não existe" }, 404);
      return json({ ficha: r.data, etag: r.etag });
    }

    if (req.method === "PUT") {
      const txt = await req.text();
      if (txt.length > MAX) return json({ erro: "ficha grande demais" }, 413);
      let body; try { body = JSON.parse(txt); } catch { return json({ erro: "json inválido" }, 400); }
      const f = body && body.ficha;
      if (!f || typeof f !== "object" || Array.isArray(f)) return json({ erro: "ficha inválida" }, 400);
      f.id = id; f.upd = Date.now();
      const opts = body.etag ? { onlyIfMatch: body.etag } : { onlyIfNew: true };
      const w = await store.setJSON(key, f, opts);
      if (!w.modified) {
        const cur = await lerComEtag(store, key);
        if (!cur) { // apagada por alguém enquanto você editava: recria
          const w2 = await store.setJSON(key, f, { onlyIfNew: true });
          return json({ etag: w2.etag, recriada: true });
        }
        return json({ conflito: true, ficha: cur.data, etag: cur.etag }, 409);
      }
      return json({ etag: w.etag });
    }

    if (req.method === "DELETE") {
      const cur = await store.get(key, { type: "json" });
      if (cur) { cur._apagada = Date.now(); await store.setJSON("t/" + id, cur); await store.delete(key); }
      return json({ ok: true });
    }

    if (req.method === "POST" && acao === "restaurar") {
      const t = await store.get("t/" + id, { type: "json" });
      if (!t) return json({ erro: "não está na lixeira" }, 404);
      delete t._apagada; t.upd = Date.now();
      const w = await store.setJSON(key, t, { onlyIfNew: true });
      if (!w.modified) return json({ erro: "já existe uma ficha com esse id" }, 409);
      await store.delete("t/" + id);
      return json({ etag: w.etag });
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String(e && e.message || e) }, 500);
  }
};

export const config = { path: ["/api/fichas", "/api/fichas/*"] };
