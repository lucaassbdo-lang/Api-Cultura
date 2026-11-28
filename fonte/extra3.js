
/* =====================================================================
   EXTRA 3: mapa, arquivos da mesa, pedidos e ganhos, narrador da
   criação, compêndio em cartas e nuvem do Netlify
   ===================================================================== */

/* ---------- armazenamento local simples ---------- */
const guarda=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));nuvemSobe(k,v)}catch(e){toast('Sem espaço neste navegador: use imagens menores.')}};
const pega=(k,pad)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??pad}catch(e){return pad}};

/* ---------- MAPA ---------- */
const MAPAS=[['mundo','Mundo ninja','assets/mapa-mundo.webp'],['konoha','Konoha','assets/mapa-konoha.webp'],['suna','Sunagakure','assets/mapa-suna.webp']];
const PIN_T={mesa:['A mesa está aqui','#ff6a13','忍'],missao:['Missão','#4cc3ff','任'],perigo:['Perigo','#d7263d','危'],nota:['Nota','#efe5cf','記'],npc:['Pessoa','#6fe0a0','人']};
const MAPA_KEY='konfusao.mapa';
let MAPA=pega(MAPA_KEY,null);
if(!MAPA)MAPA={pins:{mundo:[{id:'p1',x:41.3,y:30.6,t:'mesa',n:'Konoha',d:'A história começa aqui.'}],konoha:[{id:'p2',x:17.6,y:51.7,t:'missao',n:'Academia Ninja',d:'Onde os genin recebem as missões.'}],suna:[]}};
let mapaAt='mundo',mapaZ={s:1,x:0,y:0},pinModo=false;
function rMapa(){
  const B=$('#mpCorpo'),M=ehMestre(),m=MAPAS.find(x=>x[0]===mapaAt),pins=MAPA.pins[mapaAt]||[];
  $('#mpAbas').innerHTML=MAPAS.map(x=>`<button class="aba${x[0]===mapaAt?' on':''}" data-mp="${x[0]}">${x[1]}</button>`).join('');
  B.innerHTML=`<div class="mpBarra">${M?`<button class="bt${pinModo?' pri':''}" id="mpPin">${pinModo?'Toque no mapa pra marcar':'+ Marcar ponto'}</button>`:''}<button class="bt" id="mpMais" aria-label="Aproximar">＋</button><button class="bt" id="mpMenos" aria-label="Afastar">－</button><button class="bt" id="mpCentro">Centralizar</button>
  <span class="mpLeg">${Object.entries(PIN_T).map(([k,v])=>`<span><i style="--c:${v[1]}">${v[2]}</i>${v[0]}</span>`).join('')}</span></div>
  <div class="mpVista${pinModo?' marcando':''}" id="mpVista"><div class="mpPlano" id="mpPlano"><img src="${m[2]}" alt="Mapa: ${esc(m[1])}" draggable="false" id="mpImg">
  ${pins.map(p=>`<button class="pin p-${p.t}" data-pin="${esc(p.id)}" style="left:${p.x}%;top:${p.y}%;--c:${PIN_T[p.t]?.[1]||'#fff'}" aria-label="${esc(p.n)}"><i>${PIN_T[p.t]?.[2]||'•'}</i><span>${esc(p.n)}</span></button>`).join('')}</div></div>`;
  $$('[data-mp]').forEach(b=>b.onclick=()=>{mapaAt=b.dataset.mp;mapaZ={s:1,x:0,y:0};pinModo=false;toca('aba');rMapa()});
  const V=$('#mpVista'),P=$('#mpPlano');
  const aplica=()=>{P.style.transform=`translate(${mapaZ.x}px,${mapaZ.y}px) scale(${mapaZ.s})`;P.style.setProperty('--z',mapaZ.s)};aplica();
  const zoom=(f,cx,cy)=>{const r=V.getBoundingClientRect();cx??=r.width/2;cy??=r.height/2;const s=Math.max(1,Math.min(5,mapaZ.s*f)),k=s/mapaZ.s;mapaZ.x=cx-(cx-mapaZ.x)*k;mapaZ.y=cy-(cy-mapaZ.y)*k;mapaZ.s=s;limita();aplica()};
  const limita=()=>{const r=V.getBoundingClientRect(),w=r.width*mapaZ.s,h=P.offsetHeight*mapaZ.s;mapaZ.x=Math.min(0,Math.max(r.width-w,mapaZ.x));mapaZ.y=Math.min(0,Math.max(Math.min(0,r.height-h),mapaZ.y))};
  V.onwheel=e=>{e.preventDefault();const r=V.getBoundingClientRect();zoom(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top)};
  $('#mpMais').onclick=()=>zoom(1.3);$('#mpMenos').onclick=()=>zoom(1/1.3);$('#mpCentro').onclick=()=>{mapaZ={s:1,x:0,y:0};aplica()};
  const pts=new Map();let arr=null,pinch=null,moveu=false;
  V.onpointerdown=e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});V.setPointerCapture(e.pointerId);moveu=false;if(pts.size===1)arr={x:e.clientX-mapaZ.x,y:e.clientY-mapaZ.y,sx:e.clientX,sy:e.clientY};if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)}}};
  V.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===2&&pinch){const [a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),r=V.getBoundingClientRect();zoom(d/pinch.d,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);pinch.d=d;moveu=true;return}
    if(arr){if(Math.hypot(e.clientX-arr.sx,e.clientY-arr.sy)>5)moveu=true;mapaZ.x=e.clientX-arr.x;mapaZ.y=e.clientY-arr.y;limita();aplica()}};
  V.onpointerup=V.onpointercancel=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(!pts.size){arr=null;
    if(!moveu&&pinModo&&!e.target.closest('.pin')){const r=$('#mpImg').getBoundingClientRect();const x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;if(x>=0&&x<=100&&y>=0&&y<=100)editaPin(null,x,y)}}};
  $$('[data-pin]').forEach(b=>b.onclick=e=>{e.stopPropagation();if(moveu)return;const p=pins.find(x=>x.id===b.dataset.pin);verPin(p)});
  const bp=$('#mpPin');if(bp)bp.onclick=()=>{pinModo=!pinModo;rMapa()};
}
function verPin(p){const t=PIN_T[p.t]||['Ponto','#fff','•'];const m=modal(`<h2 style="font:400 28px var(--disp);margin:0 0 4px">${esc(p.n)}</h2><p class="tag" style="--c:${t[1]}">${t[0]}</p><p style="white-space:pre-wrap">${esc(p.d||'')}</p><div style="display:flex;gap:8px;margin-top:10px">${ehMestre()?'<button class="bt" id="pEd">Editar</button>':''}<button class="bt" data-fecha>Fechar</button></div>`);const e=$('#pEd',m);if(e)e.onclick=()=>{m.remove();editaPin(p)}}
function editaPin(p,x,y){
  const n=p||{id:'p'+Date.now().toString(36),x,y,t:'nota',n:'',d:''};
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">${p?'EDITAR':'NOVO'} PONTO</h2><div class="campos"><div class="campo"><label for="pN">Nome</label><input id="pN" value="${esc(n.n)}"></div><div class="campo"><label for="pT">Tipo</label><select id="pT">${Object.entries(PIN_T).map(([k,v])=>`<option value="${k}"${k===n.t?' selected':''}>${v[0]}</option>`).join('')}</select></div></div><div class="campo"><label for="pD">Descrição</label><textarea id="pD">${esc(n.d)}</textarea></div>
  <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="bt pri" data-ok>Salvar</button>${p?'<button class="bt red" id="pDel">Apagar</button>':''}<button class="bt" data-fecha>Cancelar</button></div>`);
  $('#pN',m).focus();
  $('[data-ok]',m).onclick=()=>{n.n=$('#pN',m).value.trim()||'Ponto';n.t=$('#pT',m).value;n.d=$('#pD',m).value;const L=MAPA.pins[mapaAt]=MAPA.pins[mapaAt]||[];
    if(n.t==='mesa')for(const k in MAPA.pins)MAPA.pins[k]=MAPA.pins[k].filter(q=>q.t!=='mesa'||q===n);if(!p)L.push(n);guarda(MAPA_KEY,MAPA);m.remove();pinModo=false;sfx('ok');rMapa()};
  const d=$('#pDel',m);if(d)d.onclick=()=>{MAPA.pins[mapaAt]=MAPA.pins[mapaAt].filter(q=>q!==p);guarda(MAPA_KEY,MAPA);m.remove();rMapa()};
}

/* ---------- ARQUIVOS DA MESA (dentro da Crônica) ---------- */
const ARQ_KEY='konfusao.arquivos';
const PASTAS=[['ind','Indivíduos','quem a jornada conheceu','#4cc3ff','人'],['ini','Inimigos','quem é perigoso, e o quanto','#d7263d','敵'],['tec','Técnicas vistas','jutsus que a mesa já viu','#ffcf3a','術']];
let ARQ=pega(ARQ_KEY,null);
if(!ARQ)ARQ={itens:[{id:'i1',pasta:'ind',nome:'Examinador da Academia',img:'',tags:'Konoha · chunin',texto:'Aplica o exame de formatura. Fala pouco, anota tudo.',segredo:''},{id:'i2',pasta:'ini',nome:'O Mascarado',img:'assets/silhueta.webp',tags:'??? · rank S',texto:'Visto na noite da Kyuubi. Ninguém sabe o rosto.',segredo:'Ligado aos olhos azuis. Não revelar antes do arco 3.',rank:'S',nv:90,estilo:'nin',rec:0}]};
let crAba='linha',arqPasta='ind',arqBusca='';
function rArquivos(B){
  const M=ehMestre(),P=PASTAS.find(p=>p[0]===arqPasta);
  const L=ARQ.itens.filter(x=>x.pasta===arqPasta&&(!arqBusca||(x.nome+' '+x.tags+' '+x.texto).toLowerCase().includes(arqBusca)));
  B.innerHTML=`<div class="axPastas">${PASTAS.map(p=>`<button class="axPasta${p[0]===arqPasta?' on':''}" data-ap="${p[0]}" style="--c:${p[3]}"><i>${p[4]}</i><b>${p[1]}</b><small>${p[2]} · ${ARQ.itens.filter(x=>x.pasta===p[0]).length}</small></button>`).join('')}</div>
  <div class="axBarra"><input class="busca" id="axBusca" placeholder="Buscar em ${esc(P[1])}" value="${esc(arqBusca)}">${M?`<button class="bt pri" id="axNovo">+ ${P[0]==='tec'?'Técnica':P[0]==='ini'?'Inimigo':'Pessoa'}</button>`:''}</div>
  <div class="axGrade">${L.map(x=>`<button class="axFicha" data-ax="${esc(x.id)}" style="--c:${P[3]}">${x.img?`<img src="${esc(x.img)}" alt="">`:`<span class="kj">${P[4]}</span>`}${x.rank?`<span class="rk">${esc(x.rank)}</span>`:''}<b>${esc(x.nome)}</b><small>${esc(x.tags||'')}</small></button>`).join('')||'<p class="trv">Nada arquivado aqui ainda.</p>'}</div>`;
  $$('[data-ap]').forEach(b=>b.onclick=()=>{arqPasta=b.dataset.ap;arqBusca='';toca('aba');rCronica()});
  const bu=$('#axBusca');bu.oninput=()=>{arqBusca=bu.value.toLowerCase();clearTimeout(bu._t);bu._t=setTimeout(()=>{rCronica();const n=$('#axBusca');n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)};
  const nv=$('#axNovo');if(nv)nv.onclick=()=>editaArq(null);
  $$('[data-ax]').forEach(b=>b.onclick=()=>verArq(ARQ.itens.find(x=>x.id===b.dataset.ax)));
}
function verArq(x){
  const P=PASTAS.find(p=>p[0]===x.pasta),M=ehMestre();
  const m=modal(`<div class="axVer" style="--c:${P[3]}">${x.img?`<img src="${esc(x.img)}" alt="">`:''}<div><small>${esc(P[1])}${x.rank?' · rank '+esc(x.rank):''}</small><h2>${esc(x.nome)}</h2><p class="tags">${esc(x.tags||'')}</p><p style="white-space:pre-wrap">${esc(x.texto||'')}</p>${M&&x.segredo?`<p class="axSeg"><b>Só o mestre vê:</b> ${esc(x.segredo)}</p>`:''}</div></div>
  <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${x.pasta==='ini'?'<button class="bt" id="axBB">Bingo Book</button>':''}${x.pasta==='ini'&&M?'<button class="bt" id="axAr">Mandar pra arena</button>':''}${M?'<button class="bt" id="axEd">Editar</button>':''}<button class="bt" data-fecha>Fechar</button></div>`);
  m.classList.add('folha');
  const bb=$('#axBB',m);if(bb)bb.onclick=async()=>{const cv=document.createElement('canvas');cv.width=1080;cv.height=1440;const f={nome:x.nome,ret:x.img,vila:(x.tags||'?').split('·')[0].trim(),nivel:x.nv||40,bbRec:x.rec,bbCond:'Vivo ou morto',bbTx:x.texto,est:{kanji:'敵'}};await Promise.all(['400 92px Anton','400 60px "Yuji Syuku"','700 40px Rajdhani'].map(q=>document.fonts.load(q).catch(()=>0)));await bingoBook(f,cv);const v=modal(`<canvas class="cdPrev"></canvas><div style="display:flex;gap:8px"><button class="bt pri" data-b>Baixar</button><button class="bt" data-fecha>Fechar</button></div>`);const c2=$('canvas',v);c2.width=cv.width;c2.height=cv.height;c2.getContext('2d').drawImage(cv,0,0);$('[data-b]',v).onclick=()=>baixaCanvas(cv,`bingo-book-${slug(x.nome)}.png`)};
  const ar=$('#axAr',m);if(ar)ar.onclick=()=>{if(!AR){toast('Abra uma luta na Arena primeiro.');return}const L=npc(x.nome,x.nv||30,x.estilo||'tai','i',x.rank==='S'||x.rank==='S+');AR.comb.push(L);MOTOR.log(AR,`＋ ${x.nome} (dos arquivos) entrou na luta.`);salvaAR();toast(x.nome+' foi pra arena')};
  const ed=$('#axEd',m);if(ed)ed.onclick=()=>{m.remove();editaArq(x)};
}
function editaArq(x){
  const n=x||{id:'a'+Date.now().toString(36),pasta:arqPasta,nome:'',img:'',tags:'',texto:'',segredo:''};let img=n.img;
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">${x?'EDITAR':'NOVO'} ARQUIVO</h2><div class="campos"><div class="campo"><label for="xN">Nome</label><input id="xN" value="${esc(n.nome)}"></div><div class="campo"><label for="xT">Tags</label><input id="xT" value="${esc(n.tags)}" placeholder="Vila · patente · clã"></div>
  ${n.pasta==='ini'?`<div class="campo"><label for="xR">Rank</label><select id="xR">${['D','C','B','A','S','S+'].map(r=>`<option${r===(n.rank||'C')?' selected':''}>${r}</option>`).join('')}</select></div><div class="campo"><label for="xV">Nível (pra arena)</label><input id="xV" type="number" min="1" max="100" value="${n.nv||30}"></div><div class="campo"><label for="xE">Estilo</label><select id="xE">${Object.entries(NPC_TIPO).map(([k,v])=>`<option value="${k}"${k===n.estilo?' selected':''}>${v[0]}</option>`).join('')}</select></div><div class="campo"><label for="xRc">Recompensa (ryō)</label><input id="xRc" type="number" min="0" value="${n.rec||0}"></div>`:''}</div>
  ${campoImg('xI',img)}<div class="campo"><label for="xTx">O que a mesa sabe</label><textarea id="xTx">${esc(n.texto)}</textarea></div><div class="campo"><label for="xS">Segredo (só o mestre vê)</label><textarea id="xS" style="min-height:70px">${esc(n.segredo)}</textarea></div>
  <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="bt pri" data-ok>Salvar</button>${x?'<button class="bt red" id="xDel">Apagar</button>':''}<button class="bt" data-fecha>Cancelar</button></div>`);
  ligaImg(m,'xI',u=>img=u);
  $('[data-ok]',m).onclick=()=>{n.nome=$('#xN',m).value.trim()||'Sem nome';n.tags=$('#xT',m).value.trim();n.texto=$('#xTx',m).value;n.segredo=$('#xS',m).value;n.img=img;
    if(n.pasta==='ini'){n.rank=$('#xR',m).value;n.nv=Math.max(1,Math.min(100,+$('#xV',m).value||30));n.estilo=$('#xE',m).value;n.rec=Math.max(0,+$('#xRc',m).value||0)}
    if(!x)ARQ.itens.push(n);guarda(ARQ_KEY,ARQ);m.remove();rCronica()};
  const d=$('#xDel',m);if(d)d.onclick=()=>{ARQ.itens=ARQ.itens.filter(q=>q!==x);guarda(ARQ_KEY,ARQ);m.remove();rCronica()};
}

/* ---------- PEDIDOS E GANHOS ---------- */
function ganho(f,tipo,valor,motivo,u){(f.ganhos=f.ganhos||[]).push({em:Date.now(),tipo,valor:String(valor),motivo:motivo||'',...(u?{u}:{})});if(f.ganhos.length>300)f.ganhos.splice(0,f.ganhos.length-300)}
function rPedidosTodos(B){
  const M=ehMestre(),L=fichas.flatMap(f=>(f.pedidos||[]).map(p=>({f,p}))).sort((a,b)=>(a.p.st==='pendente'?0:1)-(b.p.st==='pendente'?0:1)||b.p.em-a.p.em);
  B.innerHTML=`<p class="trv">${M?'Pedidos dos jogadores. Aprovar ou negar fica registrado na ficha.':'Os pedidos que você fez ao mestre, de todas as suas fichas.'} Por enquanto eles ficam neste aparelho; com a nuvem, chegam no aparelho do mestre.</p>
  <div class="pdLista">${L.map(({f,p})=>pedidoHTML(f,p,M)).join('')||'<p class="trv">Nenhum pedido.</p>'}</div>`;
  bindPedidos(B,()=>rCronica());
}
const PD_T={perk:'Perk',jutsu:'Jutsu',item:'Item',nivel:'Nível',treino:'Treino',redis:'Redistribuir pontos',outro:'Outro'};
function pedidoHTML(f,p,M){return `<article class="pd st-${p.st}"><header><b>${esc(f.nome)}</b><span class="tag">${PD_T[p.tipo]||'Outro'}</span><span class="pdSt">${p.st}</span><time>${new Date(p.em).toLocaleDateString('pt-BR')}</time></header><p>${esc(p.txt)}</p>${p.resp?`<p class="pdResp"><b>Mestre:</b> ${esc(p.resp)}</p>`:''}
  ${M&&p.st==='pendente'?`<div class="pdBt"><input placeholder="Resposta (opcional)" data-pr="${esc(f.id)}|${esc(p.id)}"><button class="bt pri mini" data-pa="${esc(f.id)}|${esc(p.id)}">Aprovar</button><button class="bt red mini" data-pn="${esc(f.id)}|${esc(p.id)}">Negar</button></div>`:''}</article>`}
function bindPedidos(R,depois){
  const acha=k=>{const [fi,pi]=k.split('|'),f=fichas.find(x=>x.id===fi);return [f,f?.pedidos?.find(x=>x.id===pi)]};
  const decide=(k,st)=>{const [f,p]=acha(k);if(!p)return;p.st=st;p.resp=($(`[data-pr="${CSS.escape(k)}"]`,R)?.value||'').trim();if(st==='aprovado'&&p.tipo==='redis'){f.libera=true;toast('Redistribuição liberada pra '+f.nome)}ganho(f,'pedido',`${PD_T[p.tipo]} ${st}`,p.txt.slice(0,80));salvar();sfx(st==='aprovado'?'ok':'hover');depois()};
  $$('[data-pa]',R).forEach(b=>b.onclick=()=>decide(b.dataset.pa,'aprovado'));$$('[data-pn]',R).forEach(b=>b.onclick=()=>decide(b.dataset.pn,'negado'));
}
/* seção dentro do Diário */
const diarioOrig=EXTRA_ABA.diario.html,diarioBindOrig=EXTRA_ABA.diario.bind;
EXTRA_ABA.diario.html=(f,k)=>diarioOrig(f,k)+`<div class="bloco"><h2>Pedidos ao mestre</h2><div class="pdNovo"><select id="pdT">${Object.entries(PD_T).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><input id="pdX" placeholder="Ex.: quero aprender o Gōkakyū com o meu pai"><button class="bt pri" id="pdAdd">Pedir</button></div><div class="pdLista">${(f.pedidos||[]).slice().reverse().map(p=>pedidoHTML(f,p,ehMestre())).join('')||'<p class="trv">Nenhum pedido feito.</p>'}</div></div>
${ehMestre()?`<div class="bloco gnMestre"><h2>Dar ou tirar</h2><p class="trv">Só o mestre vê. Aplica na hora na ficha e fica no registro, com opção de desfazer.</p>
<div class="gnForm"><select id="gnT" aria-label="O que dar"><option value="nivel">Nível</option><option value="ryo">Ryō</option><option value="romp">Rompimento</option><option value="pkExtra">Ponto de perk do mestre</option><option value="item">Item</option></select><input id="gnV" type="number" step="1" placeholder="+1, −1, +500…" aria-label="Quantidade"><input id="gnN" placeholder="Nome do item" aria-label="Nome do item" hidden><input id="gnM" placeholder="Motivo (opcional)" aria-label="Motivo"><button class="bt pri" id="gnDar">Aplicar</button></div></div>
<div class="bloco"><h2>Anotações do mestre</h2><p class="trv">Escondidas na tela dos players. (Elas viajam com a ficha, então não é um cofre: não escreva aqui o que ninguém pode descobrir mexendo no navegador.)</p><textarea id="gnNota" rows="4" placeholder="Segredos, ganchos, o que o ninja não sabe…">${esc(f.notaM||'')}</textarea></div>`:''}
<div class="bloco"><h2>Registro de ganhos</h2>${(f.ganhos||[]).length?`<div class="gnLista">${f.ganhos.map((g,i)=>[g,i]).slice(-40).reverse().map(([g,i])=>`<div class="${g.desf?'desf':''}"><time>${new Date(g.em).toLocaleDateString('pt-BR')}</time><b>${esc(g.tipo)}</b><span>${esc(g.valor)}</span><small>${esc(g.motivo)}</small>${ehMestre()&&g.u&&!g.desf?`<button class="bt mini" data-gnu="${i}" title="Desfazer isso">↶ desfazer</button>`:g.desf?'<small>desfeito</small>':''}</div>`).join('')}</div>`:'<p class="trv">Cada nível, ryō, item e Rompimento que o mestre der aparece aqui.</p>'}</div>`;
EXTRA_ABA.diario.bind=(f,re)=>{diarioBindOrig(f,re);$('#pdAdd').onclick=()=>{const t=$('#pdX').value.trim();if(!t)return toast('Escreva o pedido');(f.pedidos=f.pedidos||[]).push({id:'pd'+Date.now().toString(36),em:Date.now(),tipo:$('#pdT').value,txt:t,st:'pendente'});sfx('ok');toast('Pedido enviado ao mestre');re()};bindPedidos($('#fichaCorpo'),re);
  if(!ehMestre())return;
  const gt=$('#gnT');if(gt)gt.onchange=()=>{$('#gnN').hidden=gt.value!=='item'};
  const dar=$('#gnDar');if(dar)dar.onclick=()=>{
    const t=$('#gnT').value,v=Math.trunc(+$('#gnV').value),mt=$('#gnM').value.trim(),nm=$('#gnN').value.trim();
    if(!v)return toast('Coloque uma quantidade (negativa pra tirar)');
    if(t==='nivel')f.nivel=Math.max(1,Math.min(100,f.nivel+v));
    else if(t==='ryo')f.ryo=Math.max(0,(f.ryo||0)+v);
    else if(t==='romp')f.romp=Math.max(0,(f.romp||0)+v);
    else if(t==='pkExtra')f.pkExtra=Math.max(0,Math.min(99,(+f.pkExtra||0)+v));
    else{
      if(!nm)return toast('Escreva o nome do item');
      f.itens=f.itens||[];const ja=f.itens.find(x=>x.n===nm);
      if(v>0){if(ja)ja.q+=v;else f.itens.push({n:nm,q:v,t:(FERRAMENTAS.find(x=>x[0]===nm)||[0,'item'])[1]})}
      else{if(!ja)return toast('A ficha não tem esse item');ja.q+=v;if(ja.q<=0)f.itens=f.itens.filter(x=>x!==ja)}
    }
    window.__motivoGn=mt;salvar();sfx('ok');toast('Aplicado');re()};
  $$('[data-gnu]',$('#fichaCorpo')).forEach(b=>b.onclick=()=>{window.__gnPula=true;const ok=desfazGanho(f,+b.dataset.gnu);if(ok){salvar();sfx('ok');toast('Desfeito')}re();window.__gnPula=false});
  const nt=$('#gnNota');if(nt)nt.onchange=()=>{f.notaM=nt.value;salvar();toast('Anotação salva')};
};
function desfazGanho(f,i){
  const g=(f.ganhos||[])[i];if(!g||!g.u||g.desf)return false;const u=g.u;
  if(u.c==='nivel')f.nivel=Math.max(1,Math.min(100,f.nivel-u.d));
  else if(u.c==='ryo')f.ryo=Math.max(0,(f.ryo||0)-u.d);
  else if(u.c==='romp')f.romp=Math.max(0,(f.romp||0)-u.d);
  else if(u.c==='pkExtra')f.pkExtra=Math.max(0,(+f.pkExtra||0)-u.d);
  else if(u.c==='item'){const x=(f.itens||[]).find(q=>q.n===u.n);if(x){x.q-=u.d;if(x.q<=0)f.itens=f.itens.filter(q=>q!==x)}}
  else if(u.c==='patente')f.patente=u.de;
  else if(u.c==='cla')f.cla=u.de;
  else if(u.c==='afin')f.afin=u.de;
  else return false;
  g.desf=true;ganho(f,'desfeito',`${g.tipo} ${g.valor}`,'');return true}

/* o mestre mexeu: vira ganho */
{const antes=new WeakMap(),nome=(L,id)=>(L.find(x=>x.id===id)||{n:id}).n;
 window.marcaGanhos=f=>{const a=antes.get(f),n0=(f.ganhos||[]).length;if(a&&ehMestre()&&!window.__gnPula){
   const mt=window.__motivoGn||'';window.__motivoGn='';const sg=n=>(n>0?'+':'−')+fmt(Math.abs(n));
   if(f.nivel!==a.nivel)ganho(f,'nível',`${a.nivel} → ${f.nivel}`,mt||'recompensa do mestre',{c:'nivel',d:f.nivel-a.nivel});
   if((f.ryo||0)!==(a.ryo||0))ganho(f,'ryō',sg((f.ryo||0)-(a.ryo||0)),mt,{c:'ryo',d:(f.ryo||0)-(a.ryo||0)});
   if((f.romp||0)!==(a.romp||0))ganho(f,'Rompimento',`${a.romp||0} → ${f.romp||0}`,mt,{c:'romp',d:(f.romp||0)-(a.romp||0)});
   if((+f.pkExtra||0)!==(+a.pkExtra||0))ganho(f,'ponto de perk',sg((+f.pkExtra||0)-(+a.pkExtra||0)),mt||'ponto do mestre',{c:'pkExtra',d:(+f.pkExtra||0)-(+a.pkExtra||0)});
   const ai=Object.fromEntries((a.itens||[]).map(x=>[x.n,x.q]));for(const x of f.itens||[]){const d=x.q-(ai[x.n]||0);if(d>0)ganho(f,'item',`+${d} ${x.n}`,mt,{c:'item',n:x.n,d})}
   if(f.patente!==a.patente)ganho(f,'patente',`${a.patente} → ${f.patente}`,mt,{c:'patente',de:a.patente});
   if(window.__gnEd){ /* só quando veio do editor do mestre: o player mexendo na própria criação não entra aqui */
     if(f.cla!==a.cla)ganho(f,'clã',`${nome(CLAS,a.cla)} → ${nome(CLAS,f.cla)}`,mt,{c:'cla',de:a.cla});
     if(f.cls!==a.cls)ganho(f,'classe',`${nome(CLS,a.cls)} → ${nome(CLS,f.cls)}`,mt);
     if((f.afin||'')!==(a.afin||''))ganho(f,'elementos',f.afin||'nenhum',mt,{c:'afin',de:a.afin||''});
   }
 }if((f.ganhos||[]).length!==n0)salvar();antes.set(f,{nivel:f.nivel,ryo:f.ryo,romp:f.romp,pkExtra:f.pkExtra,patente:f.patente,cla:f.cla,cls:f.cls,afin:f.afin,itens:(f.itens||[]).map(x=>({n:x.n,q:x.q}))})};}

/* crônica ganha abas: linha do tempo, arquivos e pedidos */
const rCronicaOrig=rCronica;
rCronica=function(){
  const T=$('#crTabs');T.innerHTML=[['linha','Linha do tempo'],['arq','Arquivos'],['ped','Pedidos']].map(([k,n])=>`<button class="aba${k===crAba?' on':''}" data-cra="${k}">${n}${k==='ped'&&ehMestre()?(()=>{const q=fichas.reduce((s,f)=>s+(f.pedidos||[]).filter(p=>p.st==='pendente').length,0);return q?` <span class="pdQ">${q}</span>`:''})():''}</button>`).join('');
  $$('[data-cra]').forEach(b=>b.onclick=()=>{crAba=b.dataset.cra;cronSes=null;toca('aba');rCronica()});
  if(crAba==='linha')return rCronicaOrig();
  $('#crAcoes').innerHTML='';
  if(crAba==='arq')return rArquivos($('#crCorpo'));
  rPedidosTodos($('#crCorpo'));
};

/* ---------- NARRADOR DA CRIAÇÃO ---------- */
const NARRA_CLA={uchiha:'Uchiha... achei que não tinha sobrado nenhum. Não comenta isso lá fora.',uzumaki:'Uzumaki. Cabelo vermelho, chakra que não acaba. Cuidado com o que você sela.',senju:'Sangue Senju. O Primeiro ia gostar de ver isso.',kaguya:'Kaguya? Ossos são armas, eu sei. Só não quebra a mesa.',yuki:'Gelo. Faz tempo que não aparece um de vocês por aqui.',chinoike:'Chinoike... esse nome não devia estar na minha prancheta.',hyuuga:'Hyuuga. Byakugan sempre aberto, imagino.',namikaze:'Namikaze. Nome raro. Rápido, pelo jeito.',sarutobi:'Sarutobi. Família de Hokage. Sem pressão.',haruno:'Haruno. Controle de chakra é o que separa quem vive de quem vira estatística.',aburame:'Aburame. Os insetos podem ficar no pote durante a prova?',inuzuka:'Inuzuka. O cachorro vem junto, né.',nara:'Nara. Vai dormir na prova ou resolver ela em dez segundos?',akimichi:'Akimichi. Tem churrasco depois, se passar.',yamanaka:'Yamanaka. Fica fora da minha cabeça, por favor.',kazekage:'Família do Kazekage? Longe de casa.',hoshigaki:'Hoshigaki. Dentes afiados e muito chakra. Anotado.',semcla:'Sem clã. Tudo que você conseguir vai ser seu mérito.'};
const NARRA_CLS={ken:'Espada. Então você corta antes de perguntar.',tai:'Só punho e perna? Gosto de gente teimosa.',nin:'Ninjutsu. Selos rápidos, chakra no talo.',gen:'Genjutsu. Vou fingir que estou vendo você de verdade.',shi:'Escudo. Alguém tem que ficar na frente.',chi:'Estrategista. A cabeça é a arma.',iya:'Ninja médico. A equipe vai te amar.',bar:'Um pouco de tudo. Perigoso, se fizer direito.',kag:'Sombra. Se eu não te vi entrar, você passou.',kug:'Marionetes. Fios invisíveis, dedos rápidos.'};
let narraUlt='';
window.narraNovo=(passo,f)=>{
  let t='',quem='Examinador da Academia';
  if(passo===0)t=f.nome?`${f.nome}. Escrevi. Agora me diz de onde você veio.`:'Nome, idade e vila. A Academia não aceita ninguém sem nome.';
  else if(passo===1)t=f.cla?(NARRA_CLA[f.cla]||'Anotado.'):'Clã. Ou nenhum. Os dois têm peso.';
  else if(passo===2)t=f.cls?(NARRA_CLS[f.cls]||'Hm.'):'Agora o jeito que você luta.';
  else if(passo===3){const r=f._r,A=r?.af;const v=f.nivel;
    if(A?.n===4&&A?.els?.length)t='Quatro elementos?! Vou ter que chamar o Hokage.';
    else if(r&&r.nv.length&&v>=18)t=`${v}? A sala inteira ouviu esse dado.`;
    else if(r&&r.nv.length&&v<=3)t=`${v}... todo mundo começa de algum lugar.`;
    else if(A?.els?.length)t=`${A.els.join(', ')}. É o que o seu chakra quer ser.`;
    else t='Agora é com o dado. Eu só anoto.'}
  else if(passo===4)t='Distribui os pontos. Não adianta pôr tudo num lugar só... ou adianta.';
  else t=f.nome?`Bem-vindo, ${f.nome}. A bandana é sua.`:'Bem-vindo.';
  const C=$('#passo');if(!C)return;
  let N=$('#narrador');if(!N){N=document.createElement('div');N.id='narrador';N.className='narrador';N.innerHTML=`<i>師</i><div><b></b><p></p></div>`;C.parentNode.insertBefore(N,C)}
  $('b',N).textContent=quem;const p=$('p',N);if(narraUlt===t)return;narraUlt=t;
  clearInterval(N._t);let k=0;p.textContent='';N._t=setInterval(()=>{k+=2;p.textContent=t.slice(0,k);if(k>=t.length)clearInterval(N._t)},20);
};
let introVista=false;
window.introNovo=()=>{if(introVista||cfg.semIntro)return;introVista=true;
  cena('# Academia Ninja de Konoha\n|| Sala 3. O giz ainda está no quadro, e alguém esqueceu uma kunai na carteira.\nExaminador da Academia:: Mais um? Senta aí. Vamos fazer a sua ficha.','assets/academia.webp','Academia')};

/* ---------- COMPÊNDIO EM CARTAS ---------- */
const CLA_KJ={uchiha:'扇',uzumaki:'渦',senju:'千',kaguya:'骨',yuki:'氷',chinoike:'血',hyuuga:'眼',namikaze:'閃',sarutobi:'猿',haruno:'春',aburame:'蟲',inuzuka:'牙',nara:'影',akimichi:'蝶',yamanaka:'心',kazekage:'砂',hoshigaki:'鮫',semcla:'人'};
const EL_COR={katon:'#ff6a3d',fuuton:'#7fdc8a',raiton:'#ffe14d',doton:'#c9a06b',suiton:'#4cc3ff',neutro:'#efe5cf',corpo:'#d7263d',gen:'#b48cff',med:'#6fe0a0',fuu:'#c9a24a',yy:'#9aa7b8'};
const EL_KJ={katon:'火',fuuton:'風',raiton:'雷',doton:'土',suiton:'水',neutro:'忍',corpo:'体',gen:'幻',med:'医',fuu:'封',yy:'陰陽'};
function cartaCla2(c){return `<div class="cCls cCla" data-vcla="${c.id}" tabindex="0" role="button"><i class="kj" aria-hidden="true">${CLA_KJ[c.id]||'族'}</i>${c.u?'<span class="selo">ÚNICO</span>':''}<h3>${esc(c.n)}</h3><p>${esc(c.t)}</p><div class="ats">${c.livre?'<span>5 livres/nível</span>':Object.entries(c.fx).map(([k,v])=>`<span>+${v} ${k.toUpperCase()}</span>`).join('')}</div></div>`}
function detalheCla(id){const c=CLA(id);const m=modal(`<div class="dCls"><button class="fecha" data-fecha aria-label="Fechar">✕</button><header><i class="kj">${CLA_KJ[c.id]||'族'}</i><div><h2>${esc(c.n)}</h2><p class="frase">${c.u?'Clã único · só um player':'Clã comum'}</p></div></header><p class="papel">${esc(c.t)}</p><div class="ats grande"><span>${esc(fxTxt(c))}</span></div>${c.p.map((p,i)=>`<section${i?'':''}><h4>${esc(p[0])}</h4><p>${esc(p[1])}</p></section>`).join('')}${c.h?`<section><h4>Hiden</h4><p>${esc(c.h)}</p></section>`:''}${c.w?`<section class="fraca"><h4>Peso</h4><p>${esc(c.w)}</p></section>`:''}</div>`);m.classList.add('folha')}
function jutsusHTML(has){return Object.entries(EL).map(([e,n])=>{const L=JT.filter(j=>j[0]===e&&has(...j));if(!L.length)return '';return `<section class="jtSec" style="--c:${EL_COR[e]||'#888'}"><h2><i>${EL_KJ[e]||''}</i>${esc(n)}<small>${L.length}</small></h2><div class="jtCartas">${L.map(j=>{const s=SELOS[j[1]];return `<article class="jtCarta"><header><b>${esc(j[1])}</b><span class="rk r-${j[2]}">${j[2]}</span></header><p>${esc(j[3])}</p>${s?`<div class="selos">${[...s].slice(0,8).map(c=>`<span>${esc(c)}<small>${SELO_N[c]||'Cruz'}</small></span>`).join('')}${s.length>8?'<span>…</span>':''}</div>`:''}<footer><small>${fmt(RK[j[2]]?.[1]||0)} chakra · ×${String(RK[j[2]]?.[0]||1).replace('.',',')}</small></footer></article>`}).join('')}</div></section>`}).join('')}

/* ---------- NUVEM (Netlify): fichas, crônica, mapa e arquivos ----------
   Fichas sobem uma por uma e o servidor mescla: ninguém apaga a ficha do outro.
   Pra ver o que os outros mudaram, o site pergunta só as versões (consulta pequena)
   e baixa o conteúdo apenas quando alguma versão mudou. */
const DJ_KEY='konfusao.doujutsus';let DJS=null;try{DJS=JSON.parse(localStorage.getItem(DJ_KEY)||'null')}catch(e){}
var NUV_K={'konfusao.fichas':'fichas','konfusao.cronica':'cronica','konfusao.mapa':'mapa','konfusao.arquivos':'arquivos','konfusao.doujutsus':'doujutsus'};
var NUV_LOCAL={fichas:'konfusao.fichas',cronica:CRON_KEY,mapa:MAPA_KEY,arquivos:ARQ_KEY,doujutsus:DJ_KEY};
var nuvemOn=false,nuvT={},nuvUlt={};
var NUV={revs:{},fsig:{},falhas:0,avisou:0,pend:{},puxando:false,ultPuxa:0,apaguei:new Set()};
var nuvSig=s=>{let h=0;for(let i=0;i<s.length;i+=3)h=(h*31+s.charCodeAt(i))|0;return s.length+':'+h};
var fSig=f=>nuvSig(JSON.stringify(Object.assign({},f,{em:0})));
var fSuja=f=>NUV.fsig[f.id]!==fSig(f);
function nuvAviso(t){if(Date.now()-NUV.avisou<60000)return;NUV.avisou=Date.now();toast(t)}
async function nuvPost(corpo,manter){
  const body=JSON.stringify(corpo);
  const r=await fetch('/api/dados',{method:'POST',headers:{'content-type':'application/json'},body,keepalive:!!manter&&body.length<60000});
  let v={};try{v=await r.json()}catch(e){}
  if(!r.ok){const e=new Error(v.erro||('erro '+r.status));e.st=r.status;throw e}
  return v;
}
/* fichas: manda só as que mudaram (e as que o mestre apagou) */
async function sobeFichas(manter){
  if(!nuvemOn)return;
  const mudou=fichas.filter(f=>f.id!==TESTE_ID&&fSuja(f));
  const ids=new Set(fichas.map(f=>f.id));
  const apagar=ehMestre()?Object.keys(NUV.fsig).filter(id=>!ids.has(id)):[];
  if(!mudou.length&&!apagar.length)return;
  const agora=Date.now();for(const f of mudou)f.em=Math.max(agora,(f.em||0)+1);
  try{localStorage.setItem(KEY,JSON.stringify(fichas))}catch(e){}
  const sigs=mudou.map(f=>[f.id,fSig(f)]);
  try{
    const desapagar=mudou.filter(f=>NUV.apaguei.has(f.id)).map(f=>f.id); /* o mestre tocou em Desfazer */
    const v=await nuvPost({k:'fichas',fichas:mudou,apagar,desapagar,mestre:ehMestre()?chaveMestre():undefined},manter);
    if(v.jutsusBarrados)nuvAviso(ehMestre()?'A nuvem barrou o jutsu: este aparelho não está guardado como do mestre. Entre pela porta do mestre de novo.':'Só o mestre ensina jutsu. O que você mexeu nos jutsus voltou ao que o mestre deu.');
    if(v.djBarrados)nuvAviso(ehMestre()?'A nuvem barrou o doujutsu: entre pela porta do mestre de novo.':'Doujutsu, estágio e selo são do mestre. O que você mexeu voltou ao que ele deu.');
    if(v.negado)nuvAviso('A nuvem não aceitou apagar: este aparelho não está guardado como do mestre. Entre pela porta do mestre de novo.');
    for(const [id,sg] of sigs)NUV.fsig[id]=sg;
    for(const id of apagar){delete NUV.fsig[id];NUV.apaguei.add(id)}
    for(const id of desapagar)NUV.apaguei.delete(id);
    if(v.rev)NUV.revs.fichas=v.rev;NUV.falhas=0;
  }catch(e){
    NUV.falhas++;
    nuvAviso(e.st===413?'A ficha ficou grande demais pra nuvem (imagem pesada). Ela está salva neste aparelho: troque o retrato por um menor.':'Não consegui mandar a ficha pra nuvem. Ela está salva neste aparelho e sobe sozinha quando a conexão voltar.');
    clearTimeout(nuvT.fichasRe);nuvT.fichasRe=setTimeout(()=>sobeFichas(),Math.min(60000,5000*NUV.falhas));
  }
}
async function sobeOutra(k,v,manter){
  const nome=NUV_K[k];const body=JSON.stringify(v);const sg=nuvSig(body);if(nuvUlt[k]===sg){delete NUV.pend[nome];return}
  try{const r=await nuvPost({k:nome,v,mestre:nome==='doujutsus'&&ehMestre()?chaveMestre():undefined},manter);nuvUlt[k]=sg;delete NUV.pend[nome];if(r.rev)NUV.revs[nome]=r.rev;NUV.falhas=0}
  catch(e){NUV.falhas++;nuvAviso('Não consegui salvar na nuvem. Fica salvo neste aparelho e tento de novo.');clearTimeout(nuvT[k+'Re']);nuvT[k+'Re']=setTimeout(()=>sobeOutra(k,v),Math.min(60000,5000*NUV.falhas))}
}
function nuvemSobe(k,v){
  if(!NUV||!NUV_K[k])return; /* chamado antes da nuvem carregar: a mescla inicial cuida */const nome=NUV_K[k];NUV.pend[nome]=true;
  if(!nuvemOn)return;
  clearTimeout(nuvT[k]);nuvT[k]=setTimeout(()=>{nuvT[k]=0;nome==='fichas'?sobeFichas():sobeOutra(k,v)},1500);
}
/* fechar a aba, trocar de app ou bloquear o celular: manda na hora o que ainda não subiu */
function nuvemDescarrega(){
  if(!nuvemOn)return;
  for(const k in nuvT){if(!nuvT[k]||!NUV_K[k])continue;clearTimeout(nuvT[k]);nuvT[k]=0;const nome=NUV_K[k];
    if(nome==='fichas')sobeFichas(true);else{let v;try{v=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}sobeOutra(k,v,true)}}
}
addEventListener('pagehide',nuvemDescarrega);
document.addEventListener('visibilitychange',()=>{if(document.hidden)nuvemDescarrega();else nuvemPuxa(true)});
addEventListener('focus',()=>nuvemPuxa(true));

/* junta o que veio do servidor com o que está aqui, ficha por ficha */
function mesclaFichas(srv,apagadas){
  apagadas=apagadas||{};const porId=new Map(srv.map(f=>[f.id,f]));const out=[];let mudouAberta=false;
  for(const l of fichas){
    if(l.id===TESTE_ID)continue;
    const s=porId.get(l.id);
    if(s){porId.delete(l.id);
      if(fSuja(l)&&(l.em||0)>(s.em||0)){out.push(l)}            /* a daqui é mais nova e ainda não subiu */
      else{if(l.id===fAtual&&fSig(l)!==fSig(s))mudouAberta=true;out.push(s);NUV.fsig[s.id]=fSig(s)}
    }else if(apagadas[l.id]&&(l.em||0)<=apagadas[l.id]){delete NUV.fsig[l.id];if(l.id===fAtual)mudouAberta=true}  /* o mestre apagou */
    else if(NUV.fsig[l.id]&&!fSuja(l)){delete NUV.fsig[l.id];if(l.id===fAtual)mudouAberta=true}                     /* sumiu do servidor */
    else out.push(l);                                                                                                  /* nova, ainda não subiu */
  }
  for(const s of porId.values()){out.push(s);NUV.fsig[s.id]=fSig(s)}
  fichas=out;try{localStorage.setItem(KEY,JSON.stringify(fichas))}catch(e){}
  if(fichas.some(fSuja))nuvemSobe('konfusao.fichas',fichas);
  return mudouAberta;
}
function aplicaOutra(nome,v){
  if(NUV.pend[nome])return false; /* tem mudança daqui esperando pra subir: não atropela */
  const ok={cronica:x=>x&&Array.isArray(x.arcos),mapa:x=>x&&x.pins,arquivos:x=>x&&Array.isArray(x.itens),doujutsus:x=>x&&Array.isArray(x.itens)}[nome];
  if(!ok||!ok(v))return false;
  if(nome==='cronica')CRON=v;else if(nome==='mapa')MAPA=v;else if(nome==='doujutsus')DJS=v;else ARQ=v;
  const k=NUV_LOCAL[nome];try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}nuvUlt[k]=nuvSig(JSON.stringify(v));return true;
}
const digitando=()=>{const a=document.activeElement;return !!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!$('#portao')?.contains(a)};
function nuvRedesenha(quais,aberta){
  if(digitando())return;
  if(quais.fichas){if(atual==='fichas')rFichas2();else if(atual==='titulo')$('#mCont').textContent=fichas.length?fichas.length+' ninja(s)':'';
    else if(atual==='ficha'&&aberta){if(fichas.some(f=>f.id===fAtual))rFicha();else{toast('Essa ficha foi apagada pelo mestre.');ir('fichas')}}}
  if(quais.cronica&&atual==='cronica')rCronica();
  if(quais.mapa&&atual==='mapa')rMapa();
  if(quais.doujutsus&&atual==='ficha'&&typeof aba!=='undefined'&&aba==='dj')rFicha();
}
/* pergunta só as versões; baixa o que mudou */
async function nuvemPuxa(agora){
  if(NUV.puxando||document.hidden)return;
  if(!nuvemOn){if(agora||Date.now()-NUV.ultPuxa>30000)nuvemLiga();return}
  if(agora&&Date.now()-NUV.ultPuxa<2000)return;
  NUV.puxando=true;NUV.ultPuxa=Date.now();
  try{
    const r=await fetch('/api/dados?k=revs');if(!r.ok)throw 0;const rv=await r.json();
    const mudou=Object.keys(rv).filter(k=>rv[k]&&rv[k]!==NUV.revs[k]);const quais={};let aberta=false;
    for(const k of mudou){
      const d=await (await fetch('/api/dados?k='+k)).json();
      if(k==='fichas'){if(Array.isArray(d.v)){aberta=mesclaFichas(d.v,d.apagadas);quais.fichas=1}}
      else if(aplicaOutra(k,d.v))quais[k]=1;
      NUV.revs[k]=rv[k];
    }
    if(mudou.length)nuvRedesenha(quais,aberta);
  }catch(e){}
  NUV.puxando=false;
}
async function nuvemLiga(){
  if(typeof window.claude?.use==='function'||location.protocol==='file:')return;
  NUV.ultPuxa=Date.now();
  let r;
  try{r=await fetch('/api/dados?k=tudo',{headers:{accept:'application/json'}})}catch(e){nuvAviso('Sem conexão com a nuvem: por enquanto tudo fica salvo só neste aparelho.');return}
  if(!(r.headers.get('content-type')||'').includes('json'))return;   /* site sem servidor (teste local): fica só no aparelho */
  if(!r.ok){nuvAviso('A nuvem da mesa não respondeu: por enquanto tudo fica salvo só neste aparelho.');return}
  try{
    const T=await r.json();nuvemOn=true;NUV.revs=Object.assign({},T.revs||{});
    if(Array.isArray(T.fichas))mesclaFichas(T.fichas,T.apagadas);
    for(const n of ['cronica','mapa','arquivos','doujutsus']){if(NUV.pend[n]){const k=NUV_LOCAL[n];let v;try{v=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}nuvemSobe(k,v)}else aplicaOutra(n,T[n])}
    sobeFichas();
    toast('Mesa sincronizada com a nuvem');
    nuvRedesenha({fichas:1,cronica:1,mapa:1},true);
  }catch(e){}
}
/* tira a ficha de teste (Ryuu) deste aparelho */
if(fichas.some(f=>f.id===TESTE_ID)){fichas=fichas.filter(f=>f.id!==TESTE_ID);try{localStorage.setItem(KEY,JSON.stringify(fichas))}catch(e){}}
nuvemLiga();
setInterval(()=>nuvemPuxa(false),10000);

/* ---------- backup completo ---------- */
const BK_K=['konfusao.fichas','konfusao.cronica','konfusao.mapa','konfusao.arquivos','konfusao.arena','konfusao.cfg'];
$('#bkExp').onclick=async()=>{const o={kf:1,em:new Date().toISOString()};for(const k of BK_K){try{o[k]=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}}if(o['konfusao.cfg']){delete o['konfusao.cfg'].pinM;delete o['konfusao.cfg'].perfil}
  const t=JSON.stringify(o),nome=`konfusao-backup-${new Date().toISOString().slice(0,10)}.json`;
  try{const d=window.claude?.use?await claude.use('downloads'):null;if(d){await d.save({filename:nome,data:t});toast('Backup salvo');return}}catch(e){if(e&&e.code==='declined')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=nome;document.body.append(a);a.click();a.remove()};
$('#bkImp').onclick=()=>{const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">RESTAURAR BACKUP</h2><p style="color:var(--mut)">Escolha o arquivo .json ou cole o texto. Substitui o que está neste aparelho.</p><input type="file" accept=".json,application/json" id="bkF"><textarea id="bkT" style="min-height:160px;margin-top:8px" placeholder="ou cole aqui"></textarea><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-ok>Restaurar</button><button class="bt" data-fecha>Cancelar</button></div>`);
  $('#bkF',m).onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('#bkT',m).value=r.result};r.readAsText(f)};
  $('[data-ok]',m).onclick=()=>{try{const o=JSON.parse($('#bkT',m).value);if(!o.kf)throw 0;for(const k of BK_K){if(o[k]!==undefined&&o[k]!==null){if(k==='konfusao.cfg'){const c=Object.assign({},cfg,o[k]);localStorage.setItem(k,JSON.stringify(c))}else localStorage.setItem(k,JSON.stringify(o[k]))}}toast('Backup restaurado. Recarregando…');setTimeout(()=>location.reload(),900)}catch(e){toast('Arquivo inválido')}}};
