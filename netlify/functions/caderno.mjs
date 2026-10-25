// Caderno do mestre: missões, NPCs e notas privadas. Só o mestre lê e escreve.
// NPCs marcados como "no hall" viram públicos em hall/npcs (sem o campo segredo).
// GET  /api/caderno                 → {itens}            (mestre)
// PUT  /api/caderno {itens}         → grava tudo         (mestre)
// POST /api/caderno/img {data}      → {url}              (mestre; data = dataURL de imagem já reduzida)
// GET  /api/caderno/img/:id         → a imagem           (público; o id é aleatório)
import { social, json, quem, ehMestre, limpa, novoId } from "../lib/auth.mjs";

const TIPOS = ["missao", "npc", "nota", "bicho"];
const imgOk = (u) => (typeof u === "string" && /^\/api\/caderno\/img\/[a-z0-9]{8,24}$/.test(u) ? u : "");
const RANKS = ["F", "E", "D", "C", "B", "A", "A+", "A++"];

function dadosOk(d) {
  if (!d || typeof d !== "object") return null;
  try { const t = JSON.stringify(d); return t.length <= 16000 ? JSON.parse(t) : null; } catch { return null; }
}
function arruma(x) {
  const tipo = TIPOS.includes(x.tipo) ? x.tipo : "nota";
  return {
    id: /^[a-z0-9]{4,16}$/.test(x.id || "") ? x.id : novoId(8),
    tipo,
    titulo: limpa(x.titulo, 120),
    texto: limpa(x.texto, 6000),
    segredo: limpa(x.segredo, 3000),
    img: imgOk(x.img),
    idade: limpa(x.idade, 40),
    profissao: limpa(x.profissao, 80),
    local: limpa(x.local, 24),
    rank: RANKS.includes(x.rank) ? x.rank : "",
    recompensa: limpa(x.recompensa, 200),
    raca: limpa(x.raca, 24),
    classe: limpa(x.classe, 24),
    dados: dadosOk(x.dados),
    pub: !!x.pub,
    t: +x.t || Date.now(),
    upd: Date.now()
  };
}
const bichoPublico = (b) => ({ id: b.id, nome: b.titulo || "Bicho", rank: b.rank, local: b.local, desc: b.texto, img: b.img });
const npcPublico = (n) => ({ id: n.id, nome: n.titulo || "NPC", idade: n.idade, profissao: n.profissao, raca: n.raca, classe: n.classe, desc: n.texto, img: n.img, local: n.local });

export default async (req) => {
  const st = social();
  const partes = new URL(req.url).pathname.replace(/^\/api\/caderno\/?/, "").split("/").filter(Boolean);
  try {
    if (partes[0] === "img" && partes[1] && req.method === "GET") {
      const r = await st.getWithMetadata("img/" + limpa(partes[1], 24), { type: "arrayBuffer" });
      if (!r) return new Response("", { status: 404 });
      return new Response(r.data, { headers: { "content-type": (r.metadata && r.metadata.ct) || "image/webp", "cache-control": "public, max-age=31536000, immutable" } });
    }
    const eu = await quem(req);
    if (!ehMestre(eu)) return json({ erro: "Só o mestre." }, 403);
    if (partes[0] === "img" && req.method === "POST") {
      let b; try { b = await req.json(); } catch { return json({ erro: "imagem inválida" }, 400); }
      const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ""));
      if (!m) return json({ erro: "Formato de imagem não aceito." }, 400);
      const buf = Buffer.from(m[2], "base64");
      if (buf.length > 900 * 1024) return json({ erro: "Imagem grande demais." }, 413);
      const id = novoId(16);
      await st.set("img/" + id, buf, { metadata: { ct: m[1], por: eu.id, t: Date.now() } });
      return json({ url: "/api/caderno/img/" + id });
    }
    if (!partes.length && req.method === "GET") return json({ itens: (await st.get("caderno/itens", { type: "json" })) || [] });
    if (!partes.length && req.method === "PUT") {
      let b; try { b = await req.json(); } catch { b = {}; }
      const itens = (Array.isArray(b.itens) ? b.itens : []).slice(0, 400).map(arruma);
      await st.setJSON("caderno/itens", itens);
      await st.setJSON("hall/npcs", itens.filter((x) => x.tipo === "npc" && x.pub).map(npcPublico));
      await st.setJSON("hall/bichos", itens.filter((x) => x.tipo === "bicho" && x.pub).map(bichoPublico));
      return json({ itens });
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/caderno", "/api/caderno/*"] };
