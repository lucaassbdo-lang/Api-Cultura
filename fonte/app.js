{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('pt-BR');
const CLA=id=>CLAS.find(c=>c.id===id), CLSF=id=>CLS.find(c=>c.id===id);
const KEY='konfusao.fichas', CFG='konfusao.cfg';
let fichas=[], cfg={som:1,vol:.6,mus:1,vmus:.45};
try{fichas=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){fichas=[]}
try{cfg=Object.assign(cfg,JSON.parse(localStorage.getItem(CFG)||'{}'))}catch(e){}
document.documentElement.classList.toggle('calmo',!!cfg.calmo);
const salvar=()=>{try{const fa=fichas.find(x=>x.id===fAtual);if(fa)fa.em=Date.now();localStorage.setItem(KEY,JSON.stringify(fichas));nuvemSobe('konfusao.fichas',fichas);window.__salvaHook&&__salvaHook()}catch(e){toast('Não deu pra salvar neste navegador. Use Exportar.')}};
const salvaCfg=()=>{try{localStorage.setItem(CFG,JSON.stringify(cfg))}catch(e){}};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2200)}

/* ---------- som (Web Audio, sintetizado) ---------- */
let AC=null;
function sfx(tipo){
  if(!cfg.som||!AC)return;
  const t=AC.currentTime,g=AC.createGain();g.connect(AC.destination);
  const o=AC.createOscillator();o.connect(g);
  const v=cfg.vol*.25;
  if(tipo==='hover'){o.type='triangle';o.frequency.setValueAtTime(880,t);g.gain.setValueAtTime(v*.25,t);g.gain.exponentialRampToValueAtTime(.0001,t+.06);o.start(t);o.stop(t+.07)}
  else if(tipo==='ok'){o.type='sine';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(660,t+.12);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.35);o.start(t);o.stop(t+.36)}
  else if(tipo==='corte'){const b=AC.createBuffer(1,AC.sampleRate*.25,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;const s=AC.createBufferSource();s.buffer=b;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=1800;s.connect(f);f.connect(g);g.gain.setValueAtTime(v*1.4,t);s.start(t);o.disconnect()}
  else if(tipo==='dado'){o.type='square';o.frequency.setValueAtTime(220,t);o.frequency.setValueAtTime(330,t+.08);o.frequency.setValueAtTime(440,t+.16);g.gain.setValueAtTime(v*.4,t);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.start(t);o.stop(t+.31)}
  else if(tipo==='gongo'){o.type='sine';o.frequency.setValueAtTime(110,t);g.gain.setValueAtTime(v*1.6,t);g.gain.exponentialRampToValueAtTime(.0001,t+2.2);o.start(t);o.stop(t+2.3);const o2=AC.createOscillator();o2.type='sine';o2.frequency.value=166;o2.connect(g);o2.start(t);o2.stop(t+2.3)}
}
/* ---------- áudios gravados (efeitos e trilha) ---------- */
const BUF={},carrega=async u=>{if(BUF[u]!==undefined)return BUF[u];BUF[u]=null;try{const r=await fetch(u);if(!r.ok)throw 0;BUF[u]=await AC.decodeAudioData(await r.arrayBuffer())}catch(e){BUF[u]=null}return BUF[u]};
const SFX_ARQ={aba:['assets/sfx-aba.mp3',.55],menu:['assets/sfx-menu.mp3',.6],entra:['assets/sfx-entra.mp3',.8]};
function toca(tipo){
  if(!cfg.som||!AC)return;const [u,k]=SFX_ARQ[tipo],b=BUF[u];
  if(!b){sfx(tipo==='aba'?'hover':'corte');return}
  const ult=toca.ult||(toca.ult={});if(ult[tipo]){const o=ult[tipo];o.g.gain.setTargetAtTime(0,AC.currentTime,.02);try{o.s.stop(AC.currentTime+.1)}catch(e){}}
  const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;g.gain.value=cfg.vol*k;s.connect(g);g.connect(AC.destination);s.start();ult[tipo]={s,g};
}
const FAIXA={titulo:'titulo',fichas:'menu',ficha:'menu',compendio:'menu',config:'menu',novo:'criacao',arena:'criacao',cronica:'menu',creditos:'menu',mapa:'menu'};
const MUS={titulo:'assets/bgm-titulo.mp3',menu:'assets/bgm-menu.mp3',criacao:'assets/bgm-criacao.mp3'};
let musG=null,tocando=null;const fx={};
function volMus(){if(musG)musG.gain.setTargetAtTime(cfg.mus?cfg.vmus*.6:0,AC.currentTime,.15)}
async function trilha(nome){
  if(!AC)return;if(!musG){musG=AC.createGain();musG.connect(AC.destination);volMus()}
  if(tocando===nome)return;const antes=tocando;tocando=nome;const t=AC.currentTime;
  if(antes&&fx[antes]){const o=fx[antes];o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+.8);setTimeout(()=>{if(tocando!==antes)o.parar()},900)}
  if(!nome)return;
  let o=fx[nome];
  if(!o){
    const g=AC.createGain();g.connect(musG);
    if(nome==='menu'){ /* faixa longa: tocada por streaming, guarda a posição */
      const a=new Audio(MUS[nome]);a.loop=true;a.preload='auto';AC.createMediaElementSource(a).connect(g);
      o={g,parar:()=>a.pause(),tocar:()=>a.play().catch(()=>{})};
    }else{
      const b=await carrega(MUS[nome]);if(tocando!==nome)return;
      if(!b){const a=new Audio(MUS[nome]);a.loop=true;AC.createMediaElementSource(a).connect(g);o={g,parar:()=>{a.pause();a.currentTime=0},tocar:()=>a.play().catch(()=>{})}}
      else{let src=null;o={g,parar:()=>{try{src&&src.stop()}catch(e){}src=null},tocar:()=>{if(src)return;src=AC.createBufferSource();src.buffer=b;src.loop=true;src.connect(g);src.start()}}}
    }
    fx[nome]=o;
  }
  const t2=AC.currentTime;o.g.gain.cancelScheduledValues(t2);o.g.gain.setValueAtTime(0,t2);o.g.gain.linearRampToValueAtTime(1,t2+1.2);o.tocar();
}
document.addEventListener('visibilitychange',()=>{if(!AC)return;document.hidden?AC.suspend():AC.resume()});
document.addEventListener('pointerover',e=>{if(e.target.closest('.mItem,.aba,.ninja,.escolha,.bt'))sfx('hover')});

/* ---------- cenas ---------- */
const CENAS=['titulo','fichas','compendio','novo','ficha','config','arena','cronica','creditos','mapa'];
let atual=null;
function ir(nome,semCorte,somCorte){
  if(!CENAS.includes(nome))nome='titulo';
  if(!semCorte&&atual&&atual!==nome){const c=$('#cortina');c.classList.remove('vai');void c.offsetWidth;c.classList.add('vai');somCorte?toca(somCorte):sfx('corte')}
  trilha(FAIXA[nome]);
  setTimeout(()=>{
    $$('.cena').forEach(c=>c.hidden=c.id!==nome);
    const el=$('#'+nome);el.classList.remove('entra');void el.offsetWidth;el.classList.add('entra');el.scrollTop=0;
    atual=nome;window.menuVid&&menuVid(nome==='titulo');
    if(location.hash.slice(1)!==nome)history.replaceState(null,'','#'+nome);
    ({titulo:()=>{$('#mCont').textContent=fichas.length?fichas.length+' ninja(s)':''},fichas:rFichas2,compendio:rComp,novo:()=>{rNovo();introNovo()},ficha:rFicha,config:()=>{rConfig();rMestreCfg();rEspaco()},arena:abreArena,cronica:rCronica,creditos:rCreditos,mapa:rMapa})[nome]();
  },semCorte?0:230);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ir]');if(b){e.preventDefault();ir(b.dataset.ir,false,b.classList.contains('mItem')?'menu':b.classList.contains('voltar')?'aba':null)}});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h&&h!==atual&&$('#portao').hidden)ir(h,true)});


/* ---------- menu: a noite da Kyuubi (montagem com legenda) ---------- */
{
  const T=$('.tArte'),V=$('#tVid'),L=$('#tLeg');
  const LEG=[];
  let vivo=false,atualL=-1;
  const calmo=false;
  function escolhe(){const v=innerWidth/innerHeight<.9?'assets/hist-v.mp4':'assets/hist-h.mp4';if(!V.src.endsWith(v))V.src=v}
  /* o filme passa uma vez; depois fica a arte da Kurama com efeitos e, um tempo depois, o filme volta */
  const ARTE_MS=40000;let fase='filme',tArte=0;
  V.addEventListener('playing',()=>{T.classList.remove('arte');T.classList.add('vid');fase='filme'});
  V.addEventListener('error',()=>T.classList.remove('vid'));
  const vaiArte=()=>{fase='arte';T.classList.remove('vid');T.classList.remove('arte');void T.offsetWidth;T.classList.add('arte');clearTimeout(tArte);tArte=setTimeout(volta,ARTE_MS)};
  const volta=()=>{if($('#titulo').hidden){fase='filme';return}T.classList.remove('arte');setTimeout(()=>{V.currentTime=0;V.play().catch(()=>{})},900)};
  V.addEventListener('ended',vaiArte);
  const passo=()=>{if(!vivo)return;const t=V.currentTime,k=LEG.findIndex(l=>t>=l[0]&&t<l[1]);
    if(k!==atualL){atualL=k;if(k<0)L.classList.remove('on');else{L.classList.remove('on');setTimeout(()=>{if(atualL===k){L.textContent=LEG[k][2];L.classList.add('on')}},k===atualL?0:60)}}
    requestAnimationFrame(passo)};
  window.menuVid=on=>{if(cfg.calmo)return;if(on){escolhe();if(fase==='arte'){if(!T.classList.contains('arte'))vaiArte();return}V.play().then(()=>{if(!vivo){vivo=true;requestAnimationFrame(passo)}}).catch(()=>{})}else{vivo=false;V.pause();clearTimeout(tArte);L.classList.remove('on');atualL=-1}};
  addEventListener('resize',()=>{if(!$('#titulo').hidden){const p=!V.paused;escolhe();if(p)V.play().catch(()=>{})}});
}
/* dono do site entra como mestre */
(async()=>{try{if(typeof window.claude?.use==='function'){const u=await claude.use('user');if(u&&await u.isOwner()){window.__dono=true}}}catch(e){}})();
/* ---------- portão e céu ---------- */
$('#portao').addEventListener('click',()=>{
  try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}
  sfx('gongo');$('#portao').hidden=true;Object.values(SFX_ARQ).forEach(([u])=>carrega(u));
  const h=location.hash.slice(1);ir(CENAS.includes(h)&&h!=='ficha'?h:'titulo',true);
});
{
  const cv=$('#ceu'),cx=cv.getContext('2d');let W,H,P=[];
  const rs=()=>{W=cv.width=innerWidth*devicePixelRatio;H=cv.height=innerHeight*devicePixelRatio};rs();addEventListener('resize',rs);
  const novo=y=>({x:Math.random()*W,y:y??-20,s:(Math.random()*.8+.4)*devicePixelRatio,vy:Math.random()*.6+.35,vx:Math.random()*.6-.1,r:Math.random()*6.28,vr:(Math.random()-.5)*.04,f:Math.random()<.55,c:['#ff6a13','#d7263d','#ffb072','#8a3b16'][Math.random()*4|0]});
  for(let i=0;i<70;i++)P.push(novo(Math.random()*innerHeight*devicePixelRatio));
  const calmo=false;
  const loop=()=>{
    if(!$('#titulo').hidden){
      cx.clearRect(0,0,W,H);
      for(const p of P){
        p.y+=p.vy*p.s*1.4;p.x+=p.vx*p.s+Math.sin(p.y/60)*.4;p.r+=p.vr;
        if(p.y>H+20)Object.assign(p,novo());
        cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);
        if(p.f){cx.fillStyle=p.c;cx.globalAlpha=.75;cx.beginPath();cx.ellipse(0,0,7*p.s,3*p.s,0,0,6.28);cx.fill()}
        else{cx.fillStyle='#d8cfc0';cx.globalAlpha=.35;cx.fillRect(-1*p.s,-1*p.s,2*p.s,2*p.s)}
        cx.restore();
      }
    }
    if(!calmo)requestAnimationFrame(loop);
  };loop();
}

/* ---------- cálculos ---------- */
const tierDe=nv=>TIERS.find(t=>nv>=t[0]&&nv<=t[1])||TIERS[TIERS.length-1];
const pl=(f,n)=>Math.min(3,f.perks?.[n]||0);
function attrs(f){
  const c=CLA(f.cla)||{fx:{}},a={};
  for(const {k} of ATR)a[k]=(f.livres?.[k]||0)+(f.clsp?.[k]||0)+(c.fx[k]||0)*f.nivel;
  return a;
}
function calc(f){
  const a=attrs(f),cl=CLSF(f.cls)||{},c=CLA(f.cla)||{};
  let vida=2000+50*(f.nivel+a.con)+[0,10,20,30][pl(f,'Coração de Mamute')]*a.con;
  if(pl(f,'Coração de Mamute')===3)vida*=1.1;
  let ck=(500+100*a.cha)*(1+.1*pl(f,'Reserva Profunda'));
  if(f.cla==='uzumaki')ck*=1.5;if(f.cla==='hoshigaki')ck*=1.25;
  const res=a.con*(1+pl(f,'Pele de Ferro'));
  const soco=f.cls==='bar'?10*(a.tai+a.nin):10*a.tai+[0,2,3,4][pl(f,'Punho de Aço')]*a.tai;
  const arma=10*a.agi, jut=18*a.nin+[0,2,3,4][pl(f,'Afinidade Primordial')]*a.nin, gen=12*a.gen, cura=15*a.nin*(f.cls==='iya'?1.25:1);
  const acoes=Math.min(4,1+Math.floor(a.agi/SEQ.agi));
  // proficiência (igual ao API//CULTURA): 3 da classe + 1 a cada 50 em qualquer atributo + 1 por Rompimento.
  // Ela só compra perks dos atributos da classe. Os pontos extras do mestre compram qualquer perk.
  const alvo=[...(cl.at||[]),...(PK_GER.includes(cl.id)?['ger']:[])];
  const doStatus=ATR.reduce((s,x)=>s+Math.floor((a[x.k]||0)/50),0);
  // Mente também paga: 1 a cada 25 de Mente, só em perks Gerais e de Mente (qualquer classe).
  const pools={classe:cl.id?3:0,status:doStatus,romp:f.romp||0,mente:Math.floor((a.men||0)/25),extra:Math.max(0,+f.pkExtra||0)};
  const profTot=pools.classe+pools.status+pools.romp,total=profTot+pools.mente+pools.extra;
  const usado={};for(const ct in PKCAT)usado[ct]=0;
  const ordem=Object.entries(f.perks||{}).flatMap(([n,l])=>{const p=PK.find(x=>x[1]===n);return p?Array(Math.min(3,l)).fill(p[0]):[]});
  for(const ct of ordem)usado[ct]=(usado[ct]||0)+1;
  let profUso=0,menUso=0,extUso=0,fora=0;
  for(const ct in usado){let r=usado[ct];
    if(alvo.includes(ct)){const n=Math.min(r,profTot-profUso);profUso+=n;r-=n}
    if(r&&(ct==='ger'||ct==='men')){const n=Math.min(r,pools.mente-menUso);menUso+=n;r-=n}
    if(r){const n=Math.min(r,pools.extra-extUso);extUso+=n;r-=n}
    fora+=r}
  const pk={alvo,profTot,profUso,menTot:pools.mente,menUso,extTot:pools.extra,extUso,usado};
  const gasto=ordem.length;
  const t=tierDe(f.nivel);
  return {a,vida,ck,res,soco,arma,jut,gen,cura,acoes,prof:total,gasto,fora,pools,pk,t};
}
const livresTot=f=>(CLA(f.cla)?.livre?5:3)*f.nivel;
const clsTot=f=>CLSF(f.cls)?.pts||30;
const soma=o=>Object.values(o||{}).reduce((s,v)=>s+v,0);

/* ---------- títulos e fichas ---------- */
function rFichas(){
  const g=$('#selGrade');
  g.innerHTML=fichas.map(f=>{const c=CLA(f.cla),cl=CLSF(f.cls);const e=est(f);return `<button class="ninja${f.morto?' morto':''}" data-abre="${esc(f.id)}" aria-label="Abrir ${esc(f.nome)}" style="--c:${esc(e.cor||'#ff6a13')}">
    ${f.ret?`<img src="${esc(f.ret)}" alt="">`:`<span class="sem">${esc(e.kanji||'忍')}</span>`}${f.ret&&e.kanji?`<span class="kjC">${esc(e.kanji)}</span>`:''}${f.teste?'<span class="tTeste">TESTE</span>':''}
    <span class="nv">${f.nivel}</span>
    <span class="rot"><b>${esc(f.nome)}</b><span>${esc(c?c.n:'?')} · ${esc(cl?cl.n:'?')}${f.morto?' · caído':''}${f.dono?(cfg.perfil&&f.dono===cfg.perfil.id?' · sua':(f.donoNome?' · '+esc(f.donoNome):'')):''}</span></span></button>`}).join('')+
    `<button class="ninja novo" data-ir="novo">+ Novo ninja</button>`;
  $$('[data-abre]',g).forEach(b=>b.onclick=()=>{fAtual=b.dataset.abre;aba='status';desenrolar=true;abrindo=true;ir('ficha',false,'entra')});
  $('#selVazio').hidden=fichas.length>0;
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=[...document.querySelectorAll('.modal')].pop();if(m)m.remove()}});
function modal(html){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="caixa">${html}</div>`;document.body.append(m);m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-fecha]'))m.remove()});return m}
$('#btExport').onclick=()=>{const txt=JSON.stringify(fichas);const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">EXPORTAR FICHAS</h2><p style="color:var(--mut)">Copie o texto e guarde, ou cole no Importar de outro navegador.</p><textarea readonly>${esc(txt)}</textarea><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-cp>Copiar</button><button class="bt" data-fecha>Fechar</button></div>`);
  $('[data-cp]',m).onclick=async()=>{try{await navigator.clipboard.writeText(txt);toast('Copiado')}catch(e){$('textarea',m).select();toast('Selecionado: copie com Ctrl+C')}}};
$('#btImport').onclick=()=>{const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">IMPORTAR FICHAS</h2><p style="color:var(--mut)">Cole aqui o texto exportado. As fichas entram junto com as que já existem.</p><textarea></textarea><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-ok>Importar</button><button class="bt" data-fecha>Cancelar</button></div>`);
  $('[data-ok]',m).onclick=()=>{try{const v=JSON.parse($('textarea',m).value);const arr=Array.isArray(v)?v:[v];let n=0;for(const f of arr){if(f&&f.nome&&f.cla){f.id=f.id&&!fichas.some(x=>x.id===f.id)?f.id:'f'+Date.now()+Math.random().toString(36).slice(2,6);fichas.push(f);n++}}salvar();m.remove();rFichas2();toast(n+' ficha(s) importada(s)')}catch(e){toast('Texto inválido')}}};

/* ---------- compêndio ---------- */
let compAba='sistema',compQ='';
const ABAS=[['sistema','Sistema'],['clas','Clãs'],['classes','Classes'],['perks','Perks'],['jutsus','Jutsus'],['cond','Condições'],['alem','Além do Limite']];
function rComp(){
  $('#compAbas').innerHTML=ABAS.map(([k,n])=>`<button class="aba${k===compAba?' on':''}" data-ca="${k}">${n}</button>`).join('');
  $$('[data-ca]').forEach(b=>b.onclick=()=>{compAba=b.dataset.ca;toca('aba');rComp()});
  const q=compQ.toLowerCase(),has=(...t)=>!q||t.join(' ').toLowerCase().includes(q);
  const B=$('#compCorpo');let h='';
  if(compAba==='sistema'){
    h=`<div class="bloco"><h2>O dado</h2><p>Tudo é <b>d20 + bônus fixos</b>: +1 pro dono do turno, +2 da classe no tipo de teste dela e os perks. <b>O atributo não soma no dado</b>, ele pesa no dano, na vida e no chakra. O teto de bônus é <b>+5</b>.</p></div>
    <div class="bloco"><h2>Pontos</h2><p><b>3 livres por nível</b> · <b>+2 fixos de clã por nível</b> · <b>30 pontos da classe</b> na criação (Baransu: 40 em qualquer atributo) · Sem clã: 5 livres por nível. Nenhum atributo fica negativo.</p></div>
    <div class="bloco"><h2>Fórmulas</h2><div class="scroll"><table><tr><th>O quê</th><th>Fórmula</th></tr>
    <tr><td>Vida</td><td>2.000 + 50 × (nível + Constituição)</td></tr><tr><td>Chakra</td><td>500 + 100 × Chakra</td></tr><tr><td>Soco</td><td>10 × Taijutsu</td></tr><tr><td>Arma</td><td>10 × Agilidade</td></tr><tr><td>Jutsu</td><td>18 × Ninjutsu × rank</td></tr><tr><td>Genjutsu</td><td>12 × Genjutsu × rank (mental)</td></tr><tr><td>Cura</td><td>15 × Ninjutsu × rank</td></tr><tr><td>Resistência</td><td>Constituição, até metade do golpe</td></tr><tr><td>Ações</td><td>1 + 1 a cada 50 de Agilidade (máx. 4), −2 acumulado por ação extra</td></tr></table></div></div>
    <div class="bloco"><h2>Ranks</h2><div class="scroll"><table><tr><th>Rank</th><th class="n">×</th><th class="n">Chakra</th><th>Acesso</th></tr>${Object.entries(RK).map(([r,v])=>`<tr><td>${r}</td><td class="n">${String(v[0]).replace('.',',')}</td><td class="n">${fmt(v[1])}</td><td>${v[2]}</td></tr>`).join('')}</table></div><p>A e S pedem 2 ações. Técnica física usa o mesmo multiplicador e custa metade do chakra.</p></div>
    <div class="bloco"><h2>Combate</h2><p><b>Ordem por lado:</b> quem puxou a briga age primeiro; o chefe tem turnos intercalados. <b>Sequência:</b> se uma ação falha, a sequência quebra e o turno passa. Fora do turno, só defesa ou contra-ataque.</p><p><b>Esquiva</b>: venceu, não toma nada. <b>Bloqueio</b>: sempre toma algo, resistência dobra, e se vencer quebra a sequência inimiga. <b>Kawarimi</b>: como esquiva, gasta chakra e reposiciona. <b>Contra-jutsu</b>: choque de técnicas. Empate é raspão (metade).</p><p><b>Queda:</b> ao zerar, d20 contra uma DT que sobe +1 a cada nova queda (teto 20).</p></div>
    <div class="bloco"><h2>Progressão</h2><div class="scroll"><table><tr><th>Tier</th><th>Níveis</th></tr>${TIERS.map(t=>`<tr><td>${t[2]}</td><td>${t[0]}–${t[1]}</td></tr>`).join('')}</table></div><p>Nível é recompensa do mestre. No teto do tier (25, 45, 65, 80) só sobe com <b>Rompimento</b>. Maestria: Iniciante → Intermediário (treino) → Avançado e ocultos (Rompimento). Sozinho ×1, pergaminho ×1,5, mestre ×2 de aprendizagem.</p></div>
    <div class="bloco"><h2>Atributos</h2><div class="lista">${ATR.map(x=>`<div class="linha"><b>${x.n}</b><span>${x.d}</span></div>`).join('')}</div></div>`;
  }else if(compAba==='clas'){
    h=`<div class="gCls">${CLAS.filter(c=>has(c.n,c.t,c.p.flat().join(' '),c.h||'')).map(cartaCla2).join('')}</div>`;
  }else if(compAba==='classes'){
    h=`<div class="gCls">${CLS.filter(c=>has(c.n,c.f,c.as.join(' '),c.hb.join(' '))).map(c=>cartaCls(c)).join('')}</div>`;
  }else if(compAba==='perks'){
    h=Object.entries(PKCAT).map(([k,n])=>{const l=PK.filter(p=>p[0]===k&&has(...p));return l.length?`<div class="bloco"><h2>${n}</h2><div class="lista">${l.map(p=>`<div class="linha niv"><b>${esc(p[1])}</b><span data-n="I">${esc(p[2])}</span><span data-n="II">${esc(p[3])}</span><span data-n="III">${esc(p[4])}</span></div>`).join('')}</div></div>`:''}).join('');
  }else if(compAba==='jutsus'){
    h=jutsusHTML(has);
  }else if(compAba==='cond'){
    h=`<div class="bloco"><h2>Condições</h2><div class="scroll"><table><tr><th>Condição</th><th>Efeito</th><th>Como sai</th></tr>${COND.filter(c=>has(...c)).map(c=>`<tr><td><b>${c[0]}</b></td><td>${c[1]}</td><td>${c[2]}</td></tr>`).join('')}</table></div></div>`;
  }else{
    h=`<div class="bloco"><h2>Estágios</h2><p>Todo poder é um modo que se liga: custa 1 ação, dura 3 a 5 turnos, rola Controle a cada turno e deixa Exausto no fim.</p><div class="scroll"><table><tr><th>Estágio</th><th>Dano</th><th>Escudo</th><th>Extra</th><th class="n">DT</th></tr>${ESTAGIO.map(e=>`<tr><td>${e[0]}</td><td>${e[1]}</td><td>${e[2]}</td><td>${e[3]}</td><td class="n">${e[4]}</td></tr>`).join('')}</table></div></div><div class="lista">${alemLinhas().filter(a=>has(...a)).map(a=>`<div class="linha"><b>${a[0]}<br><span class="tag r">${a[1]}</span></b><span>${a[2]}</span></div>`).join('')}</div>`;
  }
  B.innerHTML=h||'<p style="color:var(--mut)">Nada encontrado.</p>';
  $$('[data-vcla]',B).forEach(el=>{const v=()=>{sfx('ok');detalheCla(el.dataset.vcla)};el.onclick=v;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();v()}}});
  $$('[data-vcls]',B).forEach(el=>{const v=()=>{sfx('ok');detalheCls(el.dataset.vcls)};el.onclick=v;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();v()}}});
}
$('#compBusca').addEventListener('input',e=>{compQ=e.target.value;rComp()});
const fxTxt=c=>c.livre?'5 livres por nível':Object.entries(c.fx).map(([k,v])=>`+${v} ${AN[k]}`).join(', ')+' por nível';
function cartaCla(c){return `<div class="carta">${c.u?'<span class="selo">ÚNICO</span>':''}<h3>${c.n}</h3><p class="frase">${esc(c.t)}</p><p><span class="tag">${fxTxt(c)}</span></p>${c.p.map(p=>`<p><b>${p[0]}:</b> ${p[1]}</p>`).join('')}${c.h?`<p><b>Hiden:</b> ${c.h}</p>`:''}${c.w?`<p><span class="tag r">Peso</span> ${c.w}</p>`:''}</div>`}
function cartaCls(c,sel){const u=CLS_UI[c.id]||['忍',''];return `<div class="cCls${sel===c.id?' on':''}" ${sel!==undefined?`data-cls="${c.id}"`:`data-vcls="${c.id}"`} tabindex="0" role="button"${sel!==undefined?` aria-pressed="${sel===c.id}"`:''}>
  <i class="kj" aria-hidden="true">${u[0]}</i><h3>${c.n}</h3><p>${u[1]}</p>
  <div class="ats">${c.id==='bar'?'<span>Qualquer</span>':c.at.map(k=>`<span>${k.toUpperCase()}</span>`).join('')}</div>
  ${sel!==undefined?`<button class="info" data-vcls="${c.id}" aria-label="Detalhes de ${c.n}">Detalhes</button>`:''}</div>`}
function passos(t){const p=t.split(/(Iniciante:|Intermediário:|Avançado:)/);if(p.length<4)return `<p>${t}</p>`;let o='';for(let i=1;i<p.length;i+=2)o+=`<li><b>${p[i].slice(0,-1)}</b><span>${p[i+1].trim()}</span></li>`;return (p[0].trim()?`<p>${p[0].trim()}</p>`:'')+`<ol class="degraus">${o}</ol>`}
function detalheCls(id,escolher){const c=CLSF(id),u=CLS_UI[id]||['忍',''];
  const m=modal(`<div class="dCls"><button class="fecha" data-fecha aria-label="Fechar">✕</button>
  <header><i class="kj" aria-hidden="true">${u[0]}</i><div><h2>${c.n}</h2><p class="frase">${esc(c.f)}</p></div></header>
  <p class="papel">${u[1]}</p>
  <div class="ats grande">${c.id==='bar'?'<span>40 pts em qualquer atributo</span>':`<span>${c.pts||30} pts</span>`+c.at.map(k=>`<span>${AN[k]}</span>`).join('')}<span class="b">${c.dado}</span></div>
  <section><h4>Assinatura · ${c.as[0]}</h4>${passos(c.as[1])}</section>
  <section><h4>Habilidade · ${c.hb[0]}</h4><p>${c.hb[1]}</p></section>
  <section class="fraca"><h4>Fraqueza · ${c.fr[0]}</h4><p>${c.fr[1]}</p></section>
  <details><summary>Evolução e variantes</summary><p><b>Evolução (Chunin):</b> ${c.ev}</p><p><b>Variantes (Jounin):</b> ${c.va}</p></details>
  ${escolher?`<button class="bt pri" data-esc style="width:100%;margin-top:14px">Escolher ${c.n}</button>`:''}</div>`);
  m.classList.add('folha');const e=$('[data-esc]',m);if(e)e.onclick=()=>{m.remove();escolher()};return m}

/* ---------- criação ---------- */
const PASSOS=['Identidade','Clã','Classe','Nível','Pontos','Jutsus','Fim'];
let rasc=null,passo=0;
const novaF=()=>({id:'f'+Date.now().toString(36),nome:'',idade:'',vila:'Konoha',ret:'',cla:'',cls:'',nivel:null,patente:'Genin',afin:'',livres:{},clsp:{},perks:{},jutsus:[],romp:0,vidaAt:null,ckAt:null,inv:'',hist:'',parc:'',alem:'',morto:false});
const unicoOcupado=(id,eu)=>fichas.some(f=>f.cla===id&&!f.morto&&f.id!==eu);
function rNovo(){
  if(!rasc){rasc=novaF();passo=0}
  $('#trilha').innerHTML=PASSOS.map((p,i)=>`<span class="${i===passo?'on':i<passo?'ok':''}">${i+1}. ${p}</span>`).join('');
  const C=$('#passo');const f=rasc;let h='';
  if(passo===0){h=`<h2>Quem é você?</h2><p>O básico do personagem. O retrato é opcional e fica só neste navegador.</p>
    <div class="campos"><div class="campo"><label for="nNome">Nome</label><input id="nNome" value="${esc(f.nome)}" autocomplete="off"></div>
    <div class="campo"><label for="nIdade">Idade</label><input id="nIdade" value="${esc(f.idade)}" inputmode="numeric"></div>
    <div class="campo"><label for="nVila">Vila</label><select id="nVila">${['Konoha','Suna','Kiri','Kumo','Iwa','Sem vila'].map(v=>`<option${v===f.vila?' selected':''}>${v}</option>`).join('')}</select></div>
    <div class="campo"><label for="nRet">Retrato</label><input id="nRet" type="file" accept="image/*"></div></div>
    ${f.ret?`<img src="${esc(f.ret)}" alt="Retrato" style="width:120px;aspect-ratio:3/4;object-fit:cover;border:2px solid var(--ora)">`:''}`}
  else if(passo===1){h=`<h2>Escolha o clã</h2><p>O clã dá <b>+2 fixos por nível</b> e 2 passivas. Clã único: só um player pode ter.</p><div class="grade">${CLAS.map(c=>{const tv=c.u&&unicoOcupado(c.id,f.id);return `<div class="carta escolha${f.cla===c.id?' on':''}${tv?' trava':''}" data-cla="${c.id}" tabindex="0" role="button" aria-pressed="${f.cla===c.id}">${c.u?`<span class="selo">${tv?'OCUPADO':'ÚNICO'}</span>`:''}<h3>${c.n}</h3><p class="frase">${esc(c.t)}</p><p><span class="tag">${fxTxt(c)}</span></p>${c.p.map(p=>`<p><b>${p[0]}</b></p>`).join('')}</div>`}).join('')}</div>${ramoPick(f)}`}
  else if(passo===2){h=`<h2>Escolha a classe</h2><p>A classe dá <b>30 pontos</b> nos atributos dela e <b>+2 no dado</b> do tipo dela. Toque em Detalhes pra ver tudo.</p><div class="gCls">${CLS.map(c=>cartaCls(c,f.cls||'')).join('')}</div>`}
  else if(passo===3){const r=rolaEstado(f),A=r.af,cont=afBase(f),pc=proxChance(f);
    h=`<h2>Nível e afinidade</h2><p>Tudo aqui é no dado. O mestre ainda pode ajustar depois, na ficha.</p>
    <div class="rolaBox"><h3>Nível <small>1d${ROLA.nvLados} · ${ROLA.nvTent} tentativas · vale a última</small></h3>
      <div class="rolaLinha"><span class="dado" id="dNv">${f.nivel??'?'}</span><div class="rolaCol">
      <button class="bt pri" id="rolaNv"${r.nv.length>=ROLA.nvTent?' disabled':''}>${r.nv.length?'Rolar de novo':'Rolar 1d'+ROLA.nvLados} (${ROLA.nvTent-r.nv.length} restante${ROLA.nvTent-r.nv.length===1?'':'s'})</button>
      <div class="hist">${r.nv.map((v,i)=>`<span class="${i===r.nv.length-1?'on':''}">${v}</span>`).join('')||'<em>Nenhuma rolagem ainda</em>'}</div>
      ${f.nivel!=null?`<small>Tier: <b>${tierDe(f.nivel)[2]}</b></small>`:''}</div></div></div>
    <div class="rolaBox"><h3>Afinidades <small>quantos elementos e quais</small></h3>
      <div class="rolaRegra">${afRegra(f)}</div>
      <div class="hist chances">${Array.from({length:cont.g},(_, i)=>`<span class="ok">${i+2}º garantido</span>`).join('')}${A.ch.map(c=>`<span class="${c.ok?'ok':'no'}">${c.alvo}º · ${c.pct}% · tirou ${c.d} ${c.ok?'✓':'✗'}</span>`).join('')}</div>
      ${!A.fim?`<button class="bt pri" id="rolaCh">Rolar chance do ${A.n+1}º elemento (${pc}%)</button>`:`<p class="rolaRes">Você tem <b>${A.n} elemento${A.n>1?'s':''}</b>${A.n===4?' · <b class="quadra">Quadra elemental</b>':''}.</p>`}
      ${A.fim?`<div class="rolaLinha els">
        ${f.cla==='semcla'&&A.n<4?`<label class="campo" style="min-width:160px"><span>Seu elemento (livre)</span><select id="afLivre"${A.giros?' disabled':''}><option value="">Escolha</option>${ROLA.els.map(e=>`<option${A.livre===e?' selected':''}>${e}</option>`).join('')}</select></label>`:''}
        <div class="elsRes">${A.els.length?A.els.map(e=>`<span class="el el-${e.toLowerCase()}">${e}${afTravados(f).flat().includes(e)&&!(f.cla==='senju')?' <i title="Do clã">🔒</i>':''}</span>`).join(''):Array.from({length:A.n},()=>'<span class="el vazio">?</span>').join('')}</div>
        ${A.n===4?(A.els.length?'':`<button class="bt pri" id="rolaEl">Revelar os 4</button>`):`<button class="bt pri" id="rolaEl"${A.giros>=2?' disabled':''}>${A.giros?'Trocar (1 giro de sobra)':'Girar elementos'} (${2-A.giros} restante${2-A.giros===1?'':'s'})</button>`}
      </div>`:''}
    </div>`}
  else if(passo===4){h=`<h2>Distribua os pontos</h2><p>Os fixos do clã já entram sozinhos. Você distribui os livres em qualquer atributo e os da classe nos atributos dela.</p>${distHTML(f)}`}
  else if(passo===5){h=jutsusIniHTML(f)}
  else{const k=calc(f),c=CLA(f.cla),cl=CLSF(f.cls),fl=livresTot(f)-soma(f.livres),fc=clsTot(f)-soma(f.clsp);
    h=`<h2>${esc(f.nome)||'Sem nome'}</h2><p>${c?c.n:'?'} · ${cl?cl.n:'?'} · nível ${f.nivel} (${k.t[2]}) · afinidade ${esc(f.afin||'—')}</p>
    ${fl||fc?`<div class="aviso">Ainda sobram ${fl} livres e ${fc} da classe. Dá pra terminar e distribuir depois na ficha.</div>`:'<div class="okk">Pontos distribuídos.</div>'}
    <div class="stats">${statsHTML(k)}</div><p>Os jutsus iniciais já entram na ficha. Perks e o resto você monta lá.</p>`}
  C.innerHTML=h;
  $('#navSt').textContent=passo===4?`Livres: ${livresTot(f)-soma(f.livres)} · Classe: ${clsTot(f)-soma(f.clsp)}`:'';
  $('#pAnt').disabled=passo===0;$('#pProx').textContent=passo===6?'Criar ninja':'Próximo';
  bindNovo();window.narraNovo&&narraNovo(passo,rasc);
}

/* ---------- jutsus iniciais e jutsu extra (criação) ---------- */
const jtInfo=n=>JT.find(j=>j[1]===n);
const jtTag=n=>{const d=jtInfo(n);return d?d[2]:'?'};
function iniVagas(f){const e=INI_ESC[f.cla]||{};return [...Array(e.D||0).fill('D'),...Array(e.C||0).fill('C')]}
function iniOpcoes(f,rank,ja){const fixos=INI[f.cla]||[];return JT.filter(j=>!j[4]&&j[2]===rank&&j[1]!=='Kawarimi'&&!fixos.includes(j[1])&&!ja.includes(j[1]))}
function iniFalta(f){const x=f._jx||{};const v=iniVagas(f);if(v.some((_,i)=>!(x.esc||[])[i]))return 'Escolha os jutsus iniciais do seu clã';return ''}
function montaJutsus(f){const x=f._jx||{};const out=jtIniciais(f.cla);
  (x.esc||[]).forEach(n=>{if(n&&!out.some(j=>j.n===n))out.push({n,m:'Iniciante',a:0,ma:0,ini:1})});
  if(x.ext&&!out.some(j=>j.n===x.ext))out.push({n:x.ext,m:'Iniciante',a:0,ma:0,ext:1});return out}
function jutsusIniHTML(f){
  const x=f._jx=f._jx||{esc:[],ext:''},c=CLA(f.cla),fixos=INI[f.cla]||[],vagas=iniVagas(f);
  const linha=n=>{const d=jtInfo(n);return `<div class="linha"><b>${esc(n)} <span class="tag">${d?d[2]:'?'}</span></b><span>${esc(d?d[3]:'')}</span></div>`};
  const escolhidos=(x.esc||[]).filter(Boolean);
  const selVaga=(r,i)=>{const ja=[...escolhidos.filter((_,k)=>k!==i),x.ext].filter(Boolean);return `<div class="campo"><label for="iE${i}">Jutsu rank ${r}</label><select id="iE${i}" data-ie="${i}"><option value="">Escolha</option>${iniOpcoes(f,r,ja).map(j=>`<option value="${esc(j[1])}"${(x.esc||[])[i]===j[1]?' selected':''}>${esc(j[1])} — ${esc(j[3])}</option>`).join('')}</select></div>`};
  const jaTem=[...fixos,...escolhidos];
  const extraOp=['D','C'].map(r=>`<optgroup label="Rank ${r}">${jtExtra().filter(j=>j[2]===r&&!jaTem.includes(j[1])).map(j=>`<option value="${esc(j[1])}"${x.ext===j[1]?' selected':''}>${esc(j[1])} — ${esc(j[3])}</option>`).join('')}</optgroup>`).join('');
  return `<h2>Jutsus iniciais</h2><p>${c?esc(c.n):'Seu clã'} já começa com estes jutsus no <b>Iniciante</b>. Todo ninja também tem o Kawarimi, que é regra de combate.</p>
    <div class="lista">${fixos.length?fixos.map(linha).join(''):'<p class="trv">Este clã não tem jutsu fixo. Escolha abaixo.</p>'}</div>
    ${vagas.length?`<div class="bloco"><h2>Sua escolha</h2><p>${f.cla==='semcla'?'Sem clã: 2 jutsus de rank D e 1 de rank C, à sua escolha.':'Mais 1 jutsu de rank C. No caso do Sarutobi, de preferência do seu segundo elemento.'}</p><div class="campos">${vagas.map((r,i)=>selVaga(r,i)).join('')}</div></div>`:''}
    <div class="bloco"><h2>Jutsu extra <small>opcional</small></h2><p>Toda ficha pode pegar 1 jutsu de rank D ou C, de qualquer tipo ou elemento, pra complementar. Jutsu de clã fica de fora.</p>
    <div class="campo"><label for="iX">Jutsu extra</label><select id="iX"><option value="">Nenhum por enquanto</option>${extraOp}</select></div></div>`}
function bindIni(C,f){
  const x=f._jx=f._jx||{esc:[],ext:''};
  $$('[data-ie]',C).forEach(s=>s.onchange=()=>{x.esc=x.esc||[];x.esc[+s.dataset.ie]=s.value;if(x.ext&&x.esc.includes(x.ext))x.ext='';sfx('ok');rNovo()});
  const ex=$('#iX',C);if(ex)ex.onchange=()=>{x.ext=ex.value;sfx('ok');rNovo()};
}
function distHTML(f){
  const c=CLA(f.cla)||{fx:{}},cl=CLSF(f.cls)||{at:[]},a=attrs(f),fl=livresTot(f)-soma(f.livres),fc=clsTot(f)-soma(f.clsp);
  return `<div class="bolsos"><div class="bolso"><b>${fl}</b>livres de ${livresTot(f)}</div><div class="bolso cl"><b>${fc}</b>da classe de ${clsTot(f)}</div></div><div class="dist">${ATR.map(x=>{const pode=cl.id==='bar'||cl.at.includes(x.k);return `<div class="dl"><div><b>${x.n}</b><small>${x.d}</small></div>
  <div class="fx" style="text-align:center"><span style="font:400 18px var(--disp);color:var(--dim)">${(c.fx[x.k]||0)*f.nivel}</span><em style="display:block;font-style:normal;font-size:12px;color:var(--dim)">clã</em></div>
  <div class="num"><button data-d="clsp" data-k="${x.k}" data-v="-1" ${pode&&podeTirar(f,'clsp',x.k)&&(f.clsp[x.k]||0)>0?'':'disabled'} aria-label="Menos ${x.n} da classe">−</button><div><output>${f.clsp[x.k]||0}</output><em>classe</em></div><button data-d="clsp" data-k="${x.k}" data-v="1" ${pode&&fc>0?'':'disabled'} aria-label="Mais ${x.n} da classe">+</button></div>
  <div class="num"><button data-d="livres" data-k="${x.k}" data-v="-1" ${podeTirar(f,'livres',x.k)&&(f.livres[x.k]||0)>0?'':'disabled'} aria-label="Menos ${x.n} livre">−</button><div><output>${f.livres[x.k]||0}</output><em>livres</em></div><button data-d="livres" data-k="${x.k}" data-v="1" ${fl>0?'':'disabled'} aria-label="Mais ${x.n} livre">+</button></div>
  <span class="tot">${a[x.k]}</span></div>`}).join('')}</div>`;
}
function bindDist(root,f,depois){
  $$('[data-d]',root).forEach(b=>b.onclick=()=>{const d=b.dataset.d,k=b.dataset.k,v=+b.dataset.v;if(v<0&&f.trava&&!podeTirar(f,d,k))return toast('Ponto travado. Peça redistribuição ao mestre.');if(v<0&&!(f[d][k]>0))return;if(f.trava)regPonto(f,d,k,v);f[d][k]=Math.max(0,(f[d][k]||0)+v);if(!f[d][k])delete f[d][k];sfx('hover');depois()});
}
function bindNovo(){
  const f=rasc,C=$('#passo');
  if(passo===0){
    $('#nNome').oninput=e=>f.nome=e.target.value;$('#nIdade').oninput=e=>f.idade=e.target.value;$('#nVila').onchange=e=>f.vila=e.target.value;
    $('#nRet').onchange=e=>lerRetrato(e.target.files[0],u=>{f.ret=u;rNovo()});
  }
  $$('[data-ramo]',C).forEach(el=>{el.onclick=()=>{f.ramo=el.dataset.ramo;sfx('ok');rNovo()}});
  $$('[data-cla]',C).forEach(el=>{const go=()=>{if(el.classList.contains('trava'))return toast('Esse clã único já tem dono');if(f.cla!==el.dataset.cla)f.ramo='';f.cla=el.dataset.cla;sfx('ok');rNovo()};el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
  $$('[data-cls]',C).forEach(el=>{const go=()=>{if(f.cls!==el.dataset.cls)f.clsp={};f.cls=el.dataset.cls;sfx('ok');rNovo()};el.onclick=e=>{if(e.target.closest('.info')){e.stopPropagation();sfx('ok');detalheCls(el.dataset.cls,go);return}go()};el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
  if(passo===5)bindIni(C,f);
  if(passo===3){
    const r=rolaEstado(f),A=r.af,gira=id=>{const d=$(id);if(d){d.classList.remove('gira');void d.offsetWidth;d.classList.add('gira')}};
    $('#rolaNv').onclick=()=>{if(r.nv.length>=ROLA.nvTent)return;const v=1+Math.floor(Math.random()*ROLA.nvLados);r.nv.push(v);f.nivel=v;ajustaLivres(f);sfx('dado');rNovo();gira('#dNv')};
    const ch=$('#rolaCh');if(ch)ch.onclick=()=>{const pct=proxChance(f),d=1+Math.floor(Math.random()*100),ok=d<=pct;A.ch.push({alvo:A.n+1,pct,d,ok});sfx('dado');if(ok){A.n++;if(A.n>=4)A.fim=true;toast(`Saiu! ${A.n}º elemento liberado`)}else{A.fim=true}rNovo()};
    const lv=$('#afLivre');if(lv)lv.onchange=e=>{A.livre=e.target.value};
    const re=$('#rolaEl');if(re)re.onclick=()=>{if(f.cla==='semcla'&&A.n<4&&!A.livre)return toast('Escolha seu elemento livre primeiro');A.els=sorteiaEls(f);A.giros++;f.afin=A.els.join(' · ');sfx('dado');rNovo()};
  }
  if(passo===4)bindDist(C,f,rNovo);
}

/* ===== rolagem de nível e afinidades ===== */
function rolaEstado(f){
  if(!f._r)f._r={nv:[],af:null};
  const chave=f.cla+'|'+f.cls;
  if(!f._r.af||f._r.af.chave!==chave){const b=afBase(f);f._r.af={chave,n:b.n,ch:[],fim:b.n>=4,els:[],giros:0,livre:''};f.afin=''}
  return f._r;
}
function afBase(f){const g=(ROLA.garante[f.cla]||0)+(ROLA.garante['cls_'+f.cls]||0);return {g,n:Math.min(4,1+g)}}
function proxChance(f){const A=f._r.af,i=A.n-1;return ROLA.chance[i]+(ROLA.nat.includes(f.cla)?ROLA.natBonus[i]:0)}
function afTravados(f){return ROLA.trava[f.cla]||[]}
function sorteiaEls(f){
  const A=f._r.af,out=[];
  for(const op of afTravados(f)){const livres=op.filter(e=>!out.includes(e));if(livres.length&&out.length<A.n)out.push(livres[Math.floor(Math.random()*livres.length)])}
  if(f.cla==='semcla'&&A.livre&&!out.includes(A.livre))out.push(A.livre);
  const resto=ROLA.els.filter(e=>!out.includes(e)).sort(()=>Math.random()-.5);
  while(out.length<A.n)out.push(resto.shift());
  return out;
}
function afRegra(f){
  const b=afBase(f),nat=ROLA.nat.includes(f.cla),t=afTravados(f);
  const pcs=ROLA.chance.map((p,i)=>p+(nat?ROLA.natBonus[i]:0));
  let x=`Começa com <b>${b.n}</b> elemento${b.n>1?'s':''}${b.g?' (garantido pelo '+[ROLA.garante[f.cla]?'clã':'',ROLA.garante['cls_'+f.cls]?'classe Ninjutsu':''].filter(Boolean).join(' e ')+')':''}. Cada acerto no d100 libera o próximo: 2º ${pcs[0]}% · 3º ${pcs[1]}% · 4º ${pcs[2]}%. Errou, para ali.`;
  if(nat)x+=` <b>${CLA(f.cla).n}</b> tem afinidade natural: chances maiores.`;
  if(t.length)x+=` Já vem com ${t.map(o=>o.join(' ou ')).join(' e ')}.`;
  if(f.cla==='semcla')x+=' Sem clã: você escolhe 1 elemento, o resto é sorteado.';
  x+=' Elementos não repetem. Com 4, revela tudo de uma vez. Com menos, 1 giro sorteia todos e sobra 1 pra trocar.';
  return x;
}
function ajustaLivres(f){let sobra=soma(f.livres)-livresTot(f);for(const k of Object.keys(f.livres).reverse()){if(sobra<=0)break;const t=Math.min(sobra,f.livres[k]);f.livres[k]-=t;sobra-=t;if(!f.livres[k])delete f.livres[k]}}
function lerRetrato(file,cb){
  if(!file)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const W=360,H=480,cv=document.createElement('canvas');cv.width=W;cv.height=H;const s=Math.max(W/im.width,H/im.height),w=im.width*s,h=im.height*s;cv.getContext('2d').drawImage(im,(W-w)/2,(H-h)/2*0.4,w,h);cb(cv.toDataURL('image/jpeg',.82))};im.src=r.result};r.readAsDataURL(file);
}
$('#pAnt').onclick=()=>{if(passo>0){passo--;toca('aba');rNovo()}};
$('#pProx').onclick=()=>{
  const f=rasc;
  if(passo===0&&!f.nome.trim())return toast('Dê um nome ao ninja');
  if(passo===1&&!f.cla)return toast('Escolha um clã');if(passo===1&&CLA(f.cla)?.ramos&&!f.ramo)return toast('Escolha a casa do clã');
  if(passo===2&&!f.cls)return toast('Escolha uma classe');
  if(passo===3){if(f.nivel==null)return toast('Role o nível');const A=rolaEstado(f).af;if(!A.fim)return toast('Termine as chances de elemento');if(!A.els.length)return toast('Gire os elementos')}
  if(passo===5){const falta=iniFalta(f);if(falta)return toast(falta)}
  if(passo<6){passo++;sfx('ok');rNovo();$('#novo').scrollTop=0;return}
  f.jutsus=montaJutsus(f);delete f._jx;
  f.vidaAt=null;f.ckAt=null;delete f._r;travar(f);f.hp=[];{const eu=cfg.perfil;if(eu&&!ehMestre()){f.dono=eu.id;f.donoNome=eu.apelido}}fichas.push(f);salvar();sfx('gongo');fAtual=f.id;rasc=null;aba='status';ir('ficha');toast('Ninja registrado');
};
$('#pCancel').onclick=()=>{rasc=null;ir('titulo')};

/* ---------- ficha ---------- */
let fAtual=null,aba='status',abrindo=false;
const ABF=[['status','Status'],['pontos','Pontos'],['jutsus','Jutsus'],['perks','Perks'],['parc','Parceiros'],['alem','Além do Limite'],['dj','Doujutsu'],['inv','Inventário'],['diario','Diário'],['estilo','Estilo'],['cartao','Cartão']];
function statsHTML(k){return `<div class="stat r"><small>Vida</small><b>${fmt(k.vida)}</b></div><div class="stat b"><small>Chakra</small><b>${fmt(k.ck)}</b></div><div class="stat o"><small>Soco</small><b>${fmt(k.soco)}</b></div><div class="stat o"><small>Arma</small><b>${fmt(k.arma)}</b></div><div class="stat b"><small>Jutsu (rank C)</small><b>${fmt(k.jut)}</b><span>× rank</span></div><div class="stat"><small>Genjutsu (C)</small><b>${fmt(k.gen)}</b></div><div class="stat"><small>Cura (C)</small><b>${fmt(k.cura)}</b></div><div class="stat"><small>Resistência</small><b>${fmt(k.res)}</b><span>até metade do golpe</span></div><div class="stat"><small>Ações</small><b>${k.acoes}</b></div><div class="stat"><small>Proficiência</small><b>${k.gasto}/${k.prof}</b></div>`}
function rFicha(){
  const f=fichas.find(x=>x.id===fAtual);if(!f)return ir('fichas');
  const k=calc(f),c=CLA(f.cla)||{n:'?'},cl=CLSF(f.cls)||{n:'?',at:[]};
  if(f.vidaAt==null)f.vidaAt=Math.round(k.vida);if(f.ckAt==null)f.ckAt=Math.round(k.ck);
  const teto=[25,45,65,80].find(x=>f.nivel===x);
  $('#fichaCab').innerHTML=`<div class="ret">${f.ret?`<img src="${esc(f.ret)}" alt="">`:esc(est(f).kanji||'忍')}<label>Trocar<input type="file" accept="image/*" hidden id="fRet"></label></div>
  <div class="fInfo"><span class="sub2">${esc(c.n)} · ${esc(cl.n)} · ${esc(f.vila)}</span><h1 class="placa">${esc(f.nome)}</h1>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><span class="tag">Nível ${f.nivel} · ${k.t[2]}</span><span class="tag b">${esc(f.patente)}</span>${f.afin?`<span class="tag">${esc(f.afin)}</span>`:''}${teto?'<span class="tag r">Teto do tier: precisa de Rompimento</span>':''}</div></div>
  <div class="barras"><div class="barra"><span>Vida</span><span class="tr"><i style="width:${Math.max(0,Math.min(100,f.vidaAt/k.vida*100))}%"></i></span><span class="v"><input id="vAt" type="number" value="${f.vidaAt}" aria-label="Vida atual"> / ${fmt(k.vida)}</span></div>
  <div class="barra ck"><span>Chakra</span><span class="tr"><i style="width:${Math.max(0,Math.min(100,f.ckAt/k.ck*100))}%"></i></span><span class="v"><input id="cAt" type="number" value="${f.ckAt}" aria-label="Chakra atual"> / ${fmt(k.ck)}</span></div></div>`;
  $('#fRet').onchange=e=>lerRetrato(e.target.files[0],u=>{f.ret=u;salvar();rFicha()});
  $('#vAt').onchange=e=>{f.vidaAt=+e.target.value;salvar();rFicha()};$('#cAt').onchange=e=>{f.ckAt=+e.target.value;salvar();rFicha()};
  $('#fichaAbas').innerHTML=ABF.filter(([a])=>a!=='dj'||djTem(f)).map(([a,n])=>`<button class="aba${a===aba?' on':''}" data-fa="${a}">${n}</button>`).join('');
  $$('[data-fa]').forEach(b=>b.onclick=()=>{if(aba===b.dataset.fa)return;aba=b.dataset.fa;toca('aba');desenrolar=true;rFicha()});
  const B=$('#fichaCorpo');let h='';
  if(aba==='status'){
    h=`<div class="radarBox">${radar(k.a)}<div class="attrs" style="margin:0">${ATR.map(x=>`<div class="attr"><small>${x.n}</small><b>${k.a[x.k]}</b><span>${k.a[x.k]>=50?'+'+Math.floor(k.a[x.k]/50)+' prof. ':''}</span></div>`).join('')}</div></div><div class="stats">${statsHTML(k)}</div>
    <div class="bloco"><h2>Dados pra rolar</h2><p>Copie a linha no Discord. O bônus já respeita o teto de +5, e o resultado nunca fica abaixo de 0.</p><div class="lista">${dados(f,cl,k.acoes).map(d=>`<div class="linha"><b>${d[0]}</b><span><code>d20${d[1]>=0?'+':''}${d[1]}</code> ${d[2]}</span></div>`).join('')}</div></div>
    <div class="bloco"><h2>Jutsu por rank</h2><div class="scroll"><table><tr><th>Rank</th><th class="n">Ninjutsu</th><th class="n">Genjutsu</th><th class="n">Físico</th><th class="n">Custo</th></tr>${Object.entries(RK).map(([r,v])=>`<tr><td>${r}</td><td class="n">${fmt(k.jut*v[0])}</td><td class="n">${fmt(k.gen*v[0])}</td><td class="n">${fmt(k.soco*v[0])}</td><td class="n">${fmt(v[1])}</td></tr>`).join('')}</table></div></div>
    <div class="bloco"><h2>Classe: ${esc(cl.n)}</h2><p class="frase">${esc(cl.f||'')}</p>${cl.as?`<p><b>${cl.as[0]}:</b> ${cl.as[1]}</p><p><b>${cl.hb[0]}:</b> ${cl.hb[1]}</p><p><span class="tag r">${cl.fr[0]}</span> ${cl.fr[1]}</p>`:''}</div>
    <div class="bloco"><h2>Clã: ${esc(c.n)}</h2>${(c.p||[]).map(p=>`<p><b>${p[0]}:</b> ${p[1]}</p>`).join('')}${c.h?`<p><b>Hiden:</b> ${c.h}</p>`:''}</div>`;
  }else if(aba==='pontos'){
    const M=ehMestre(),ult=(f.hp||[]).slice(-24).reverse();
    h=`${M?'':'<p class="trv">Nível, patente e Rompimento quem mexe é o mestre. Ponto que já estava na ficha fica travado: dá pra tirar só o que você pôs agora.</p>'}
    <div class="campos"><div class="campo"><label for="fNv">Nível</label>${M?`<div class="num"><button id="nvM" aria-label="Diminuir nível">−</button><output style="font-size:28px">${f.nivel}</output><button id="nvP" aria-label="Aumentar nível">+</button></div>`:`<output style="font:400 28px var(--disp)">${f.nivel}</output>`}</div>
    <div class="campo"><label for="fPat">Patente</label><select id="fPat"${M?'':' disabled'}>${['Estudante','Genin','Chunin','Jounin','ANBU','Kage','Nukenin'].map(p=>`<option${p===f.patente?' selected':''}>${p}</option>`).join('')}</select></div>
    <div class="campo"><label for="fRomp">Rompimentos</label><input id="fRomp" type="number" min="0" value="${f.romp||0}"${M?'':' disabled'}></div>
    <div class="campo"><label for="fAf">Afinidades</label><input id="fAf" value="${esc(f.afin)}"${M?'':' disabled'}></div>
    <div class="campo"><label for="fAs">Maestria da assinatura${CLSF(f.cls)?' ('+esc(CLSF(f.cls).as[0])+')':''}</label><select id="fAs"${M?'':' disabled'}>${['Iniciante','Intermediário','Avançado'].map((r,i)=>`<option value="${i}"${i===(f.assin||0)?' selected':''}>${r}</option>`).join('')}</select></div></div>
    ${f.libera?`<div class="aviso ok">🔓 O mestre liberou a redistribuição: tira e põe onde quiser. Toque em Pronto quando acabar e tudo trava de novo. <button class="bt pri" id="ptPronto">Pronto</button></div>`:M?`<p><button class="bt" id="ptLibera">Liberar redistribuição</button></p>`:''}
    ${distHTML(f)}
    <div class="bloco"><h2>Histórico de pontos</h2>${ult.length?`<div class="hpLista">${ult.map(x=>`<span class="${x.v>0?'mais':'menos'}">${x.v>0?'+':'−'}1 ${AN[x.k]} <small>${x.d==='clsp'?'classe':'livre'} · ${new Date(x.em).toLocaleDateString('pt-BR')}</small></span>`).join('')}</div>`:'<p class="trv">Nada ainda. Cada ponto posto ou tirado entra aqui.</p>'}</div>`;
  }else if(aba==='jutsus'){
    h=`${ehMestre()?`<div class="bloco"><h2>Aprender</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="jSel" class="busca" style="max-width:420px">${Object.entries(EL).map(([e,n])=>`<optgroup label="${n}">${JT.filter(j=>j[0]===e).map(j=>`<option value="${esc(j[1])}">${esc(j[1])} (${j[2]})</option>`).join('')}</optgroup>`).join('')}</select><button class="bt pri" id="jAdd">Adicionar</button><button class="bt" id="jNovo">Técnica própria</button></div><p>A barra laranja é a aprendizagem (100% vira maestria). A azul é a maestria dentro do rank. Treinar sozinho ×1, pergaminho ×1,5, mestre ×2.</p></div>`:`<div class="bloco"><h2>Jutsus</h2><p>Só o mestre ensina jutsu e muda o rank ou o treino. Pra aprender algo, faça um <b>pedido</b> no Diário da ficha.</p></div>`}
    <div class="lista">${(f.jutsus||[]).map((j,i)=>{const d=JT.find(x=>x[1]===j.n);return `<div class="jt"><div><b>${esc(j.n)} <span class="tag">${esc(j.r||d?.[2]||'?')}</span></b><span>${esc(j.e||d?.[3]||'')}</span>${(j.s||SELOS[j.n])?`<div class="selos" aria-label="Selos de mão">${[...(j.s||SELOS[j.n])].map(c=>`<span title="${SELO_N[c]||'Selo cruzado'}">${esc(c)}<small>${SELO_N[c]||'Cruz'}</small></span>`).join('')}</div>`:''}</div>
    <div><label>Rank de maestria</label><select data-jr="${i}"${ehMestre()?'':' disabled'} style="width:100%;min-height:40px;background:var(--ink2);border:1px solid var(--line)">${['Iniciante','Intermediário','Avançado','Oculto I','Oculto II'].map(r=>`<option${r===j.m?' selected':''}>${r}</option>`).join('')}</select></div>
    <div><label>Aprendizagem ${j.a||0}% · Maestria ${j.ma||0}%</label><input type="range" min="0" max="100" value="${j.a||0}" data-ja="${i}"${ehMestre()?'':' disabled'} aria-label="Aprendizagem"><input type="range" min="0" max="100" value="${j.ma||0}" data-jm="${i}"${ehMestre()?'':' disabled'} aria-label="Maestria" style="accent-color:var(--blue)"></div>
    <button class="bt mini" data-jx="${i}" aria-label="Remover ${esc(j.n)}">✕</button></div>`}).join('')||'<p style="color:var(--mut)">Nenhum jutsu ainda.</p>'}</div>`;
  }else if(aba==='perks'&&!EXTRA_ABA.perks){
    const p=k.pools;
    h=`<div class="bolsos"><div class="bolso"><b>${k.prof-k.gasto}</b>proficiência sobrando de ${k.prof}</div><div class="bolso cl"><b>${p.classe}</b>classe</div><div class="bolso cl"><b>${p.origem}</b>origem (gerais)</div><div class="bolso cl"><b>${p.mente}</b>Mente (gerais e Mente)</div><div class="bolso cl"><b>${ATR.reduce((s,x)=>s+p['a_'+x.k],0)}</b>atributos em 50</div><div class="bolso cl"><b>${p.romp}</b>Rompimentos</div></div>
    ${k.fora?`<div class="aviso">${k.fora} nível(is) de perk sem proficiência que possa pagar. Confira a categoria com o mestre.</div>`:''}
    <input class="busca" id="pkBusca" placeholder="Buscar perk" style="margin-bottom:12px">
    ${Object.entries(PKCAT).map(([ct,n])=>`<div class="bloco" data-pkcat><h2>${n}</h2><div class="lista">${PK.filter(x=>x[0]===ct).map(x=>{const l=pl(f,x[1]);return `<div class="pk${l?' tem':''}" data-pkn="${esc(x[1].toLowerCase())}"><div><b>${esc(x[1])}</b><span>${esc(l?x[1+l]:x[2])}</span></div><div style="display:flex;gap:8px;align-items:center"><button class="bt mini" data-pk="${esc(x[1])}" data-v="-1" ${l?'':'disabled'} aria-label="Menos">−</button><span class="pips">${[1,2,3].map(i=>`<i class="${i<=l?'on':''}"></i>`).join('')}</span><button class="bt mini" data-pk="${esc(x[1])}" data-v="1" ${l<3?'':'disabled'} aria-label="Mais">+</button></div></div>`}).join('')}</div></div>`).join('')}`;
  }else if(aba==='parc'&&!EXTRA_ABA.parc){
    h=`<div class="bloco"><h2>Parceiros</h2><p>Invocações e companheiros. Ficha própria com as mesmas fórmulas: vida 2.000 + 50 × (nível + Con). Ninken: 1 ponto por nível, vida 600 + 25 × nível. Marionete: vida 1.200 + 60 × Mente, dano 15 × Mente.</p><div class="campo"><label for="fParc">Fichas dos parceiros</label><textarea id="fParc" style="min-height:220px">${esc(f.parc)}</textarea></div></div>`;
  }else if(aba==='alem'){
    h=`<div class="bloco"><h2>Estágios</h2><div class="scroll"><table><tr><th>Estágio</th><th>Dano</th><th>Escudo</th><th class="n">Escudo aqui</th><th>Extra</th><th class="n">DT</th></tr>${ESTAGIO.map(e=>`<tr><td>${e[0]}</td><td>${e[1]}</td><td>${e[2]}</td><td class="n">${fmt(k.vida*parseInt(e[2])/100)}</td><td>${e[3]}</td><td class="n">${e[4]}</td></tr>`).join('')}</table></div></div><div class="campo"><label for="fAlem">Poderes do personagem</label><textarea id="fAlem" placeholder="Ex.: Sharingan, Estágio II, Intermediário">${esc(f.alem)}</textarea></div>`;
  }else if(EXTRA_ABA[aba]){h=EXTRA_ABA[aba].html(f,k);
  }else{
    h=`<div class="campos"><div class="campo"><label for="fInv">Inventário e ryō</label><textarea id="fInv" style="min-height:220px">${esc(f.inv)}</textarea></div><div class="campo"><label for="fHist">História e anotações</label><textarea id="fHist" style="min-height:220px">${esc(f.hist)}</textarea></div></div>`;
  }
  B.innerHTML=h;bindFicha(f);aplicaEstilo(f);window.marcaGanhos&&marcaGanhos(f);vidaRapida(f);lembraAba(f);
  if(abrindo){abrindo=false;if(!f.libera)travar(f);trilha(est(f).mus||null)}
  if(desenrolar){desenrolar=false;abreRolo()}
}

/* ---------- pergaminho da ficha: desenrola a cada aba ---------- */
let desenrolar=false;
function papelSom(){if(!cfg.som||!AC)return;const t=AC.currentTime,d=.55,b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),c=b.getChannelData(0);
  for(let i=0;i<c.length;i++){const p=i/c.length;c[i]=(Math.random()*2-1)*Math.sin(Math.PI*p)*(.6+.4*Math.sin(p*60))}
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=2600;f.Q.value=.7;g.gain.value=cfg.vol*.22;s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t)}
function abreRolo(){
  const R=$('#rolo');if(!R)return;const P=$('.rPapel',R),V=$('.rVara',R);
  if(cfg.calmo)return;
  R.getAnimations({subtree:true}).forEach(a=>a.cancel());
  const W=P.offsetWidth,ease='cubic-bezier(.22,.8,.2,1)',dur=Math.min(900,420+W*.45);
  P.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:dur,easing:ease});
  V.animate([{transform:`translateX(${-W}px) rotate(0deg)`},{transform:'translateX(0)'}],{duration:dur,easing:ease});
  $('#fichaCorpo').animate([{opacity:0,transform:'translateX(-12px)'},{opacity:1,transform:'none'}],{duration:dur*.8,delay:dur*.35,easing:'ease-out',fill:'backwards'});
  papelSom();
}
function radar(a){
  const n=ATR.length,R=110,cx=160,cy=140,mx=Math.max(50,...ATR.map(x=>a[x.k]));
  const pt=(i,r)=>{const t=-Math.PI/2+i*2*Math.PI/n;return [cx+Math.cos(t)*r,cy+Math.sin(t)*r]};
  const anel=f=>ATR.map((_,i)=>pt(i,R*f).join(',')).join(' ');
  const poly=ATR.map((x,i)=>pt(i,R*Math.max(.03,a[x.k]/mx)).join(',')).join(' ');
  return `<svg class="radar" viewBox="0 0 320 290" role="img" aria-label="Gráfico dos atributos">${[1,.66,.33].map(f=>`<polygon points="${anel(f)}" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('')}
  ${ATR.map((_,i)=>{const [x,y]=pt(i,R);return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`}).join('')}
  <polygon points="${poly}" fill="color-mix(in srgb,var(--ora) 27%,transparent)" stroke="var(--ora)" stroke-width="2.5"/>
  ${ATR.map((x,i)=>{const [px,py]=pt(i,R+22);return `<text x="${px}" y="${py+5}" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="14" fill="var(--paper)">${x.n.slice(0,3).toUpperCase()}</text>`}).join('')}</svg>`;
}
function dados(f,cl,acoes){
  const cap=x=>Math.min(5,x),dono=1,bar=cl.id==='bar',base=bar?1:2,nBase=bar?'Baransu':'classe';
  const L=[];
  if(bar)L.push(['Teste geral (fora do seu turno)',1,'+1 Baransu'],['Teste geral (no seu turno)',cap(1+dono),'+1 Baransu +1 dono do turno']);
  else L.push(['Teste geral (fora do seu turno)',0,'sem bônus'],['Teste geral (no seu turno)',dono,'+1 dono do turno'],[`${cl.n||'Classe'}: ${cl.dado||''}`,cap(base+dono),'+2 classe +1 dono do turno']);
  if(pl(f,'Passo Fantasma'))L.push(['Esquiva',cap(pl(f,'Passo Fantasma')),'+'+pl(f,'Passo Fantasma')+' Passo Fantasma']);
  if(cl.id==='shi')L.push(['Bloqueio',2,'+2 classe']);
  if(cl.id==='ken')L.push(['Aparar (com arma)',2,'+2 classe']);
  const t=cap(base+dono);
  /* só aparecem as ações que a pessoa realmente tem (1 + Agilidade/SEQ.agi, máx. 4) */
  const ORD=['','','Segunda','Terceira','Quarta'];
  for(let n=2;n<=Math.min(4,acoes||1);n++){const p=SEQ.pen*(n-1);L.push([ORD[n]+' ação da sequência',t-p,`já descontado: +${t} (${nBase} + dono) −${p} da sequência`])}
  return L;
}
function bindFicha(f){
  const re=()=>{salvar();rFicha()},B=$('#fichaCorpo');
  if(aba==='pontos'){
    const lb=$('#ptLibera');if(lb)lb.onclick=()=>{f.libera=true;toast('Redistribuição liberada');re()};const pr=$('#ptPronto');if(pr)pr.onclick=()=>{f.libera=false;travar(f);toast('Pontos travados');re()};
    if($('#nvM'))$('#nvM').onclick=()=>{if(f.nivel>1){f.nivel--;ajustaLivres(f);re()}};if($('#nvP'))$('#nvP').onclick=()=>{if(f.nivel<100){f.nivel++;sfx('ok');toast('+'+(CLA(f.cla)?.livre?5:3)+' pontos livres');re()}};
    $('#fPat').onchange=e=>{f.patente=e.target.value;re()};$('#fRomp').onchange=e=>{f.romp=Math.max(0,+e.target.value||0);re()};$('#fAf').onchange=e=>{f.afin=e.target.value;re()};const fas=$('#fAs');if(fas)fas.onchange=e=>{f.assin=+e.target.value;re()};
    bindDist(B,f,re);
  }
  if(aba==='jutsus'&&ehMestre()){
    $('#jAdd').onclick=()=>{const n=$('#jSel').value;if((f.jutsus||[]).some(j=>j.n===n))return toast('Já está na lista');(f.jutsus=f.jutsus||[]).push({n,m:'Iniciante',a:0,ma:0});sfx('ok');re()};
    $('#jNovo').onclick=()=>{const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">TÉCNICA PRÓPRIA</h2><div class="campos"><div class="campo"><label for="tN">Nome</label><input id="tN"></div><div class="campo"><label for="tR">Rank</label><select id="tR">${Object.keys(RK).map(r=>`<option>${r}</option>`).join('')}</select></div></div><div class="campo"><label for="tE">Efeito</label><textarea id="tE"></textarea></div><div class="campo"><label>Selos de mão <small>(toque na ordem)</small></label><div class="selos pick">${Object.entries(SELO_N).map(([c,n])=>`<button type="button" data-sl="${c}">${c}<small>${n}</small></button>`).join('')}</div><div style="display:flex;gap:8px;align-items:center;margin-top:6px"><output id="tS" style="font:400 24px var(--brush);letter-spacing:.2em;min-height:30px"></output><button type="button" class="bt mini" id="tSx">Limpar</button></div></div><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-ok>Adicionar</button><button class="bt" data-fecha>Cancelar</button></div>`);
      let sl='';$$('[data-sl]',m).forEach(b=>b.onclick=()=>{if(sl.length<24){sl+=b.dataset.sl;$('#tS',m).textContent=sl;toca('aba')}});$('#tSx',m).onclick=()=>{sl='';$('#tS',m).textContent=''};
      $('[data-ok]',m).onclick=()=>{const n=$('#tN',m).value.trim();if(!n)return;(f.jutsus=f.jutsus||[]).push({n,r:$('#tR',m).value,e:$('#tE',m).value,s:sl,m:'Iniciante',a:0,ma:0});m.remove();re()}};
    $$('[data-jr]',B).forEach(s=>s.onchange=()=>{f.jutsus[+s.dataset.jr].m=s.value;re()});
    $$('[data-ja]',B).forEach(s=>s.onchange=()=>{f.jutsus[+s.dataset.ja].a=+s.value;re()});
    $$('[data-jm]',B).forEach(s=>s.onchange=()=>{f.jutsus[+s.dataset.jm].ma=+s.value;re()});
    $$('[data-jx]',B).forEach(b=>b.onclick=()=>{f.jutsus.splice(+b.dataset.jx,1);re()});
  }
  if(aba==='perks'&&!EXTRA_ABA.perks){
    $$('[data-pk]',B).forEach(b=>b.onclick=()=>{const n=b.dataset.pk,v=+b.dataset.v;f.perks=f.perks||{};f.perks[n]=Math.max(0,Math.min(3,(f.perks[n]||0)+v));if(!f.perks[n])delete f.perks[n];sfx(v>0?'ok':'hover');const y=$('#ficha').scrollTop;re();$('#ficha').scrollTop=y});
    $('#pkBusca').oninput=e=>{const q=e.target.value.toLowerCase();$$('[data-pkn]',B).forEach(el=>el.hidden=!!q&&!el.dataset.pkn.includes(q));$$('[data-pkcat]',B).forEach(bl=>bl.hidden=!$$('[data-pkn]:not([hidden])',bl).length)};
  }
  if(EXTRA_ABA[aba])EXTRA_ABA[aba].bind(f,re);
  const tx={fParc:'parc',fAlem:'alem',fInv:'inv',fHist:'hist'};
  for(const id in tx){const el=$('#'+id);if(el)el.oninput=()=>{f[tx[id]]=el.value;clearTimeout(el._t);el._t=setTimeout(salvar,400)}}
}
$('#fMorto').onclick=()=>{const f=fichas.find(x=>x.id===fAtual);if(!f)return;f.morto=!f.morto;salvar();toast(f.morto?'Ninja caído. O clã único fica livre.':'De volta à vida');rFicha()};
$('#fApaga').onclick=()=>{if(!ehMestre())return toast('Só o mestre apaga fichas.');const f=fichas.find(x=>x.id===fAtual);if(!f)return;const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">APAGAR ${esc(f.nome)}?</h2><p style="color:var(--mut)">Não tem como desfazer. Exporte antes se quiser guardar.</p><div style="display:flex;gap:8px"><button class="bt red" data-ok>Apagar</button><button class="bt" data-fecha>Cancelar</button></div>`);$('[data-ok]',m).onclick=()=>{fichas=fichas.filter(x=>x.id!==f.id);salvar();m.remove();ir('fichas')}};
$('#fExp').onclick=()=>{const f=fichas.find(x=>x.id===fAtual);if(!f)return;const t=JSON.stringify(f);const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">EXPORTAR FICHA</h2><textarea readonly>${esc(t)}</textarea><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-cp>Copiar</button><button class="bt" data-fecha>Fechar</button></div>`);$('[data-cp]',m).onclick=async()=>{try{await navigator.clipboard.writeText(t);toast('Copiado')}catch(e){$('textarea',m).select()}}};

/* ---------- configurações ---------- */
function rConfig(){
  $('#cfSom').checked=!!cfg.som;$('#cfVol').value=cfg.vol;$('#cfMus').checked=!!cfg.mus;$('#cfVMus').value=cfg.vmus;$('#cfIntro').checked=!cfg.semIntro;$('#cfCalmo').checked=!!cfg.calmo;
}
$('#cfSom').onchange=e=>{cfg.som=e.target.checked?1:0;salvaCfg();sfx('ok')};
$('#cfVol').oninput=e=>{cfg.vol=+e.target.value;salvaCfg()};
$('#cfTeste').onclick=()=>toca('entra');
$('#cfIntro').onchange=e=>{cfg.semIntro=e.target.checked?0:1;salvaCfg();toca('aba')};
$('#cfCalmo').onchange=e=>{cfg.calmo=e.target.checked?1:0;salvaCfg();document.documentElement.classList.toggle('calmo',!!cfg.calmo);toca('aba')};
$('#cfMus').onchange=e=>{cfg.mus=e.target.checked?1:0;salvaCfg();volMus()};
$('#cfVMus').oninput=e=>{cfg.vmus=+e.target.value;salvaCfg();volMus()};

/* menu: contador */
$('#mCont').textContent=fichas.length?fichas.length+' ninja(s)':'';
}
