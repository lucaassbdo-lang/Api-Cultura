// Reinos da mesa · Netlify Functions + Netlify Blobs
// GET    /api/reinos        → todos os reinos (inclusive marcas de apagado dos reinos de exemplo)
// PUT    /api/reinos/:id    → cria ou atualiza
// DELETE /api/reinos/:id    → apaga (fica uma marca pra não voltar o reino de exemplo)
import { getStore } from "@netlify/blobs";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const okId = (id) => typeof id === "string" && /^[a-z0-9-]{2,40}$/.test(id);
export default async (req) => {
  const store = getStore({ name: "lugares-mounteria", consistency: "strong" });
  const id = new URL(req.url).pathname.replace(/^\/api\/reinos\/?/, "").split("/").filter(Boolean)[0];
  try {
    if (!id) {
      if (req.method !== "GET") return json({ erro: "método" }, 405);
      const { blobs } = await store.list();
      const itens = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
      return json({ itens });
    }
    if (!okId(id)) return json({ erro: "id inválido" }, 400);
    if (req.method === "PUT") {
      const txt = await req.text();
      if (txt.length > 3 * 1024 * 1024) return json({ erro: "grande demais" }, 413);
      let r; try { r = JSON.parse(txt); } catch { return json({ erro: "json inválido" }, 400); }
      if (!r || typeof r !== "object" || Array.isArray(r)) return json({ erro: "reino inválido" }, 400);
      r.id = id; r.upd = Date.now(); delete r.apagado;
      await store.setJSON(id, r);
      return json({ ok: true, upd: r.upd });
    }
    if (req.method === "DELETE") {
      await store.setJSON(id, { id, apagado: true, upd: Date.now() });
      return json({ ok: true });
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/reinos", "/api/reinos/*"] };
