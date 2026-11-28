// Aparelhos do mestre: quem passou pela porta do mestre fica guardado aqui.
// A chave do aparelho fica só no navegador dele; aqui guardamos o hash da chave,
// o IP e o navegador, pra o mestre ver a lista e tirar quem quiser.
import { createHash } from "node:crypto";

const PORTA_SAL = "kf-3a9c71e0";
const PORTA_VOLTAS = 24000;
export const PORTA_SELO = "98fb3353f2aaea4f9b58c1872a89096aa1bfd7e3dab732e94269948969d78fac";

/* mesma conta da porta do site: sal + 24.000 voltas de SHA-256 */
export function selar(txt) {
  let h = Buffer.from(PORTA_SAL + ":" + String(txt).trim().toLowerCase(), "utf8");
  for (let i = 0; i < PORTA_VOLTAS; i++) h = createHash("sha256").update(h).digest();
  return h.toString("hex");
}

export const hashChave = (t) => createHash("sha256").update("kf-mestre:" + t).digest("hex");

export const lerAparelhos = async (store) => {
  const L = await store.get("mestre:aparelhos", { type: "json" });
  return Array.isArray(L) ? L : [];
};

/* devolve o aparelho se a chave for de um aparelho do mestre */
export async function aparelhoDoMestre(store, chave) {
  if (typeof chave !== "string" || chave.length < 20) return null;
  const h = hashChave(chave);
  return (await lerAparelhos(store)).find((a) => a.h === h) || null;
}

export const ipDe = (req, context) =>
  context?.ip ||
  req.headers.get("x-nf-client-connection-ip") ||
  (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
  "?";
