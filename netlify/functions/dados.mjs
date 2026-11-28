// Nuvem da mesa do KON//FUSÃO: fichas, crônica, mapa e arquivos no Netlify Blobs.
//
// GET  /api/dados?k=revs     -> {fichas, cronica, mapa, arquivos}   (só as versões: é a consulta barata)
// GET  /api/dados?k=tudo     -> {fichas, apagadas, cronica, mapa, arquivos, revs}
// GET  /api/dados?k=fichas   -> {v, apagadas, rev}
// GET  /api/dados?k=<outra>  -> {v, em, rev}
// POST /api/dados  {k:"fichas", fichas:[...], apagar:[ids], desapagar:[ids], mestre:chave}  (apagar só com chave de mestre)  -> mescla ficha por ficha (ninguém apaga a ficha do outro)
// GET  /api/dados?k=lixeira  -> {v:[{f, em}]}   (fichas que o mestre apagou, guardadas por 120 dias)
// POST /api/dados  {k:"fichas", restaurar:[ids], mestre:chave}  -> traz a ficha da lixeira de volta (só mestre)
// (quem não é mestre não consegue pôr, tirar nem mudar jutsu de ficha: o servidor devolve a lista que o mestre deu)
// POST /api/dados  {k:"fichas", v:[...]}                      -> formato antigo: também só mescla
// POST /api/dados  {k:<outra>, v}                             -> substitui
// k = "mesa" guarda a Mesa Tática livre (fica fora do "tudo")
import { getStore } from "@netlify/blobs";
import { aparelhoDoMestre } from "../lib/mestre.mjs";

const CHAVES = ["fichas", "cronica", "mapa", "arquivos", "doujutsus"];
const SO_MESTRE = new Set(["doujutsus"]); /* só aparelho do mestre grava */
const AVULSAS = new Set(["mesa"]);
const TESTE_ID = "ficha-teste"; /* a ficha de teste (Ryuu) não vai mais pra nuvem */
const ok = (k) => CHAVES.includes(k) || AVULSAS.has(k);
const json = (o, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });

const lerRev = async (store, k) => Number(await store.get("rev:" + k)) || 0;
const marcaRev = async (store, k) => { const r = Date.now(); await store.set("rev:" + k, String(r)); return r; };
const LIXO_DIAS = 120, LIXO_MAX = 60;
const lerLixo = async (store) => {
  const d = (await store.get("dados:lixeira", { type: "json" })) || {};
  const lim = Date.now() - LIXO_DIAS * 864e5;
  return (Array.isArray(d.v) ? d.v : []).filter((x) => x && x.f && x.f.id && (x.em || 0) > lim);
};
const lerFichas = async (store) => {
  const d = (await store.get("dados:fichas", { type: "json" })) || {};
  return { v: (Array.isArray(d.v) ? d.v : []).filter((f) => f && f.id && f.id !== TESTE_ID), apagadas: d.apagadas || {} };
};

export default async (req) => {
  const store = getStore({ name: "konfusao", consistency: "strong" });

  if (req.method === "GET") {
    const k = new URL(req.url).searchParams.get("k");
    if (k === "revs") {
      const r = await Promise.all(CHAVES.map((c) => lerRev(store, c)));
      return json(Object.fromEntries(CHAVES.map((c, i) => [c, r[i]])));
    }
    if (k === "tudo") { /* uma chamada só pra carregar a mesa inteira */
      const out = { revs: {} };
      await Promise.all(CHAVES.map(async (c) => {
        out.revs[c] = await lerRev(store, c);
        if (c === "fichas") { const f = await lerFichas(store); out.fichas = f.v; out.apagadas = f.apagadas; }
        else out[c] = ((await store.get("dados:" + c, { type: "json" })) || { v: null }).v;
      }));
      return json(out);
    }
    if (k === "lixeira") return json({ v: await lerLixo(store) });
    if (!ok(k)) return json({ erro: "chave inválida" }, 400);
    if (k === "fichas") { const f = await lerFichas(store); return json({ ...f, rev: await lerRev(store, k) }); }
    const d = (await store.get("dados:" + k, { type: "json" })) || { v: null, em: 0 };
    return json({ ...d, rev: await lerRev(store, k) });
  }

  if (req.method !== "POST") return new Response("Método não aceito", { status: 405 });
  let b;
  try { b = await req.json(); } catch { return json({ erro: "JSON inválido" }, 400); }
  if (!ok(b.k)) return json({ erro: "chave inválida" }, 400);
  const txt = JSON.stringify(b.fichas ?? b.v ?? null);
  if (txt.length > 4_500_000) return json({ erro: "grande demais (tire imagens pesadas)" }, 413);

  if (b.k === "fichas") {
    const vem = Array.isArray(b.fichas) ? b.fichas : Array.isArray(b.v) ? b.v : [];
    let apagar = Array.isArray(b.apagar) ? b.apagar : [];
    let desapagar = Array.isArray(b.desapagar) ? b.desapagar : [];
    let restaurar = Array.isArray(b.restaurar) ? b.restaurar : [];
    let negado = false;
    const eMestre = b.mestre ? !!(await aparelhoDoMestre(store, b.mestre)) : false;
    /* só aparelho do mestre apaga ou restaura ficha */
    if ((apagar.length || desapagar.length || restaurar.length) && !eMestre) { apagar = []; desapagar = []; restaurar = []; negado = true; }
    let jutsusBarrados = false, djBarrados = false;
    const { v, apagadas } = await lerFichas(store);
    const mapa = new Map(v.map((f) => [f.id, f]));
    const agora = Date.now();
    let lixo = null;
    for (const id of apagar) {
      if (typeof id !== "string" || !id) continue;
      const velha = mapa.get(id);
      if (velha) { lixo = lixo || (await lerLixo(store)); lixo = lixo.filter((x) => x.f.id !== id); lixo.unshift({ f: velha, em: agora }); }
      apagadas[id] = agora;
      mapa.delete(id);
    }
    for (const id of restaurar) { /* lixeira -> volta inteira, com carimbo novo pra vencer a marca de apagado */
      lixo = lixo || (await lerLixo(store));
      const x = lixo.find((q) => q.f.id === id); if (!x) continue;
      delete apagadas[id];
      mapa.set(id, { ...x.f, em: agora });
      lixo = lixo.filter((q) => q.f.id !== id);
    }
    for (const id of desapagar) delete apagadas[id]; /* Desfazer do mestre */
    for (let f of vem) {
      if (!f || typeof f.id !== "string" || !f.id || f.id === TESTE_ID) continue;
      if (apagadas[f.id] && (f.em || 0) <= apagadas[f.id]) continue; /* ficha apagada pelo mestre não volta */
      const l = mapa.get(f.id);
      if (!l || (f.em || 0) >= (l.em || 0)) {
        /* só o mestre ensina jutsu: quem não é mestre não acrescenta, não tira e não muda rank nem treino */
        if (!eMestre) {
          /* ficha nova: pode trazer os jutsus iniciais (clã e 1 extra), só no Iniciante e sem treino */
          const certo = l ? l.jutsus || [] : (Array.isArray(f.jutsus) ? f.jutsus : [])
            .filter((j) => j && typeof j.n === "string" && j.n.length <= 60 && (j.m || "Iniciante") === "Iniciante" && !j.a && !j.ma && !j.r && !j.e && !j.s)
            .slice(0, 8).map((j) => ({ n: j.n, m: "Iniciante", a: 0, ma: 0, ...(j.ini ? { ini: 1 } : {}), ...(j.ext ? { ext: 1 } : {}) }));
          if (JSON.stringify(f.jutsus || []) !== JSON.stringify(certo)) { jutsusBarrados = true; f = { ...f, jutsus: certo, em: agora + 1 }; }
          /* doujutsu, estágio e selo são do mestre; a casa (ramo) só se escolhe uma vez */
          const g = { ...f }; let mexeu = false;
          for (const c of ["dj", "djEst", "seloOff"]) {
            const ref = l ? l[c] : undefined;
            if (JSON.stringify(g[c]) !== JSON.stringify(ref)) { mexeu = true; if (ref === undefined) delete g[c]; else g[c] = ref; }
          }
          if (l && l.ramo && g.ramo !== l.ramo) { mexeu = true; g.ramo = l.ramo; }
          /* dono da ficha: quem já tem dono não perde o controle pra outro player (só o mestre troca) */
          let donoMexeu = false;
          if (l && l.dono && g.dono !== l.dono) { donoMexeu = true; g.dono = l.dono; if (l.donoNome) g.donoNome = l.donoNome; else delete g.donoNome; }
          if (mexeu || donoMexeu) { if (mexeu) djBarrados = true; f = { ...g, em: agora + 1 }; }
        }
        mapa.set(f.id, f);
      }
    }
    /* guarda só as marcas de apagado dos últimos 180 dias */
    for (const id in apagadas) if (agora - apagadas[id] > 180 * 864e5) delete apagadas[id];
    if (lixo) await store.setJSON("dados:lixeira", { v: lixo.slice(0, LIXO_MAX), em: agora });
    await store.setJSON("dados:fichas", { v: [...mapa.values()], apagadas, em: agora });
    return json({ ok: true, negado, jutsusBarrados, djBarrados, rev: await marcaRev(store, "fichas") });
  }

  if (SO_MESTRE.has(b.k) && !(b.mestre && (await aparelhoDoMestre(store, b.mestre)))) return json({ erro: "só o mestre grava isso", negado: true }, 403);
  await store.setJSON("dados:" + b.k, { v: b.v, em: Date.now() });
  return json({ ok: true, rev: CHAVES.includes(b.k) ? await marcaRev(store, b.k) : 0 });
};

export const config = { path: "/api/dados" };
