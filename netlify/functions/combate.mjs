// Arena de combate ao vivo.
// GET  /api/combate                 → o combate atual (player vê a vida do inimigo só como "estado")
// POST /api/combate/acao {tipo, ...} → dano | cura (qualquer conta, no próprio personagem) · ataque | hp (mestre)
// PUT  /api/combate {combate}       (mestre: começa ou edita o combate)
// POST /api/combate/fim {gravar}    (mestre: encerra; gravar=true põe a vida que sobrou nas fichas)
import { getStore } from "@netlify/blobs";
import { social, json, quem, ehMestre, limpa, novoId, altera } from "../lib/auth.mjs";

const K = "combate/atual";
const imgOk = (u) => (typeof u === "string" && /^(\/api\/caderno\/img\/[a-z0-9]{8,24}|img\/[a-z0-9-]+\.webp)$/.test(u) ? u : "");
const num = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0)));
const ESTADOS = ["Caído", "Quase caindo", "Muito ferido", "Ferido", "Arranhado", "Inteiro"];
function estado(c) { if (c.hp <= 0) return 0; const r = c.hp / Math.max(1, c.hpMax); return r >= 1 ? 5 : r > 0.66 ? 4 : r > 0.4 ? 3 : r > 0.15 ? 2 : 1; }
function limpaComb(c, lado) {
  const o = { id: limpa(c.id, 40) || lado[0] + "_" + novoId(5), nome: limpa(c.nome, 60) || (lado === "inimigos" ? "Inimigo" : "Aliado"), img: imgOk(c.img), hpMax: num(c.hpMax, 1, 999999) };
  o.hp = num(c.hp ?? o.hpMax, -99999, 999999);
  if (lado === "inimigos") { o.def = num(c.def, 0, 99999); o.rank = limpa(c.rank, 4); o.esc = !!c.esc; }
  else { o.ficha = limpa(c.ficha, 24); o.conta = limpa(c.conta, 40); o.cor = limpa(c.cor, 9); o.besta = c.besta == null ? null : num(c.besta, 0, 20); }
  return o;
}
const pub = (C, mestre) => {
  if (!C) return null;
  if (mestre) return C;
  return Object.assign({}, C, {
    inimigos: C.inimigos.filter((e) => !e.esc).map((e) => ({ id: e.id, nome: e.nome, img: e.img, rank: e.rank, estado: estado(e), estadoNome: ESTADOS[estado(e)] })),
    log: C.log.map((l) => (l.oculto ? Object.assign({}, l, { v: null }) : l))
  });
};

export default async (req) => {
  const st = social();
  const url = new URL(req.url);
  const acao = url.pathname.replace(/^\/api\/combate\/?/, "").split("/").filter(Boolean)[0];
  let body = {};
  if (req.method === "POST" || req.method === "PUT") { try { body = await req.json(); } catch { body = {}; } }
  try {
    const eu = await quem(req), M = ehMestre(eu);
    if (!acao && req.method === "GET") return json({ combate: pub(await st.get(K, { type: "json" }), M), mestre: M, agora: Date.now() });
    if (!eu) return json({ erro: "Entre na sua conta." }, 401);
    if (acao === "acao" && req.method === "POST") {
      const tipo = body.tipo, v = num(body.v, 0, 99999);
      if (!["dano", "cura", "curainim", "ataque", "hp"].includes(tipo)) return json({ erro: "Ação inválida." }, 400);
      if ((tipo === "ataque" || tipo === "hp" || tipo === "curainim") && !M) return json({ erro: "Só o mestre." }, 403);
      if (tipo !== "hp" && !v) return json({ erro: "Escreva um valor." }, 400);
      let erro = null;
      const C = await altera(st, K, (C) => {
        if (!C || !C.ativo) { erro = "Nenhum combate rolando."; return undefined; }
        const de = [...C.players, ...C.inimigos].find((x) => x.id === body.de);
        if (tipo === "dano" || tipo === "cura") {
          if (!de || !C.players.includes(de)) { erro = "Escolha seu personagem."; return undefined; }
          if (!M && de.conta !== eu.id) { erro = "Esse personagem não é seu."; return undefined; }
        }
        const ent = { id: novoId(6), t: Date.now(), tipo, de: de ? de.id : "", deNome: de ? de.nome : eu.nome, v, alvos: [] };
        if (tipo === "dano") {
          const a = C.inimigos.find((x) => x.id === body.alvo);
          if (!a) { erro = "Escolha o inimigo."; return undefined; }
          a.hp -= v; ent.alvos = [a.id]; ent.alvoNome = a.nome; ent.caiu = a.hp <= 0;
        } else if (tipo === "cura") {
          const a = C.players.find((x) => x.id === body.alvo) || de;
          a.hp = Math.min(a.hpMax, a.hp + v); ent.alvos = [a.id]; ent.alvoNome = a.nome;
        } else if (tipo === "curainim") {
          const a = C.inimigos.find((x) => x.id === (body.alvo || body.de));
          if (!a) { erro = "Escolha o inimigo."; return undefined; }
          const antes = a.hp; a.hp = Math.min(a.hpMax, Math.max(0, a.hp) + v);
          ent.v = a.hp - antes; ent.alvos = [a.id]; ent.alvoNome = a.nome; ent.oculto = true; ent.deNome = a.nome;
        } else if (tipo === "ataque") {
          const A = C.players.filter((x) => (body.alvos || []).includes(x.id));
          if (!A.length) { erro = "Escolha quem leva o golpe."; return undefined; }
          A.forEach((a) => { a.hp = Math.max(0, a.hp - v); }); ent.alvos = A.map((a) => a.id); ent.alvoNome = A.map((a) => a.nome).join(", ");
          ent.caiu = A.some((a) => a.hp <= 0); ent.golpe = limpa(body.golpe, 60);
        } else {
          const a = [...C.players, ...C.inimigos].find((x) => x.id === body.alvo);
          if (!a) { erro = "Alvo não achado."; return undefined; }
          const antes = a.hp; a.hp = num(body.v, -99999, 999999); if (body.hpMax) a.hpMax = num(body.hpMax, 1, 999999);
          ent.alvos = [a.id]; ent.alvoNome = a.nome; ent.v = a.hp - antes; ent.oculto = C.inimigos.includes(a);
        }
        C.log.push(ent); C.log = C.log.slice(-80); C.rev = (C.rev || 0) + 1;
        return C;
      }, null);
      if (erro) return json({ erro }, 400);
      return json({ combate: pub(C, M) });
    }
    if (!M) return json({ erro: "Só o mestre." }, 403);
    if (!acao && req.method === "PUT") {
      const b = body.combate || {}, velho = (await st.get(K, { type: "json" })) || null;
      const C = {
        id: (velho && velho.ativo && velho.id) || novoId(8), ativo: true, titulo: limpa(b.titulo, 120) || "Combate", missao: limpa(b.missao, 24), local: limpa(b.local, 40),
        inimigos: (Array.isArray(b.inimigos) ? b.inimigos : []).slice(0, 16).map((c) => limpaComb(c, "inimigos")),
        players: (Array.isArray(b.players) ? b.players : []).slice(0, 16).map((c) => limpaComb(c, "players")),
        log: (velho && velho.ativo && velho.log) || [], criado: (velho && velho.ativo && velho.criado) || Date.now(), rev: ((velho && velho.rev) || 0) + 1
      };
      // o dono de cada personagem vem da ficha guardada (é ele quem pode mandar dano com ela)
      const fs = getStore({ name: "fichas-mounteria", consistency: "strong" }), donos = {};
      for (const p of C.players) { if (!p.ficha) continue; if (!(p.ficha in donos)) { const f = await fs.get("f/" + p.ficha, { type: "json" }).catch(() => null); donos[p.ficha] = (f && f.dono) || ""; } if (donos[p.ficha]) p.conta = donos[p.ficha]; }
      if (!velho || !velho.ativo) C.log.push({ id: novoId(6), t: Date.now(), tipo: "sis", txt: `⚔ ${C.titulo} começou.` });
      await st.setJSON(K, C);
      return json({ combate: C });
    }
    if (acao === "fim" && req.method === "POST") {
      const C = await st.get(K, { type: "json" });
      if (!C) return json({ ok: true });
      const gravados = [];
      if (body.gravar) {
        const fs = getStore({ name: "fichas-mounteria", consistency: "strong" });
        const porFicha = {};
        C.players.filter((p) => p.ficha).forEach((p) => { (porFicha[p.ficha] = porFicha[p.ficha] || []).push(p); });
        for (const [fid, L] of Object.entries(porFicha)) {
          try {
            await altera(fs, "f/" + fid, (f) => {
              if (!f) return undefined;
              L.forEach((p) => {
                if (p.besta == null) { f.mesa = f.mesa || {}; f.mesa.hp = Math.max(0, p.hp); }
                else if (Array.isArray(f.bestas) && f.bestas[p.besta]) f.bestas[p.besta].hp = Math.max(0, p.hp);
              });
              f.hist = Array.isArray(f.hist) ? f.hist : [];
              f.hist.push({ t: Date.now(), txt: `⚔ ${C.titulo}: terminou com ${L.map((p) => `${p.nome} ${Math.max(0, p.hp)}/${p.hpMax}`).join(", ")}` });
              f.hist = f.hist.slice(-200); f.upd = Date.now();
              return f;
            }, null);
            gravados.push(fid);
          } catch { /* segue */ }
        }
      }
      C.ativo = false; C.fim = Date.now();
      await st.setJSON("combate/ultimo", C);
      await st.delete(K);
      return json({ ok: true, gravados });
    }
    return json({ erro: "rota" }, 404);
  } catch (e) {
    return json({ erro: "falha no servidor", detalhe: String((e && e.message) || e) }, 500);
  }
};
export const config = { path: ["/api/combate", "/api/combate/*"] };
