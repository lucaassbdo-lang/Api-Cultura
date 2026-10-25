// Backup da mesa (só o mestre)
// GET  /api/mestre/mesa            → contas com o resumo do 2d20 de cada uma
// GET  /api/mestre/backup          → tudo: fichas, lixeira, contas (sem senha), parties, guildas, hall, lugares, rolagens
// POST /api/mestre/restaurar {fichas:[...], hall?, lugares?}  → grava de volta
import { getStore } from "@netlify/blobs";
import { social, contas, json, quem, pub, ehMestre, listaJSON } from "../lib/auth.mjs";
import { rolStore } from "../lib/trava.mjs";

const fichasSt = () => getStore({ name: "fichas-mounteria", consistency: "strong" });
const lugaresSt = () => getStore({ name: "lugares-mounteria", consistency: "strong" });
const okId = (id) => typeof id === "string" && /^[a-z0-9]{4,24}$/.test(id);

export default async (req) => {
  const acao = new URL(req.url).pathname.replace(/^\/api\/mestre\/?/, "").split("/")[0];
  try {
    const eu = await quem(req);
    if (!ehMestre(eu)) return json({ erro: "Só o mestre." }, 403);
    if (req.method === "GET" && acao === "backup") {
      const fs = fichasSt(), so = social();
      const [fichas, lixeira, cs, parties, guildas, lugares, rolPc, rolConta] = await Promise.all([
        listaJSON(fs, "f/"), listaJSON(fs, "t/"), listaJSON(contas(), "c/"), listaJSON(so, "p/"), listaJSON(so, "g/"), listaJSON(lugaresSt(), ""), listaJSON(rolStore(), "pc/"), listaJSON(rolStore(), "conta/")]);
      const hall = { locais: await so.get("hall/locais", { type: "json" }), mural: await so.get("hall/mural", { type: "json" }) };
      const caderno = (await so.get("caderno/itens", { type: "json" })) || [];
      const mapa = (await so.get("mapa/estado", { type: "json" })) || null;
      return json({ versao: 1, feito: Date.now(), por: eu.nome, fichas, lixeira, contas: cs.map(pub), parties, guildas, hall, caderno, mapa, lugares, rolagens: { pcs: rolPc.length, contas: rolConta.length } });
    }
    if (req.method === "GET" && acao === "mesa") {
      const cs = await listaJSON(contas(), "c/");
      const rs = rolStore();
      const resumo = (r) => { if (!r) return null; const tent = Array.isArray(r.tent) ? r.tent : Array.isArray(r.d) ? [r.d] : []; return { melhor: r.d && r.d.length ? Math.max(...r.d) : 0, usadas: tent.length }; };
      const L = await Promise.all(cs.map(async (c) => { const r = (await rs.get("conta/" + c.id, { type: "json" })) || {}; return Object.assign(pub(c), { rol: { raca: resumo(r.raca), classe: resumo(r.classe) } }); }));
      return json({ contas: L.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")) });
    }
    if (req.method === "POST" && acao === "restaurar") {
      let b; try { b = await req.json(); } catch { return json({ erro: "json inválido" }, 400); }
      const fs = fichasSt();
      let n = 0;
      for (const f of Array.isArray(b.fichas) ? b.fichas : []) {
        if (!f || !okId(f.id)) continue;
        f.upd = Date.now();
        await fs.setJSON("f/" + f.id, f);
        n++;
      }
      if (b.hall && b.hall.locais) await social().setJSON("hall/locais", b.hall.locais);
      if (b.hall && b.hall.mural) await social().setJSON("hall/mural", b.hall.mural);
      if (b.mapa && Array.isArray(b.mapa.sessoes)) await social().setJSON("mapa/estado", b.mapa);
      if (Array.isArray(b.caderno)) {
        await social().setJSON("caderno/itens", b.caderno);
        await social().setJSON("hall/npcs", b.caderno.filter((x) => x && x.tipo === "npc" && x.pub).map((n) => ({ id: n.id, nome: n.titulo || "NPC", idade: n.idade || "", profissao: n.profissao || "", desc: n.texto || "", img: n.img || "", local: n.local || "" })));
        await social().setJSON("hall/bichos", b.caderno.filter((x) => x && x.tipo === "bicho" && x.pub).map((n) => ({ id: n.id, nome: n.titulo || "Bicho", rank: n.rank || "", local: n.local || "", desc: n.texto || "", img: n.img || "" })));
      }
      return json({ ok: true, fichas: n });
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/mestre", "/api/mestre/*"] };
