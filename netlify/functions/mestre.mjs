// Porta do mestre no servidor.
// POST /api/mestre {acao:"entra", senha}      -> confere a senha e guarda o aparelho; devolve {chave}
// POST /api/mestre {acao:"confere", chave}    -> o aparelho ainda é do mestre? (atualiza IP e último acesso)
// POST /api/mestre {acao:"lista", chave}      -> aparelhos guardados (IP, navegador, datas)
// POST /api/mestre {acao:"tira", chave, id}   -> tira um aparelho da lista
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";
import { selar, PORTA_SELO, hashChave, lerAparelhos, ipDe } from "../lib/mestre.mjs";

const json = (o, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });
const MAX_TENTATIVAS = 8;
const JANELA = 15 * 60 * 1000;

export default async (req, context) => {
  if (req.method !== "POST") return new Response("Método não aceito", { status: 405 });
  const store = getStore({ name: "konfusao", consistency: "strong" });
  let b;
  try { b = await req.json(); } catch { return json({ erro: "JSON inválido" }, 400); }
  const ip = ipDe(req, context);
  const nav = (req.headers.get("user-agent") || "").slice(0, 200);
  const agora = Date.now();

  if (b.acao === "entra") {
    /* trava chute de senha: 8 erros em 15 minutos por IP */
    const kt = "mestre:tentativas:" + ip;
    let t = (await store.get(kt, { type: "json" })) || { n: 0, em: agora };
    if (agora - t.em > JANELA) t = { n: 0, em: agora };
    if (t.n >= MAX_TENTATIVAS) return json({ erro: "Muitas tentativas. Espere 15 minutos." }, 429);
    if (typeof b.senha !== "string" || !b.senha || selar(b.senha) !== PORTA_SELO) {
      t.n++;
      await store.setJSON(kt, t);
      return json({ erro: "O selo não reconhece essa voz." }, 403);
    }
    const chave = randomBytes(24).toString("base64url");
    const L = await lerAparelhos(store);
    L.push({ id: randomBytes(5).toString("hex"), h: hashChave(chave), ip, ipUlt: ip, nav, em: agora, ult: agora });
    while (L.length > 20) L.shift();
    await store.setJSON("mestre:aparelhos", L);
    return json({ ok: true, chave });
  }

  const L = await lerAparelhos(store);
  const eu = typeof b.chave === "string" ? L.find((a) => a.h === hashChave(b.chave)) : null;
  if (!eu) return json({ erro: "Este aparelho não está na lista do mestre." }, 403);

  if (b.acao === "confere") {
    eu.ult = agora;
    eu.ipUlt = ip;
    eu.nav = nav || eu.nav;
    await store.setJSON("mestre:aparelhos", L);
    return json({ ok: true, id: eu.id });
  }
  if (b.acao === "lista") {
    return json({ ok: true, eu: eu.id, aparelhos: L.map(({ h, ...a }) => a) });
  }
  if (b.acao === "tira") {
    const N = L.filter((a) => a.id !== (b.id || eu.id));
    await store.setJSON("mestre:aparelhos", N);
    return json({ ok: true });
  }
  return json({ erro: "ação inválida" }, 400);
};

export const config = { path: "/api/mestre" };
