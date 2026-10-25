// GET  /api/rolagem              → as rolagens que valem pra mim {raca, classe}
// POST /api/rolagem/raca|classe  → rola 2d20 (2 chances por PC e por conta; vale a melhor)
// POST /api/rolagem/reset {conta, tipo}  → o mestre zera a rolagem de alguém
import crypto from "node:crypto";
import { ipDe, chave, rolStore, TIPOS, lerRolagem } from "../lib/trava.mjs";
import { quem, ehMestre, slugNome, altera, json, listaJSON } from "../lib/auth.mjs";

const d20 = () => crypto.randomInt(1, 21);
const CHANCES = 2;
// rolagens antigas (3d20 de uma vez) contam como uma chance usada
const tentativas = (r) => (r ? (Array.isArray(r.tent) ? r.tent : Array.isArray(r.d) ? [r.d] : []) : []);

export default async (req, ctx) => {
  const k = chave(ipDe(req, ctx));
  const st = rolStore();
  const tipo = new URL(req.url).pathname.replace(/^\/api\/rolagem\/?/, "").split("/")[0];
  try {
    const eu = await quem(req);
    if (req.method === "GET" && !tipo) {
      const r = await lerRolagem(k, eu && eu.id);
      return json({ pc: k.slice(0, 6), raca: r.raca, classe: r.classe });
    }
    if (req.method === "POST" && TIPOS[tipo]) {
      const atual = await lerRolagem(k, eu && eu.id);
      const ant = atual[tipo];
      const tent = tentativas(ant);
      if (tent.length >= CHANCES) {
        const fim = await lerRolagem(k, eu && eu.id);
        return json({ pc: k.slice(0, 6), raca: fim.raca, classe: fim.classe, ja: true, acabou: true });
      }
      const nova = [d20(), d20()];
      const todas = [...tent, nova];
      const melhor = todas.reduce((m, x) => (Math.max(...x) > Math.max(...m) ? x : m), todas[0]);
      const r = { d: melhor, tent: todas, t: Date.now() };
      // grava no PC e na conta (trocar de PC ou de conta não dá chance nova)
      await altera(st, "pc/" + k, (x) => { if (tentativas(x[tipo]).length >= todas.length) return undefined; x[tipo] = r; return x; }, {});
      if (eu) await altera(st, "conta/" + eu.id, (x) => { x[tipo] = r; x.pcs = [...new Set([...(x.pcs || []), k])]; return x; }, {});
      const fim = await lerRolagem(k, eu && eu.id);
      return json({ pc: k.slice(0, 6), raca: fim.raca, classe: fim.classe, nova });
    }
    if (req.method === "POST" && tipo === "reset") {
      if (!ehMestre(eu)) return json({ erro: "Só o mestre pode zerar rolagem." }, 403);
      let body = {}; try { body = await req.json(); } catch {}
      const alvo = slugNome(body.conta), tipos = TIPOS[body.tipo] ? [body.tipo] : ["raca", "classe"];
      const ct = await st.get("conta/" + alvo, { type: "json" });
      const pcs = (ct && ct.pcs) || [];
      await altera(st, "conta/" + alvo, (x) => { tipos.forEach((t) => delete x[t]); return x; }, {});
      for (const p of pcs) await altera(st, "pc/" + p, (x) => { tipos.forEach((t) => delete x[t]); return x; }, {});
      return json({ ok: true, pcs: pcs.length });
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/rolagem", "/api/rolagem/*"] };
