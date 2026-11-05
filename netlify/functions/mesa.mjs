/* ===================================================================
   API//CULTURA · a mesa no Netlify
   Guarda tudo que o site cria (fichas, níveis, ganhos, itens, lojas, jornais,
   arquivos, calendário, ZYX, chat...) no Netlify Blobs, e as imagens também.

   Cada documento é um blob separado:   d/<coleção>/<id>
   Cada coleção tem um carimbo:          v/<coleção>   (muda a cada gravação)
   Um carimbo geral avisa se algo mudou: v/_
   O site pergunta "v/_" de tempos em tempos (é uma leitura só, barata).
   Quando muda, ele pede só as coleções que mudaram e só os documentos novos.
   =================================================================== */
import { getStore } from "@netlify/blobs";

const LIM = 5.8 * 1024 * 1024;           // o Netlify recusa corpo maior que 6 MB
const mesa = () => getStore({ name: "mesa", consistency: "strong" });
const fotos = () => getStore({ name: "mesa-img", consistency: "strong" });
const K = s => encodeURIComponent(String(s));
const json = (o, st = 200, extra = {}) => new Response(JSON.stringify(o), {
  status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
const carimbo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

async function marca(st, c) {
  const v = carimbo();
  await Promise.all([st.set("v/" + K(c), v), st.set("v/_", v)]);
  return v;
}
async function emLotes(lista, n, f) {
  const out = [];
  for (let i = 0; i < lista.length; i += n) out.push(...await Promise.all(lista.slice(i, i + n).map(f)));
  return out;
}

export default async (req) => {
  const url = new URL(req.url);
  const p = url.pathname;
  try {
    /* imagens e vídeos enviados */
    if (p.startsWith("/_blob/")) {
      const id = decodeURIComponent(p.slice(7));
      const r = await fotos().getWithMetadata(id, { type: "arrayBuffer" });
      if (!r || !r.data) return new Response("não achei", { status: 404 });
      return new Response(r.data, { headers: {
        "content-type": (r.metadata && r.metadata.type) || "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable" } });
    }
    const rota = p.replace(/^\/api\/mesa\/?/, "").split("/").filter(Boolean);
    const st = mesa();

    /* o carimbo geral: "mudou alguma coisa?" */
    if (rota[0] === "v" && req.method === "GET") {
      /* o Netlify guarda essa resposta por 3 s e entrega a mesma pra todo mundo, sem rodar a função de novo */
      return new Response(JSON.stringify({ ok: true, v: (await st.get("v/_")) || "0", t: Date.now() }), { status: 200, headers: {
        "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate",
        "netlify-cdn-cache-control": "public, s-maxage=3" } });
    }
    /* o que mudou em cada coleção */
    if (rota[0] === "sync" && req.method === "POST") {
      const corpo = await req.json().catch(() => ({}));
      const cols = corpo.cols || {};
      const out = {};
      await Promise.all(Object.entries(cols).map(async ([c, info]) => {
        const s = (await st.get("v/" + K(c))) || "0";
        if (info && info.s === s && !info.forca) return;
        const { blobs } = await st.list({ prefix: "d/" + K(c) + "/" });
        const tenho = (info && info.e) || {};
        const agora = {};
        blobs.forEach(b => { agora[decodeURIComponent(b.key.slice(("d/" + K(c) + "/").length))] = b.etag; });
        const novos = Object.keys(agora).filter(id => tenho[id] !== agora[id]);
        const docs = {};
        await emLotes(novos, 40, async id => {
          const d = await st.get("d/" + K(c) + "/" + K(id), { type: "json" });
          if (d) docs[id] = { d, e: agora[id] };
        });
        const del = Object.keys(tenho).filter(id => !(id in agora));
        out[c] = { s, docs, del };
      }));
      return json({ ok: true, cols: out });
    }
    /* um documento */
    if (rota[0] === "d" && rota.length >= 3) {
      const c = decodeURIComponent(rota[1]), id = decodeURIComponent(rota.slice(2).join("/"));
      const chave = "d/" + K(c) + "/" + K(id);
      if (req.method === "GET") {
        const d = await st.get(chave, { type: "json" });
        return d ? json({ ok: true, d }) : json({ ok: false }, 404);
      }
      if (req.method === "PUT") {
        const txt = await req.text();
        if (txt.length > LIM) return json({ ok: false, erro: "grande" }, 413);
        const d = JSON.parse(txt);
        await st.setJSON(chave, d);
        await marca(st, c);
        return json({ ok: true });
      }
      if (req.method === "DELETE") {
        await st.delete(chave);
        await marca(st, c);
        return json({ ok: true });
      }
    }
    /* subir imagem ou vídeo */
    if (rota[0] === "img" && req.method === "POST") {
      const buf = await req.arrayBuffer();
      if (!buf.byteLength) return json({ ok: false, erro: "vazio" }, 400);
      if (buf.byteLength > LIM) return json({ ok: false, erro: "grande" }, 413);
      const id = carimbo() + carimbo();
      await fotos().set(id, buf, { metadata: { type: req.headers.get("content-type") || "application/octet-stream" } });
      return json({ ok: true, id });
    }
    return json({ ok: false, erro: "rota" }, 404);
  } catch (e) {
    return json({ ok: false, erro: String(e && e.message || e) }, 500);
  }
};

export const config = { path: ["/api/mesa", "/api/mesa/*", "/_blob/*"] };
