// Contas da mesa: senha com scrypt, sessão por token assinado (HMAC).
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const contas = () => getStore({ name: "contas-mounteria", consistency: "strong" });
export const social = () => getStore({ name: "social-mounteria", consistency: "strong" });
export const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

let SEG = null;
async function segredo() {
  if (process.env.SESSAO_SEGREDO) return process.env.SESSAO_SEGREDO;
  if (SEG) return SEG;
  const st = contas();
  let s = await st.get("config/segredo");
  if (!s) {
    await st.set("config/segredo", crypto.randomBytes(32).toString("hex"), { onlyIfNew: true });
    s = await st.get("config/segredo");
  }
  return (SEG = s);
}
const assina = async (p) => crypto.createHmac("sha256", await segredo()).update(p).digest("base64url");
export async function token(id) {
  const p = Buffer.from(JSON.stringify({ id, exp: Date.now() + 1000 * 60 * 60 * 24 * 90 })).toString("base64url");
  return p + "." + (await assina(p));
}
export async function quem(req) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const [p, sig] = t.split(".");
  if (!p || !sig) return null;
  const ok = await assina(p);
  if (ok.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(ok), Buffer.from(sig))) return null;
  let d; try { d = JSON.parse(Buffer.from(p, "base64url").toString()); } catch { return null; }
  if (!d || !d.id || d.exp < Date.now()) return null;
  const c = await contas().get("c/" + d.id, { type: "json" });
  return c && !c.banido ? c : null;
}
export const pub = (c) => c && { id: c.id, nome: c.nome, papel: c.papel, cor: c.cor || "", criada: c.criada };
export const ehMestre = (c) => !!c && c.papel === "mestre";
export const hashSenha = (senha, sal) => crypto.scryptSync(String(senha), sal, 32).toString("hex");
export const slugNome = (n) => String(n || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
export const novoId = (n = 8) => crypto.randomBytes(n).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, n).toLowerCase();
export const codigo = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[crypto.randomInt(32)]).join("");
export const limpa = (s, n) => String(s ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").slice(0, n);

// lê, muda e grava com controle de concorrência (tenta de novo se alguém salvou junto)
export async function lerComEtag(store, key) {
  const r = await store.getWithMetadata(key, { type: "json" });
  if (!r) return null;
  let etag = r.etag;
  if (!etag) { const m = await store.getMetadata(key).catch(() => null); etag = m && m.etag; }
  if (!etag) { const { blobs } = await store.list({ prefix: key }); const b = blobs.find((x) => x.key === key); etag = b && b.etag; }
  return { data: r.data, etag };
}
export async function altera(store, key, fn, inicial) {
  for (let i = 0; i < 6; i++) {
    const cur = await lerComEtag(store, key);
    const base = cur ? cur.data : typeof inicial === "function" ? inicial() : inicial;
    const novo = await fn(structuredClone(base));
    if (novo === undefined) return base;
    const w = await store.setJSON(key, novo, cur && cur.etag ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (w.modified) return novo;
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 80));
  }
  throw new Error("muita gente salvando ao mesmo tempo, tenta de novo");
}
export async function listaJSON(store, prefix) {
  const { blobs } = await store.list({ prefix });
  const out = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
  return out.filter(Boolean);
}
// mensagens: guarda as últimas N num blob só
export async function postaMsg(key, msg, max = 300) {
  return altera(social(), key, (L) => { L.push(msg); return L.slice(-max); }, []);
}
export async function lerMsgs(key, desde) {
  const L = (await social().get(key, { type: "json" })) || [];
  return desde ? L.filter((m) => m.t > desde) : L.slice(-80);
}
