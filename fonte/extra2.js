
/* =====================================================================
   EXTRA 2: perks invocadas, seleção de ninja, crônica, cenas,
   créditos e a porta do mestre
   ===================================================================== */

/* ---------- som de invocação (fumaça) ---------- */
function poofSom(){if(!cfg.som||!AC)return;const t=AC.currentTime,d=.7,b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),c=b.getChannelData(0);
  for(let i=0;i<c.length;i++){const p=i/c.length;c[i]=(Math.random()*2-1)*Math.pow(1-p,2.2)*(p<.02?p/.02:1)}
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(2400,t);f.frequency.exponentialRampToValueAtTime(260,t+d);g.gain.value=cfg.vol*.55;s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);
  const o=AC.createOscillator(),og=AC.createGain();o.type='sine';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(40,t+.35);og.gain.setValueAtTime(cfg.vol*.5,t);og.gain.exponentialRampToValueAtTime(.0001,t+.4);o.connect(og);og.connect(AC.destination);o.start(t);o.stop(t+.42)}

/* ---------- PERKS: categorias no topo, pergaminhos invocados ---------- */
const PK_COR={tai:['#d7263d','体'],agi:['#3fbf6f','速'],con:['#a8743a','耐'],cha:['#2f8fd8','気'],nin:['#ff6a13','術'],gen:['#9b5de5','幻'],men:['#1fa39a','知'],ger:['#c9a24a','全']};
let pkCat='tai',pkInvoca=false,pkBusca='';
/* pode comprar mais um nível dessa categoria? (mesma regra do API//CULTURA) */
function pkMotivo(f,k,ct){const P=k.pk;
  if(k.fora)return 'Tem nível de perk além do que dá pra pagar. Devolva um antes.';
  if(P.alvo.includes(ct)&&P.profUso<P.profTot)return 'ok';
  if((ct==='ger'||ct==='men')&&P.menUso<P.menTot)return 'ok';
  if(P.extUso<P.extTot)return 'ok';
  if(!P.alvo.includes(ct))return ct==='ger'?`Perk Geral: ${(CLSF(f.cls)||{n:'a classe'}).n} não compra. Cada 25 de Mente dá 1 ponto pra Gerais, ou peça ponto ao mestre.`:`A ${(CLSF(f.cls)||{n:'classe'}).n} não compra perks de ${PKCAT[ct]}. Só com ponto do mestre.`;
  return 'Sem proficiência sobrando.'}
EXTRA_ABA.perks={html(f,k){
  const p=k.pools,cat=pkCat,[cor,kj]=PK_COR[cat]||['#888','?'];
  const lista=pkBusca?PK.filter(x=>(x[1]+' '+x.slice(2).join(' ')).toLowerCase().includes(pkBusca)):PK.filter(x=>x[0]===cat);
  const conta=c=>PK.filter(x=>x[0]===c).reduce((s,x)=>s+pl(f,x[1]),0);
  const P=k.pk,M=ehMestre(),cl=CLSF(f.cls);
  const nomes=P.alvo.map(c=>PKCAT[c]).join(', ');
  return `<p class="trv">Cada nível de perk custa 1 de proficiência. A proficiência${cl?' da '+esc(cl.n):''} só compra perks de <b>${esc(nomes||'nenhum atributo')}</b>. A Mente dá 1 ponto a cada 25, que compra perks Gerais e de Mente em qualquer classe. Os pontos do mestre compram qualquer uma.</p>
  <div class="bolsos"><div class="bolso"><b>${P.profTot-P.profUso}</b>proficiência sobrando de ${P.profTot}</div><div class="bolso cl"><b>${p.classe}</b>da classe</div><div class="bolso cl"><b>${p.status}</b>dos atributos · 1 a cada 50</div><div class="bolso cl"><b>${p.romp}</b>Rompimentos</div><div class="bolso cl"><b>${P.menTot-P.menUso}<small>/${P.menTot}</small></b>de Mente · 1 a cada 25 (Gerais e Mente)</div>
  <div class="bolso ext">${M?`<input type="number" min="0" max="99" value="${p.extra}" id="pkExtra" aria-label="Pontos de perk do mestre">`:`<b>${P.extTot-P.extUso}<small>/${P.extTot}</small></b>`}do mestre (qualquer perk)</div></div>
  ${k.fora?`<div class="aviso">${k.fora} nível(is) de perk além do que dá pra pagar. Devolva ou peça ponto ao mestre.</div>`:''}
  <div class="pkCats" role="tablist">${Object.entries(PKCAT).map(([c,n])=>{const [co,kk]=PK_COR[c];const q=conta(c);return `<button role="tab" aria-selected="${c===cat&&!pkBusca}" title="${k.pk.alvo.includes(c)?'A sua classe compra essas':'Só com ponto do mestre'}" class="pkCat${c===cat&&!pkBusca?' on':''}${k.pk.alvo.includes(c)?'':' fora'}" data-pkc="${c}" style="--pc:${co}"><i>${kk}</i><b>${n}</b>${q?`<span>${q}</span>`:''}</button>`}).join('')}</div>
  <input class="busca" id="pkBusca" placeholder="Buscar em todas as perks" value="${esc(pkBusca)}" style="margin:12px 0">
  <div class="pkArena" style="--pc:${pkBusca?'#8a7a60':cor}">
    ${pkInvoca&&!pkBusca?`<div class="pkInvoca" aria-hidden="true"><img src="assets/selo.png" alt=""><i class="fu f1"></i><i class="fu f2"></i><i class="fu f3"></i><i class="fu f4"></i><i class="fu f5"></i><b>${kj}</b></div>`:''}
    <div class="pkRolos${pkInvoca&&!pkBusca?' surge':''}">${lista.map((x,i)=>{const l=pl(f,x[1]),[co]=PK_COR[x[0]];return `<article class="pkRolo${l?' tem':''}" style="--pc:${co};--i:${i}"><i class="vara a"></i><div class="pkPapel"><header><b>${esc(x[1])}</b><span class="pips">${[1,2,3].map(n=>`<i class="${n<=l?'on':''}"></i>`).join('')}</span></header>
      ${l?`<p>${esc(x[1+l])}</p>`:''}${l<3?`<p class="prox"><small>${l?'Próximo':'Nível 1'}:</small> ${esc(x[2+l]||'')}</p>`:''}
      <footer><button class="bt mini" data-pk="${esc(x[1])}" data-v="-1" ${l?'':'disabled'} aria-label="Menos ${esc(x[1])}">−</button>${(()=>{const mot=l<3?pkMotivo(f,k,x[0]):'';return `<button class="bt mini${mot&&mot!=='ok'?' trav':''}" data-pk="${esc(x[1])}" data-v="1" ${l<3?'':'disabled'} ${mot&&mot!=='ok'?`data-mot="${esc(mot)}"`:''} aria-label="Mais ${esc(x[1])}">+</button>`})()}</footer></div><i class="vara b"></i></article>`}).join('')||'<p class="trv">Nenhuma perk encontrada.</p>'}</div>
  </div>`},
 bind(f,re){
  $$('[data-pkc]').forEach(b=>b.onclick=()=>{if(pkCat===b.dataset.pkc&&!pkBusca)return;pkCat=b.dataset.pkc;pkBusca='';pkInvoca=true;poofSom();rFicha();setTimeout(()=>{pkInvoca=false},1400)});
  const bu=$('#pkBusca');bu.oninput=()=>{pkBusca=bu.value.toLowerCase().trim();clearTimeout(bu._t);bu._t=setTimeout(()=>{const pos=bu.selectionStart;rFicha();const n=$('#pkBusca');if(n){n.focus();n.setSelectionRange(pos,pos)}},220)};
  const px=$('#pkExtra');if(px)px.onchange=()=>{f.pkExtra=Math.max(0,Math.min(99,Math.floor(+px.value||0)));salvar();rFicha()};
  $$('[data-pk]').forEach(b=>b.onclick=()=>{if(b.dataset.mot){sfx('corte');return toast(b.dataset.mot)}const n=b.dataset.pk,v=+b.dataset.v;f.perks=f.perks||{};f.perks[n]=Math.max(0,Math.min(3,(f.perks[n]||0)+v));if(!f.perks[n])delete f.perks[n];sfx(v>0?'ok':'hover');const y=$('#ficha').scrollTop;salvar();rFicha();$('#ficha').scrollTop=y});
 }};

/* ---------- ESCOLHA SEU NINJA: vitrine + elenco ---------- */
let selFoco=null;
function rFichas2(){
  const g=$('#selGrade'),V=$('#selVitrine');
  if(!fichas.length){V.innerHTML='';g.innerHTML=`<button class="ninja novo" data-ir="novo">+ Novo ninja</button>`;$('#selVazio').hidden=false;return}
  $('#selVazio').hidden=true;
  if(!selFoco||!fichas.some(f=>f.id===selFoco))selFoco=fichas[0].id;
  g.innerHTML=fichas.map((f,i)=>{const e=est(f),c=CLA(f.cla),cl=CLSF(f.cls);return `<button class="slot${f.id===selFoco?' on':''}${f.morto?' morto':''}" data-sf="${esc(f.id)}" style="--c:${esc(e.cor||'#ff6a13')};--i:${i}" aria-label="${esc(f.nome)}">
    ${f.ret?`<img src="${esc(f.ret)}" alt="">`:`<span class="kj">${esc(e.kanji||'忍')}</span>`}<span class="nv">${f.nivel}</span>${f.teste?'<span class="tTeste">TESTE</span>':''}<span class="nm">${esc(f.nome)}</span></button>`}).join('')+`<button class="slot novo" data-ir="novo" aria-label="Novo ninja"><span>+</span><small>Novo ninja</small></button>`;
  vitrine();
  $$('[data-sf]',g).forEach(b=>{
    b.onmouseenter=()=>{if(matchMedia('(hover:hover)').matches&&selFoco!==b.dataset.sf){selFoco=b.dataset.sf;marca();vitrine();sfx('hover')}};
    b.onfocus=()=>{if(selFoco!==b.dataset.sf){selFoco=b.dataset.sf;marca();vitrine()}};
    b.onclick=()=>{if(selFoco!==b.dataset.sf&&!matchMedia('(hover:hover)').matches){selFoco=b.dataset.sf;marca();vitrine();toca('aba');return}abreNinja(b.dataset.sf)};
  });
}
function marca(){$$('#selGrade [data-sf]').forEach(b=>b.classList.toggle('on',b.dataset.sf===selFoco))}
function abreNinja(id){fAtual=id;aba='status';desenrolar=true;abrindo=true;ir('ficha',false,'entra')}
function vitrine(){
  const f=fichas.find(x=>x.id===selFoco),V=$('#selVitrine');if(!f){V.innerHTML='';return}
  const k=calc(f),e=est(f),c=CLA(f.cla)||{n:'?'},cl=CLSF(f.cls)||{n:'?'},cor=e.cor||'#ff6a13';
  V.style.setProperty('--c',cor);
  V.innerHTML=`<div class="vtArte">${f.ret?`<img src="${esc(f.ret)}" alt="">`:`<span class="kj">${esc(e.kanji||'忍')}</span>`}<i class="vtKj">${esc(e.kanji||'忍')}</i></div>
  <div class="vtInfo"><small>${esc(c.n)} · ${esc(cl.n)}${f.morto?' · caído':''}</small><h2>${esc(f.nome)}</h2>
  <p>${esc(f.vila)} · ${esc(f.patente)} · Nível ${f.nivel} <span>${k.t[2]}</span></p>
  ${f.afin?`<div class="vtAf">${f.afin.split(/\s*·\s*/).filter(Boolean).map(a=>`<span class="el el-${esc(a.toLowerCase())}">${esc(a)}</span>`).join('')}</div>`:''}
  <div class="vtNum"><div><small>Vida</small><b>${fmt(k.vida)}</b></div><div><small>Chakra</small><b>${fmt(k.ck)}</b></div><div><small>Ações</small><b>${k.acoes}</b></div></div>
  <div class="vtRadar">${radar(k.a)}</div>
  <button class="bt pri" id="vtAbre">Abrir ficha</button></div>`;
  const a=V.querySelector('.vtArte');a.classList.remove('entra');void a.offsetWidth;a.classList.add('entra');
  $('#vtAbre').onclick=()=>abreNinja(f.id);
}
document.addEventListener('keydown',e=>{if(atual!=='fichas'||!fichas.length||e.target.matches('input,textarea,select'))return;const i=fichas.findIndex(f=>f.id===selFoco);
  if(e.key==='ArrowRight'||e.key==='ArrowDown'){selFoco=fichas[Math.min(fichas.length-1,i+1)].id;marca();vitrine();sfx('hover');e.preventDefault()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){selFoco=fichas[Math.max(0,i-1)].id;marca();vitrine();sfx('hover');e.preventDefault()}
  else if(e.key==='Enter'&&selFoco){abreNinja(selFoco)}});

/* ---------- CRÔNICA: arcos, sessões e o log ---------- */
const CRON_KEY='konfusao.cronica';
const CRON0={arcos:[{id:'arco0',titulo:'A Noite da Kyuubi',sub:'Prólogo · doze anos antes',capa:'assets/titulo.webp',cor:'#ff6a13',sessoes:[{id:'s0',num:0,titulo:'O selo',data:'',capa:'assets/kaguya.webp',resumo:'Um olhar desperta a fera. O Quarto Hokage fica entre ela e a vila.',log:'# Konoha, outubro\n|| A lua estava cheia demais naquela noite.\n---\nMinato:: Kushina, aguenta só mais um pouco.\n> Ninguém na vila sabia o que estava vindo.\n!! A RAPOSA DE NOVE CAUDAS ESTÁ DENTRO DOS MUROS\n---\n# Doze anos depois\n|| E é aqui que a história de vocês começa.'}]},{id:'arco1',titulo:'Os Novos Genin',sub:'Arco 1',capa:'assets/academia.webp',cor:'#4cc3ff',sessoes:[]}]};
let CRON=null;try{CRON=JSON.parse(localStorage.getItem(CRON_KEY)||'null')}catch(e){}
if(!CRON||!Array.isArray(CRON.arcos))CRON=JSON.parse(JSON.stringify(CRON0));
const salvaCron=()=>{try{localStorage.setItem(CRON_KEY,JSON.stringify(CRON));nuvemSobe(CRON_KEY,CRON)}catch(e){toast('Sem espaço: use imagens menores ou exporte a crônica.')}};
let cronArco=null,cronSes=null;
function logHTML(t){
  return String(t||'').split(/\n/).map(l=>{
    const fm=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/==(.+?)==/g,'<mark>$1</mark>').replace(/\[\[(.+?)\]\]/g,'<span class="tarja" tabindex="0">$1</span>');
    if(/^#\s?/.test(l))return `<h4>${fm(l.replace(/^#\s?/,''))}</h4>`;
    if(/^---\s*$/.test(l))return '<hr>';
    if(/^>\s?/.test(l))return `<p class="fala">${fm(l.replace(/^>\s?/,''))}</p>`;
    if(/^\|\|\s?/.test(l))return `<p class="narra">${fm(l.replace(/^\|\|\s?/,''))}</p>`;
    if(/^!!\s?/.test(l))return `<p class="alerta">${fm(l.replace(/^!!\s?/,''))}</p>`;
    const m=l.match(/^([^:]{1,30})::\s?(.*)$/);if(m)return `<p class="fala"><b>${esc(m[1])}</b>${fm(m[2])}</p>`;
    return l.trim()?`<p>${fm(l)}</p>`:'';
  }).join('');
}
function rCronica(){
  const B=$('#crCorpo'),M=ehMestre();
  $('#crAcoes').innerHTML=`${M?'<button class="bt" id="crNovoArco">+ Arco</button><button class="bt" id="crCena">▶ Cena rápida</button>':''}<button class="bt" id="crExp">Exportar</button>${M?'<button class="bt" id="crImp">Importar</button>':''}`;
  if(!cronArco||!CRON.arcos.some(a=>a.id===cronArco))cronArco=CRON.arcos[0]?.id||null;
  const A=CRON.arcos.find(a=>a.id===cronArco);
  if(cronSes&&A){const S=A.sessoes.find(s=>s.id===cronSes);if(S)return leitor(A,S)}
  cronSes=null;
  B.innerHTML=`<div class="crTrilha">${CRON.arcos.map((a,i)=>`<button class="crArco${a.id===cronArco?' on':''}" data-carco="${esc(a.id)}" style="--c:${esc(a.cor||'#ff6a13')}">${a.capa?`<img src="${esc(a.capa)}" alt="">`:''}<span class="crN">ARCO ${String(i).padStart(2,'0')}</span><b>${esc(a.titulo)}</b><small>${esc(a.sub||'')} · ${a.sessoes.length} sessão(ões)</small></button>`).join('')||'<p class="trv">Nenhum arco ainda.</p>'}</div>
  ${A?`<section class="crBanner" style="--c:${esc(A.cor||'#ff6a13')}">${A.capa?`<img src="${esc(A.capa)}" alt="">`:''}<div><small>${esc(A.sub||'')}</small><h2>${esc(A.titulo)}</h2>${M?`<div class="crEd"><button class="bt mini" data-eda>Editar arco</button><button class="bt mini" data-mva="-1" aria-label="Mover pra esquerda">◀</button><button class="bt mini" data-mva="1" aria-label="Mover pra direita">▶</button><button class="bt mini" data-nova>+ Sessão</button></div>`:''}</div></section>
  <ol class="crSes">${A.sessoes.slice().sort((x,y)=>x.num-y.num).map(s=>`<li><button data-cs="${esc(s.id)}"><span class="num">${String(s.num).padStart(2,'0')}</span>${s.capa?`<img src="${esc(s.capa)}" alt="">`:'<i class="semCapa"></i>'}<div><b>${esc(s.titulo||'Sem título')}</b><small>${esc(s.data||'')}</small><p>${esc(s.resumo||'')}</p></div></button></li>`).join('')||'<li class="trv">Nenhuma sessão registrada neste arco.</li>'}</ol>`:''}`;
  bindCron(A);
}
function leitor(A,S){
  const B=$('#crCorpo'),M=ehMestre(),i=CRON.arcos.indexOf(A);
  B.innerHTML=`<article class="crLog" style="--c:${esc(A.cor||'#ff6a13')}"><button class="bt" id="crVolta">← ${esc(A.titulo)}</button>
  <div class="crLogCapa">${S.capa||A.capa?`<img src="${esc(S.capa||A.capa)}" alt="">`:''}<div><em>${esc(A.titulo)} · sessão ${String(S.num).padStart(2,'0')}</em><h2>${esc(S.titulo||'Sem título')}</h2></div></div>
  <header class="crLogCab"><span class="selo">registro</span><div><small>arquivo</small><b>LOG-${String(S.num).padStart(3,'0')}/A${String(i).padStart(2,'0')}</b></div><div><small>data</small><b>${esc(S.data||'—')}</b></div><div><small>redigido por</small><b>mestre</b></div>
  <button class="bt pri" id="crPlay">▶ Assistir a cena</button>${M?'<button class="bt" id="crEdS">Editar</button>':''}</header>
  ${S.resumo?`<p class="crRes">${esc(S.resumo)}</p>`:''}<div class="crTxt">${logHTML(S.log)||'<p class="trv">Log em branco.</p>'}</div></article>`;
  $('#crVolta').onclick=()=>{cronSes=null;toca('aba');rCronica()};
  $('#crPlay').onclick=()=>cena(S.log,S.capa||A.capa,S.titulo);
  const ed=$('#crEdS');if(ed)ed.onclick=()=>editaSessao(A,S);
}
function bindCron(A){
  const on=(s,fn)=>{const el=$(s);if(el)el.onclick=fn};
  $$('[data-carco]').forEach(b=>b.onclick=()=>{cronArco=b.dataset.carco;toca('aba');rCronica()});
  $$('[data-cs]').forEach(b=>b.onclick=()=>{cronSes=b.dataset.cs;toca('entra');rCronica()});
  on('#crNovoArco',()=>editaArco(null));on('#crCena',()=>cenaRapida());
  on('#crExp',async()=>{const t=JSON.stringify(CRON);try{await navigator.clipboard.writeText(t);toast('Crônica copiada')}catch(e){modal(`<textarea readonly style="min-height:240px">${esc(t)}</textarea><button class="bt" data-fecha>Fechar</button>`)}});
  on('#crImp',()=>{const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">IMPORTAR CRÔNICA</h2><p style="color:var(--mut)">Cole o texto exportado. Substitui a crônica deste aparelho.</p><textarea style="min-height:200px"></textarea><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-ok>Importar</button><button class="bt" data-fecha>Cancelar</button></div>`);$('[data-ok]',m).onclick=()=>{try{const v=JSON.parse($('textarea',m).value);if(!Array.isArray(v.arcos))throw 0;CRON=v;salvaCron();m.remove();rCronica();toast('Crônica importada')}catch(e){toast('Texto inválido')}}});
  if(!A)return;
  on('[data-eda]',()=>editaArco(A));on('[data-nova]',()=>editaSessao(A,null));
  $$('[data-mva]').forEach(b=>b.onclick=()=>{const i=CRON.arcos.indexOf(A),j=i+(+b.dataset.mva);if(j<0||j>=CRON.arcos.length)return;CRON.arcos.splice(i,1);CRON.arcos.splice(j,0,A);salvaCron();rCronica()});
}
function campoImg(id,atual){return `<div class="campo"><label>Capa</label><div class="crImg"><span class="crPrev" id="${id}P" ${atual?`style="background-image:url('${esc(atual)}')"`:''}></span><label class="bt">Escolher imagem<input type="file" accept="image/*" id="${id}" hidden></label><button type="button" class="bt mini" id="${id}X">Sem capa</button></div></div>`}
function ligaImg(m,id,cb){$('#'+id,m).onchange=e=>{const f=e.target.files[0];if(!f)return;miniImg(f,960,u=>{cb(u);$('#'+id+'P',m).style.backgroundImage=`url('${u}')`})};$('#'+id+'X',m).onclick=()=>{cb('');$('#'+id+'P',m).style.backgroundImage='none'}}
function editaArco(A){
  const n=A||{id:'arco'+Date.now().toString(36),titulo:'',sub:'Arco '+CRON.arcos.length,capa:'',cor:'#ff6a13',sessoes:[]};let capa=n.capa;
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">${A?'EDITAR':'NOVO'} ARCO</h2><div class="campos"><div class="campo"><label for="aT">Título</label><input id="aT" value="${esc(n.titulo)}"></div><div class="campo"><label for="aS">Subtítulo</label><input id="aS" value="${esc(n.sub)}"></div><div class="campo"><label for="aC">Cor</label><input id="aC" type="color" value="${esc(n.cor||'#ff6a13')}"></div></div>${campoImg('aI',capa)}
  <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="bt pri" data-ok>Salvar</button>${A?'<button class="bt red" id="aDel">Apagar arco</button>':''}<button class="bt" data-fecha>Cancelar</button></div>`);
  ligaImg(m,'aI',u=>capa=u);
  $('[data-ok]',m).onclick=()=>{n.titulo=$('#aT',m).value.trim()||'Sem título';n.sub=$('#aS',m).value.trim();n.cor=$('#aC',m).value;n.capa=capa;if(!A)CRON.arcos.push(n);cronArco=n.id;salvaCron();m.remove();rCronica()};
  const d=$('#aDel',m);if(d)d.onclick=()=>{if(!confirm('Apagar o arco e todas as sessões dele?'))return;CRON.arcos=CRON.arcos.filter(x=>x!==A);salvaCron();m.remove();rCronica()};
}
function editaSessao(A,S){
  const n=S||{id:'s'+Date.now().toString(36),num:(A.sessoes.reduce((x,s)=>Math.max(x,s.num),0)+(A.sessoes.length?1:1)),titulo:'',data:new Date().toLocaleDateString('pt-BR'),capa:'',resumo:'',log:''};let capa=n.capa;
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">${S?'EDITAR':'NOVA'} SESSÃO</h2><div class="campos"><div class="campo"><label for="sN">Número</label><input id="sN" type="number" min="0" value="${n.num}"></div><div class="campo"><label for="sT">Título</label><input id="sT" value="${esc(n.titulo)}"></div><div class="campo"><label for="sD">Data</label><input id="sD" value="${esc(n.data)}"></div></div>${campoImg('sI',capa)}
  <div class="campo"><label for="sR">Resumo</label><textarea id="sR" style="min-height:70px">${esc(n.resumo)}</textarea></div>
  <div class="campo"><label for="sL">Log da sessão</label><textarea id="sL" style="min-height:220px;font-family:ui-monospace,Consolas,monospace">${esc(n.log)}</textarea><small class="trv"># título de cena · --- troca de cena · &gt; fala · Nome:: fala com nome · || narração · !! alerta · **negrito** · *itálico* · ==destaque== · [[tarja]]</small></div>
  <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="bt pri" data-ok>Salvar</button><button class="bt" id="sPrev">▶ Testar cena</button>${S?'<button class="bt red" id="sDel">Apagar</button>':''}<button class="bt" data-fecha>Cancelar</button></div>`);
  ligaImg(m,'sI',u=>capa=u);
  $('#sPrev',m).onclick=()=>cena($('#sL',m).value,capa||A.capa,$('#sT',m).value);
  $('[data-ok]',m).onclick=()=>{n.num=Math.max(0,+$('#sN',m).value||0);n.titulo=$('#sT',m).value.trim();n.data=$('#sD',m).value.trim();n.resumo=$('#sR',m).value.trim();n.log=$('#sL',m).value;n.capa=capa;if(!S)A.sessoes.push(n);salvaCron();m.remove();cronSes=n.id;rCronica()};
  const d=$('#sDel',m);if(d)d.onclick=()=>{if(!confirm('Apagar a sessão?'))return;A.sessoes=A.sessoes.filter(x=>x!==S);cronSes=null;salvaCron();m.remove();rCronica()};
}
function cenaRapida(){const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">CENA RÁPIDA</h2><p style="color:var(--mut)">Escreva e toque na hora, pra compartilhar a tela na mesa.</p><textarea id="cqT" style="min-height:200px;font-family:ui-monospace,Consolas,monospace"># Floresta da Morte\n|| A névoa cobre tudo.\nAnko:: Bem-vindos ao segundo exame.\n!! ALGO SE MEXE NAS ÁRVORES</textarea><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-ok>▶ Tocar</button><button class="bt" data-fecha>Fechar</button></div>`);$('[data-ok]',m).onclick=()=>{const t=$('#cqT',m).value;m.remove();cena(t,'assets/vila.webp','Cena')}}

/* ---------- o tocador de cenas (cutscene) ---------- */
function cena(texto,fundo,titulo){
  const linhas=String(texto||'').split(/\n/).map(l=>l.trimEnd()).filter(l=>l.trim());
  if(!linhas.length)return toast('A cena está vazia.');
  const C=document.createElement('div');C.className='cena-play';C.setAttribute('role','dialog');C.setAttribute('aria-label','Cena: '+(titulo||''));
  C.innerHTML=`<div class="cpFundo" ${fundo?`style="background-image:url('${esc(fundo)}')"`:''}></div><i class="cpBarra c"></i><i class="cpBarra b"></i><div class="cpPalco"></div><div class="cpPe"><span class="cpDica">toque ou espaço pra seguir</span><button class="cpPula">Pular ⏭</button></div>`;
  document.body.append(C);const P=$('.cpPalco',C);let i=0,digit=null,fim=false;
  sfx('gongo');
  const tipo=l=>/^#/.test(l)?'tit':/^---/.test(l)?'troca':/^>/.test(l)?'fala':/^\|\|/.test(l)?'narra':/^!!/.test(l)?'alerta':/^[^:]{1,30}::/.test(l)?'nome':'narra';
  const limpa=l=>l.replace(/^(#|>|\|\||!!)\s?/,'');
  const escreve=(el,txt,cb)=>{let k=0;el.textContent='';clearInterval(digit);digit=setInterval(()=>{k+=2;el.textContent=txt.slice(0,k);if(k>=txt.length){clearInterval(digit);digit=null;cb&&cb()}},22)};
  const mostra=()=>{
    if(i>=linhas.length){return fecha()}
    const l=linhas[i],t=tipo(l);
    if(t==='troca'){C.classList.remove('troca');void C.offsetWidth;C.classList.add('troca');P.innerHTML='';i++;setTimeout(mostra,700);return}
    if(t==='tit'){P.innerHTML=`<h2 class="cpTit">${esc(limpa(l))}</h2>`;toca('menu');i++;return}
    if(t==='alerta'){P.innerHTML=`<p class="cpAlerta">${esc(limpa(l))}</p>`;C.classList.remove('treme');void C.offsetWidth;C.classList.add('treme');sfx('gongo');i++;return}
    if(t==='nome'){const m=l.match(/^([^:]{1,30})::\s?(.*)$/);P.innerHTML=`<div class="cpCaixa"><b>${esc(m[1])}</b><p></p></div>`;escreve($('p',P),m[2]);toca('aba');i++;return}
    if(t==='fala'){P.innerHTML=`<div class="cpCaixa"><p></p></div>`;escreve($('p',P),limpa(l));i++;return}
    P.innerHTML=`<p class="cpNarra"></p>`;escreve($('p',P),limpa(l));i++;
  };
  const avanca=()=>{if(digit){clearInterval(digit);digit=null;const p=$('p',P)||$('.cpNarra',P);if(p){const l=linhas[i-1];const m=l.match(/^([^:]{1,30})::\s?(.*)$/);p.textContent=tipo(l)==='nome'&&m?m[2]:l.replace(/^(#|>|\|\||!!)\s?/,'')}return}mostra()};
  const fecha=()=>{if(fim)return;fim=true;clearInterval(digit);C.classList.add('sai');document.removeEventListener('keydown',tecla,true);setTimeout(()=>C.remove(),600)};
  const tecla=e=>{if(e.key===' '||e.key==='Enter'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();avanca()}else if(e.key==='Escape'){e.stopPropagation();fecha()}};
  C.addEventListener('click',e=>{if(e.target.closest('.cpPula'))return fecha();avanca()});
  document.addEventListener('keydown',tecla,true);
  setTimeout(mostra,900);
}

/* ---------- CRÉDITOS ---------- */
function rCreditos(){
  const R=$('#cdRolo');
  const elenco=fichas.filter(f=>!f.teste).slice(0,16);
  R.innerHTML=`<div class="cdEsp"></div>
  <div class="cdTopo"><span class="cdLogo">KON<i>//</i>FUSÃO</span><small>um compêndio de mesa ninja</small></div>
  ${[['criação e mestre da mesa','Lucas','quem segura o dado atrás da máscara'],['sistema base','API//CULTURA','do j.ky, de onde quase tudo foi roubado com carinho'],['mundo original','Naruto','de Masashi Kishimoto · obra de fã, sem fins lucrativos'],['trilha sonora','Naruto Shippuden: Ultimate Ninja Storm 4','CyberConnect2 · Staff Roll, Final Showdown e a abertura'],['montagem do site, efeitos e sons','Claude','a pedido do mestre, um selo de cada vez']].map(([c,n,d])=>`<div class="cdBloco"><span>${esc(c)}</span><b>${esc(n)}</b><i>${esc(d)}</i></div>`).join('')}
  <div class="cdBloco"><span>elenco</span>${elenco.length?`<div class="cdElenco">${elenco.map(f=>`<div><b>${esc(f.nome)}</b><small>${esc(CLA(f.cla)?.n||'?')} · ${esc(CLSF(f.cls)?.n||'?')}</small></div>`).join('')}</div>`:'<i>o elenco ainda não sentou na mesa</i>'}</div>
  <div class="cdImg"><img src="assets/hagoromo.webp" alt="O Sábio dos Seis Caminhos"></div>
  <div class="cdBloco"><span>agradecimentos especiais</span><i>a todo jogador que tirou 1 natural na hora mais importante</i><i>aos clones das sombras que lavaram a louça</i><i>ao Ichiraku, que nunca fechou</i><i>ao Kakashi, que chegou atrasado nesses créditos também</i></div>
  <p class="cdAviso">Nenhuma raposa foi ferida durante a produção deste site.</p>
  <div class="cdFim"><div class="cdOlho"><img src="assets/kaguya.webp" alt=""><button class="cdPorta" id="cdPorta" aria-label="O terceiro olho"></button></div><b>fim do pergaminho</b><small>© KON//FUSÃO · todos os direitos reservados ao mestre</small></div>
  <div class="cdEsp"></div>`;
  $('#cdPorta').onclick=porta;
  const J=$('#cdJanela');J.scrollTop=0;cancelAnimationFrame(J._raf);let pausa=0,ult=0;
  const rola=ts=>{if(atual!=='creditos')return;if(!ult)ult=ts;const dt=ts-ult;ult=ts;if(Date.now()>pausa&&J.scrollTop+J.clientHeight<J.scrollHeight-2)J.scrollTop+=dt*.045;J._raf=requestAnimationFrame(rola)};
  ['wheel','touchstart','pointerdown','keydown'].forEach(ev=>J.addEventListener(ev,()=>{pausa=Date.now()+3500},{passive:true}));
  J._raf=requestAnimationFrame(rola);
}
/* a porta escondida nos créditos: logo cortado 3 vezes abre os créditos; o terceiro olho abre a porta */
{let n=0,t=0;const logo=$('#titulo .logo');if(logo)logo.addEventListener('click',()=>{clearTimeout(t);n++;t=setTimeout(()=>n=0,900);if(n>=3){n=0;ir('creditos')}});}

/* ---------- A PORTA DO MESTRE ---------- */
const PORTA_SAL='kf-3a9c71e0',PORTA_VOLTAS=24000,PORTA_SELO='98fb3353f2aaea4f9b58c1872a89096aa1bfd7e3dab732e94269948969d78fac';
async function selar(txt){let h=new TextEncoder().encode(PORTA_SAL+':'+txt.trim().toLowerCase());for(let i=0;i<PORTA_VOLTAS;i++)h=new Uint8Array(await crypto.subtle.digest('SHA-256',h));return [...h].map(b=>b.toString(16).padStart(2,'0')).join('')}
function porta(){
  if(window.__porta){toast('A porta já está aberta.');return}
  const m=modal(`<div class="ptSelo"><img src="assets/selo.png" alt=""></div><p class="ptTx">O selo pede uma palavra.</p><input id="ptIn" type="password" autocomplete="off" aria-label="Palavra"><div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><button class="bt pri" data-ok>Romper o selo</button><button class="bt" data-fecha>Deixar fechado</button></div>`);
  m.classList.add('porta');const inp=$('#ptIn',m);inp.focus();
  const tenta=async()=>{const v=inp.value;if(!v)return;$('.ptSelo',m).classList.add('gira');const ok=await selar(v)===PORTA_SELO;inp.value='';$('.ptSelo',m).classList.remove('gira');
    if(ok){m.remove();cenaMestre();guardaMestre(v)}else{const s=$('.ptSelo',m);s.classList.remove('erra');void s.offsetWidth;s.classList.add('erra');sfx('corte');$('.ptTx',m).textContent='O selo não reconhece essa voz.'}};
  $('[data-ok]',m).onclick=tenta;inp.onkeydown=e=>{if(e.key==='Enter')tenta()};
}
function cenaMestre(){
  const C=document.createElement('div');C.className='mxCena';
  C.innerHTML=`<img class="mxSelo" src="assets/selo.png" alt=""><img class="mxVulto" src="assets/silhueta.webp" alt=""><i class="mxOlho a"></i><i class="mxOlho b"></i><p class="mxL l1"></p><p class="mxL l2"></p>`;
  document.body.append(C);trilha(null);
  const bate=()=>{if(!cfg.som||!AC)return;const t=AC.currentTime;[0,.28].forEach(d=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(58,t+d);o.frequency.exponentialRampToValueAtTime(34,t+d+.18);g.gain.setValueAtTime(cfg.vol*.9,t+d);g.gain.exponentialRampToValueAtTime(.0001,t+d+.25);o.connect(g);g.connect(AC.destination);o.start(t+d);o.stop(t+d+.3)})};
  const dec=(el,txt,ms)=>{const ch='忍術幻体気知全混闇月火水風雷土';const t0=performance.now();const f=now=>{const p=Math.min(1,(now-t0)/ms),n=Math.floor(txt.length*p);el.textContent=txt.slice(0,n)+[...txt.slice(n)].map(c=>c===' '?' ':ch[Math.random()*ch.length|0]).join('');if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
  setTimeout(bate,400);setTimeout(bate,1600);setTimeout(()=>{C.classList.add('olhos');bate()},2600);
  setTimeout(()=>dec($('.l1',C),'eu te reconheço.',900),3300);
  setTimeout(()=>dec($('.l2',C),'o selo foi rompido.',900),4500);
  setTimeout(()=>{window.__porta=true;document.documentElement.classList.add('mestre');toast('Modo mestre ligado');C.classList.add('sai');setTimeout(()=>{C.remove();trilha(FAIXA[atual]||null);if(atual==='creditos')rCreditos()},900)},6800);
}
