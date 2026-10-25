// Trava do 2d20: cada PC (IP) e cada conta tem 2 chances pra raça e 2 pra classe, roladas no servidor. Vale a melhor.
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const SUBR = { meiodemonio: 10, meiovampiro: 12, orchumano: 12, clerigo: 8, costurado: 12, kitsune: 16, fada: 10, humanomagico: 13, gigantecombatente: 12, meiobesta: 16, ghostwalker: 11 };
export const SUBC = { berserkerlutador: 14, loucura: 8, curandeiro: 11, ciborg: 12, ferreiro: 18, mongemago: 14, ilusionista: 14, domador: 12, necromante: 16, espadachimhollow: 16 };
export const TIPOS = { raca: SUBR, classe: SUBC };

export function ipDe(req, ctx) {
  return (ctx && ctx.ip) || req.headers.get("x-nf-client-connection-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "sem-ip";
}
// o IP nunca é guardado: vira um código que não dá pra desfazer
export function chave(ip) {
  return crypto.createHash("sha256").update("mounteria|" + (process.env.ROLAGEM_SAL || "v.vilen-2047") + "|" + ip).digest("hex").slice(0, 24);
}
export const rolStore = () => getStore({ name: "rolagens-mounteria", consistency: "strong" });
export const maior = (r) => (r && Array.isArray(r.d) && r.d.length ? Math.max(...r.d) : 0);
// a rolagem que vale: a da conta; se a conta não rolou, a do PC
export async function lerRolagem(k, contaId) {
  const st = rolStore();
  const [pc, ct] = await Promise.all([st.get("pc/" + k, { type: "json" }), contaId ? st.get("conta/" + contaId, { type: "json" }) : null]);
  const r = {};
  for (const t of ["raca", "classe"]) r[t] = (ct && ct[t]) || (pc && pc[t]) || null;
  return r;
}
