// Arena online do KON//FUSÃO no Netlify: guarda a luta aberta no Netlify Blobs.
// GET  /api/arena          -> {s, rev}
// GET  /api/arena?rev=N    -> {rev, igual:true} se nada mudou (consulta barata: não manda a luta de novo)
// POST /api/arena          -> body {s, base}; recusa com 409 se alguém salvou antes.
import { getStore } from "@netlify/blobs";

const json = (o, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });

export default async (req) => {
  /* consistência forte: sem isso o Blobs pode devolver a luta/versão antiga por alguns segundos (arena lenta e falsos "alguém mexeu antes") */
  const store = getStore({ name: "konfusao", consistency: "strong" });
  if (req.method === "GET") {
    const tem = new URL(req.url).searchParams.get("rev");
    if (tem != null) {
      const r = await store.get("arena:rev");
      if (r != null && Number(r) === Number(tem)) return json({ rev: Number(r), igual: true });
    }
    return json((await store.get("arena", { type: "json" })) || { s: "null", rev: 0 });
  }
  if (req.method !== "POST") return new Response("Método não aceito", { status: 405 });
  const atual = (await store.get("arena", { type: "json" })) || { s: "null", rev: 0 };
  let corpo;
  try { corpo = await req.json(); } catch { return json({ erro: "JSON inválido" }, 400); }
  if (typeof corpo.s !== "string" || corpo.s.length > 900_000) return json({ erro: "Arena inválida" }, 400);
  if (!corpo.apaga && corpo.base != null && corpo.base !== atual.rev) return json({ conflito: true, atual }, 409);
  const novo = { s: corpo.s, rev: corpo.apaga ? 0 : atual.rev + 1, em: Date.now() };
  await store.setJSON("arena", novo);
  await store.set("arena:rev", String(novo.rev));
  return json({ ok: true, rev: novo.rev });
};

export const config = { path: "/api/arena" };
