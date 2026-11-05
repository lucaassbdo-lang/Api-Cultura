// API//CULTURA · banco da mesa no Netlify Blobs
// GET    /api/nv/revs            → {revs:{colecao:n}}  (o site pergunta isso a cada ~4 s)
// GET    /api/nv/c/:col?desde=N  → {rev, full, docs:{id:corpo}, gone:[ids]} (sem "desde": tudo)
// GET    /api/nv/d/:col/:id      → {doc}
// PUT    /api/nv/d/:col/:id      → grava o documento inteiro
// DELETE /api/nv/d/:col/:id      → apaga
// POST   /api/nv/up              → sobe imagem/vídeo (corpo cru, até ~5,8 MB) → {id}
// GET    /_blob/:id              → o arquivo
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const config = { path: ["/api/nv/*", "/_blob/*"] };

const mesa = () => getStore({ name: "mesa-apicultura", consistency: "strong" });
const arqs = () => getStore({ name: "arquivos-apicultura" });
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
/* respostas de leitura: o Netlify guarda por 3 s e entrega a mesma pra todo mundo, sem rodar a função de novo */
const jsonCdn = (o) => new Response(JSON.stringify(o), { status: 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate", "netlify-cdn-cache-control": "public, s-maxage=3" } });
const colOk = (s) => typeof s === "string" && s.length > 0 && s.length <= 80 && /^[\w:./-]+$/.test(s) && !s.includes("..");
const idOk = (s) => typeof s === "string" && s.length > 0 && s.length <= 120 && /^[\w:.@-]+$/.test(s);
const TIPOS = /^(image\/(png|jpeg|webp|gif|svg\+xml)|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4|ogg|wav|webm|x-m4a))$/;
const MAX_DOC = 900 * 1024, MAX_ARQ = 5.8 * 1024 * 1024, MAX_DOCS = 2000;

async function lerComEtag(s, key) {
  const r = await s.getWithMetadata(key, { type: "json" });
  return r ? { data: r.data, etag: r.etag } : null;
}
async function altera(s, key, fn, inicial) {
  for (let i = 0; i < 10; i++) {
    const cur = await lerComEtag(s, key);
    const novo = fn(structuredClone(cur ? cur.data : inicial));
    const w = await s.setJSON(key, novo, cur && cur.etag ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (w.modified) return novo;
    await new Promise((r) => setTimeout(r, 25 + Math.random() * 80));
  }
  throw new Error("muita gente mexendo ao mesmo tempo");
}
const chave = (col) => "c/" + col;

/* cada documento guarda em que "rev" mudou (c.r) e cada apagado fica anotado (c.g),
   assim o site pede só o que mudou desde a última vez */
const MAX_GONE = 3000;
function arruma(c) {
  c = c && c.docs ? c : { rev: 0, docs: {} };
  c.r = c.r || {}; c.g = c.g || {}; c.piso = c.piso || 0;
  return c;
}
async function grava(col, id, corpo) {
  const s = mesa();
  const n = await altera(s, chave(col), (c) => {
    c = arruma(c);
    c.rev = (c.rev || 0) + 1;
    if (corpo === null) { delete c.docs[id]; delete c.r[id]; c.g[id] = c.rev; }
    else { c.docs[id] = corpo; c.r[id] = c.rev; delete c.g[id]; }
    const ids = Object.keys(c.docs);
    if (ids.length > MAX_DOCS) ids.sort((a, b) => (c.docs[a]._at || 0) - (c.docs[b]._at || 0)).slice(0, ids.length - MAX_DOCS)
      .forEach((k) => { delete c.docs[k]; delete c.r[k]; c.g[k] = c.rev; });
    const gs = Object.keys(c.g);
    if (gs.length > MAX_GONE) gs.sort((a, b) => c.g[a] - c.g[b]).slice(0, gs.length - MAX_GONE)
      .forEach((k) => { c.piso = Math.max(c.piso, c.g[k]); delete c.g[k]; });
    return c;
  }, { rev: 0, docs: {} });
  await altera(s, "revs", (r) => { r = r || {}; r[col] = n.rev; return r; }, {});
  return n.rev;
}
/* tudo, ou só o que mudou depois de "desde" */
function fatia(c, desde) {
  c = arruma(c);
  if (!(desde >= 0) || desde < c.piso || desde > c.rev || !Object.keys(c.r).length && Object.keys(c.docs).length)
    return { rev: c.rev, full: true, docs: c.docs };
  const docs = {}, gone = [];
  for (const k in c.r) if (c.r[k] > desde && c.docs[k]) docs[k] = c.docs[k];
  for (const k in c.g) if (c.g[k] > desde) gone.push(k);
  return { rev: c.rev, full: false, docs, gone };
}

export default async (req) => {
  const u = new URL(req.url);
  const p = u.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  try {
    if (p[0] === "_blob") {
      const r = await arqs().getWithMetadata(p[1] || "", { type: "arrayBuffer" });
      if (!r) return new Response("não achei", { status: 404 });
      const buf = new Uint8Array(r.data), ct = (r.metadata && r.metadata.ct) || "application/octet-stream";
      const h = { "content-type": ct, "cache-control": "public, max-age=31536000, immutable", "accept-ranges": "bytes" };
      const rg = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
      if (rg) {
        const a = rg[1] ? +rg[1] : buf.length - +rg[2], b = rg[1] && rg[2] ? +rg[2] : buf.length - 1;
        return new Response(buf.subarray(a, b + 1), { status: 206, headers: { ...h, "content-range": `bytes ${a}-${b}/${buf.length}` } });
      }
      return new Response(buf, { headers: h });
    }
    const [, , op, col, id] = p; // api, nv, op...
    if (op === "revs" && req.method === "GET") return jsonCdn({ revs: (await mesa().get("revs", { type: "json" })) || {} });
    if (op === "up" && req.method === "POST") {
      const ct = (req.headers.get("content-type") || "").split(";")[0].trim();
      if (!TIPOS.test(ct)) return json({ erro: "tipo de arquivo não aceito" }, 415);
      const buf = new Uint8Array(await req.arrayBuffer());
      if (!buf.length || buf.length > MAX_ARQ) return json({ erro: "arquivo grande demais" }, 413);
      const nid = crypto.randomBytes(12).toString("hex");
      await arqs().set(nid, buf, { metadata: { ct } });
      return json({ id: nid });
    }
    if (op === "c" && req.method === "GET" && colOk(col)) {
      const c = await mesa().get(chave(col), { type: "json" });
      const d = u.searchParams.get("desde");
      return jsonCdn(fatia(c, d === null || d === "" ? -1 : +d));
    }
    if (op === "d" && colOk(col) && idOk(id)) {
      if (req.method === "GET") { const c = await mesa().get(chave(col), { type: "json" }); return json({ doc: (c && c.docs && c.docs[id]) || null }); }
      if (req.method === "DELETE") return json({ rev: await grava(col, id, null) });
      if (req.method === "PUT") {
        const txt = await req.text();
        if (txt.length > MAX_DOC) return json({ erro: "grande demais" }, 413);
        let o; try { o = JSON.parse(txt); } catch { return json({ erro: "json quebrado" }, 400); }
        if (!o || typeof o !== "object" || Array.isArray(o)) return json({ erro: "precisa ser um objeto" }, 400);
        return json({ rev: await grava(col, id, o) });
      }
    }
    return json({ erro: "rota não existe" }, 404);
  } catch (e) {
    return json({ erro: String((e && e.message) || e) }, 500);
  }
};
