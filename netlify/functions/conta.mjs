// POST /api/conta/cadastro {nome, senha, mestre, codigo}
// POST /api/conta/entrar   {nome, senha}
// GET  /api/conta/mesa              → {temMestre} (sem login)
// GET  /api/conta/eu
// GET  /api/conta/lista               (logado)
// POST /api/conta/papel {id, papel}   (mestre)
// POST /api/conta/senha {atual, nova}
// POST /api/conta/resetsenha {id, nova} (mestre)
import crypto from "node:crypto";
import { contas, json, quem, pub, token, hashSenha, slugNome, ehMestre, limpa, listaJSON, altera } from "../lib/auth.mjs";

const CORES = ["#c58bff", "#7ad7ff", "#ffd84a", "#ff6b8b", "#7af0a9", "#ff8a3d", "#ff6fd8", "#e8ecf5"];

export default async (req) => {
  const acao = new URL(req.url).pathname.replace(/^\/api\/conta\/?/, "").split("/")[0];
  const st = contas();
  let body = {};
  if (req.method === "POST") { try { body = await req.json(); } catch { return json({ erro: "json inválido" }, 400); } }
  try {
    if (req.method === "POST" && acao === "cadastro") {
      const nome = limpa(body.nome, 24).trim(), id = slugNome(nome), senha = String(body.senha || "");
      if (id.length < 3) return json({ erro: "O nome precisa de pelo menos 3 letras ou números." }, 400);
      if (senha.length < 6) return json({ erro: "A senha precisa de pelo menos 6 caracteres." }, 400);
      let papel = "player", aviso = "";
      if (body.mestre) {
        const cfg = (await st.get("config/mesa", { type: "json" })) || {};
        const codigoOk = process.env.MESTRE_CODIGO && body.codigo && body.codigo === process.env.MESTRE_CODIGO;
        if (!cfg.temMestre || codigoOk) papel = "mestre";
        else aviso = "Essa mesa já tem mestre. Sua conta foi criada como player; o mestre pode te promover.";
      }
      const sal = crypto.randomBytes(16).toString("hex");
      const c = { id, nome, papel, sal, senha: hashSenha(senha, sal), cor: CORES[crypto.randomInt(CORES.length)], criada: Date.now() };
      const w = await st.setJSON("c/" + id, c, { onlyIfNew: true });
      if (!w.modified) return json({ erro: "Esse nome já tem conta. Escolhe outro ou entra com ele." }, 409);
      if (papel === "mestre") await altera(st, "config/mesa", (cfg) => Object.assign(cfg || {}, { temMestre: true }), {});
      return json({ token: await token(id), conta: pub(c), aviso });
    }
    if (req.method === "POST" && acao === "entrar") {
      const id = slugNome(body.nome);
      const c = id && (await st.get("c/" + id, { type: "json" }));
      if (!c || c.senha !== hashSenha(body.senha || "", c.sal)) return json({ erro: "Nome ou senha errados." }, 401);
      if (c.banido) return json({ erro: "Conta bloqueada pelo mestre." }, 403);
      return json({ token: await token(id), conta: pub(c) });
    }
    if (req.method === "GET" && acao === "mesa") {
      const cfg = (await st.get("config/mesa", { type: "json" })) || {};
      return json({ temMestre: !!cfg.temMestre });
    }
    const eu = await quem(req);
    if (!eu) return json({ erro: "Entre na sua conta." }, 401);
    if (req.method === "GET" && acao === "eu") return json({ conta: pub(eu) });
    if (req.method === "GET" && acao === "lista") {
      const L = (await listaJSON(st, "c/")).map(pub).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
      return json({ contas: L });
    }
    if (req.method === "POST" && acao === "senha") {
      if (eu.senha !== hashSenha(body.atual || "", eu.sal)) return json({ erro: "Senha atual errada." }, 403);
      if (String(body.nova || "").length < 6) return json({ erro: "A senha nova precisa de 6 caracteres." }, 400);
      await altera(st, "c/" + eu.id, (c) => { c.sal = crypto.randomBytes(16).toString("hex"); c.senha = hashSenha(body.nova, c.sal); return c; });
      return json({ ok: true });
    }
    if (!ehMestre(eu)) return json({ erro: "Só o mestre pode fazer isso." }, 403);
    if (req.method === "POST" && acao === "papel") {
      if (!["mestre", "player"].includes(body.papel)) return json({ erro: "papel inválido" }, 400);
      if (body.id === eu.id && body.papel !== "mestre") return json({ erro: "Você não pode se rebaixar sozinho." }, 400);
      const c = await altera(st, "c/" + slugNome(body.id), (c) => { if (!c) return undefined; c.papel = body.papel; return c; });
      return c ? json({ conta: pub(c) }) : json({ erro: "conta não existe" }, 404);
    }
    if (req.method === "POST" && acao === "resetsenha") {
      if (String(body.nova || "").length < 6) return json({ erro: "A senha nova precisa de 6 caracteres." }, 400);
      const c = await altera(st, "c/" + slugNome(body.id), (c) => { if (!c) return undefined; c.sal = crypto.randomBytes(16).toString("hex"); c.senha = hashSenha(body.nova, c.sal); return c; });
      return c ? json({ ok: true }) : json({ erro: "conta não existe" }, 404);
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/conta", "/api/conta/*"] };
