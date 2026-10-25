// Mapa da mesa: o mestre separa as sessões, cada uma com seu mapa e suas fichas, e arrasta os ícones.
// GET /api/mapa        → {sessoes, atual}  (players só veem as sessões abertas)
// PUT /api/mapa {...}  → grava (mestre)
import { social, json, quem, ehMestre, limpa, novoId } from "../lib/auth.mjs";

const imgOk = (u) => (typeof u === "string" && /^\/api\/caderno\/img\/[a-z0-9]{8,24}$/.test(u) ? u : "");
const num = (v) => Math.max(0, Math.min(100, Math.round((+v || 0) * 10) / 10));
const okF = (id) => typeof id === "string" && /^[a-z0-9]{4,24}$/.test(id);
function arruma(s) {
  const fichas = (Array.isArray(s.fichas) ? s.fichas : []).filter(okF).slice(0, 40);
  const tokens = {};
  for (const [k, v] of Object.entries(s.tokens || {})) if (okF(k) && fichas.includes(k) && v) tokens[k] = { x: num(v.x), y: num(v.y) };
  const marcas = (Array.isArray(s.marcas) ? s.marcas : []).slice(0, 60).map((m) => ({ id: limpa(m.id, 12) || novoId(6), x: num(m.x), y: num(m.y), txt: limpa(m.txt, 80) }));
  return { id: /^[a-z0-9]{4,16}$/.test(s.id || "") ? s.id : novoId(8), nome: limpa(s.nome, 60).trim() || "Sessão", nota: limpa(s.nota, 600), img: imgOk(s.img), aberta: !!s.aberta, fichas, tokens, marcas, t: +s.t || Date.now() };
}
export default async (req) => {
  const st = social();
  try {
    const eu = await quem(req);
    const E = (await st.get("mapa/estado", { type: "json" })) || { sessoes: [], atual: "" };
    if (req.method === "GET") {
      const m = ehMestre(eu);
      return json({ sessoes: m ? E.sessoes : E.sessoes.filter((s) => s.aberta), atual: E.atual, mestre: m });
    }
    if (!ehMestre(eu)) return json({ erro: "Só o mestre mexe no mapa." }, 403);
    if (req.method === "PUT") {
      let b; try { b = await req.json(); } catch { b = {}; }
      const sessoes = (Array.isArray(b.sessoes) ? b.sessoes : []).slice(0, 30).map(arruma);
      const novo = { sessoes, atual: sessoes.some((s) => s.id === b.atual) ? b.atual : (sessoes[0] || {}).id || "" };
      await st.setJSON("mapa/estado", novo);
      return json(Object.assign({ mestre: true }, novo));
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/mapa"] };
