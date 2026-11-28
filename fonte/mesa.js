/* =========================================================================
   MESA TÁTICA — módulo genérico (não depende de nada do KON//FUSÃO)
   Uso:  const m = Mesa.monta(elemento, opcoes);  m.desenha();  m.efeito({...})
   Estado: Mesa.novo()  → objeto simples, serializável (vai junto com o save/online)
   opcoes = {
     estado:()=>obj,             // o estado da mesa (mutado aqui dentro)
     salvar:()=>{},              // chamado quando algo muda (soltar peça, traço, área…)
     tokens:()=>[{id,nome,cor,rot,img,lado,vida,vidaMax,ck,ckMax,caido,vez,oculto,tam}],
     podeMover:id=>bool, mestre:()=>bool,
     alvos:()=>[ids], aoMirar:id=>{}, aoSelecionar:id=>{}, aoArea:ids=>{},
     rodada:()=>n,               // muda a rodada → os rastros de movimento zeram
     som:tipo=>{},               // 'tic' | 'ping' | 'solta'
     presets:[{n,u}],            // fundos prontos
     encolhe:async file=>dataURL // opcional: reduz a imagem enviada
     lados:{a:'Aliados',i:'Inimigos'}
   }
   ========================================================================= */
const Mesa=(()=>{
const NS='http://www.w3.org/2000/svg';
const CORES=['#ff6a13','#4cc3ff','#d7263d','#7bd389','#f5d76e','#c08cff','#f4efe6'];
const FERR=[['mover','✥','Mover e selecionar (V)'],['mira','◎','Mirar: toque nas peças pra marcar alvos (M)'],['regua','📏','Régua (R)'],['caneta','✎','Desenhar (P)'],['seta','➚','Seta de trajetória (S)'],['area','◯','Área de efeito (A)'],['ping','✺','Ping: chama atenção pra um ponto (G)'],['apaga','⌫','Apagar desenho ou área (E)']];
const AREAS=[['circ','Círculo'],['cone','Cone'],['linha','Linha']];
const novo=(o={})=>Object.assign({w:30,h:20,cel:50,m:1.5,grade:'quad',enc:false,fundo:'',fundoCor:'#17161b',escuro:.25,pos:{},rastro:{},rod:0,tracos:[],areas:[],ping:null,fx:null,
  faixas:[[2,'corpo a corpo'],[10,'curto'],[25,'médio'],[50,'longo']]},o);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r1=n=>Math.round(n*10)/10;
/* o que aparece na mesa é escolha de cada um (fica só neste aparelho) */
const VIS=(()=>{let v={lin:1,des:1};try{Object.assign(v,JSON.parse(localStorage.getItem('mesaVis')||'{}'))}catch(x){}return v})();
const salvaVis=()=>{try{localStorage.setItem('mesaVis',JSON.stringify(VIS))}catch(x){}};
const fm=n=>(r1(n)+'').replace('.',',');

/* distância e faixa (em unidades do mundo → metros) */
const metros=(E,a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/E.cel*E.m;
const faixa=(E,m)=>{for(const [lim,n] of E.faixas)if(m<=lim)return n;return 'fora de alcance'};

/* quem está dentro de uma área */
function dentro(E,A,p,folga){
  if(A.k==='circ')return Math.hypot(p.x-A.x,p.y-A.y)<=A.r+folga;
  const dx=p.x-A.x,dy=p.y-A.y,ux=Math.cos(A.a),uy=Math.sin(A.a),ao=dx*ux+dy*uy,lado=-dx*uy+dy*ux;
  if(A.k==='linha')return ao>=-folga&&ao<=A.r+folga&&Math.abs(lado)<=E.cel*.5+folga;
  if(A.k==='cone'){const d=Math.hypot(dx,dy);if(d>A.r+folga)return false;if(d<folga)return true;return Math.abs(Math.atan2(lado,ao))<=Math.PI/6+Math.asin(Math.min(1,folga/d))}
  return false;
}
function formaArea(E,A){
  if(A.k==='circ')return `<circle cx="${A.x}" cy="${A.y}" r="${A.r}"/>`;
  const ux=Math.cos(A.a),uy=Math.sin(A.a);
  if(A.k==='linha'){const w=E.cel*.5,nx=-uy*w,ny=ux*w,bx=A.x+ux*A.r,by=A.y+uy*A.r;return `<polygon points="${A.x+nx},${A.y+ny} ${bx+nx},${by+ny} ${bx-nx},${by-ny} ${A.x-nx},${A.y-ny}"/>`}
  const a1=A.a-Math.PI/6,a2=A.a+Math.PI/6;return `<path d="M${A.x} ${A.y} L${A.x+Math.cos(a1)*A.r} ${A.y+Math.sin(a1)*A.r} A${A.r} ${A.r} 0 0 1 ${A.x+Math.cos(a2)*A.r} ${A.y+Math.sin(a2)*A.r} Z"/>`;
}
/* simplifica o traço da caneta (Ramer–Douglas–Peucker) */
function simplifica(p,tol){if(p.length<=4)return p;const pts=[];for(let i=0;i<p.length;i+=2)pts.push([p[i],p[i+1]]);
  const rdp=(a,b)=>{let md=0,mi=-1;const [x1,y1]=pts[a],[x2,y2]=pts[b],L=Math.hypot(x2-x1,y2-y1)||1;for(let i=a+1;i<b;i++){const d=Math.abs((y2-y1)*pts[i][0]-(x2-x1)*pts[i][1]+x2*y1-y2*x1)/L;if(d>md){md=d;mi=i}}return md>tol?[...rdp(a,mi).slice(0,-1),...rdp(mi,b)]:[a,b]};
  return rdp(0,pts.length-1).flatMap(i=>pts[i].map(Math.round))}

/* formações: devolve posições pra uma lista de ids, virada pro inimigo (dir = +1 direita, -1 esquerda) */
function formacao(tipo,n,cx,cy,dir,passo){
  const P=[];
  for(let i=0;i<n;i++){let x=0,y=0;
    if(tipo==='linha'){y=(i-(n-1)/2)*passo}
    else if(tipo==='coluna'){x=-i*passo}
    else if(tipo==='cunha'){const k=Math.ceil(i/2),s=i%2?-1:1;x=-k*passo*.9;y=i?s*k*passo*.8:0}
    else if(tipo==='circulo'){const R=Math.max(passo,n*passo/(2*Math.PI));const a=i/n*Math.PI*2;x=Math.cos(a)*R;y=Math.sin(a)*R}
    else if(tipo==='escudo'){/* linha da frente e retaguarda */const f=Math.ceil(n/2),fila=i<f?0:1,j=fila?i-f:i,t=fila?n-f:f;x=-fila*passo*1.4;y=(j-(t-1)/2)*passo*1.1}
    else{x=(Math.random()-.5)*passo*4;y=(Math.random()-.5)*passo*5}
    P.push({x:Math.round(cx+x*dir),y:Math.round(cy+y)})}
  return P;
}

/* ---------- CSS do módulo (injetado uma vez) ---------- */
const CSS=`
.ms{user-select:none;-webkit-user-select:none;--msOra:var(--ora,#ff6a13);--msTx:var(--ink,#f4efe6);--msMut:var(--mut,#a49fb3);--msPan:var(--pan,#16141c);--msLin:var(--lin,#ffffff1f);position:relative;display:grid;grid-template-rows:auto 1fr auto;border:1px solid var(--msLin);border-radius:14px;background:#0b0a0e;overflow:hidden;min-height:340px;color:var(--msTx);font-family:var(--body,system-ui)}
.msBarra{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:6px;background:linear-gradient(180deg,#1d1a24,#141219);border-bottom:1px solid var(--msLin)}
.msBarra button{min-width:40px;height:40px;padding:0 9px;border:1px solid transparent;border-radius:9px;background:none;color:var(--msMut);font:600 17px/1 var(--body,system-ui);cursor:pointer;transition:background .15s,color .15s}
.msBarra button:hover{background:#ffffff10;color:var(--msTx)}
.msBarra button.on{background:var(--msOra);color:#1a0d05}
.msBarra .sep{width:1px;height:26px;background:var(--msLin);margin:0 3px}
.msBarra .cor{width:24px;min-width:24px;height:24px;padding:0;border-radius:50%;border:2px solid #0008}
.msBarra .cor.on{outline:2px solid var(--msTx);outline-offset:2px;background:var(--c)}
.msBarra .txt{font-size:13px;letter-spacing:.04em}
.msBarra .dir{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap}
.msVista{position:relative;min-height:0;touch-action:none;cursor:grab;background:#08070a}
.msVista.ferr-regua,.msVista.ferr-caneta,.msVista.ferr-seta,.msVista.ferr-area,.msVista.ferr-ping{cursor:crosshair}
.msVista.ferr-mira{cursor:cell}.msVista.ferr-apaga{cursor:not-allowed}
.msSvg{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-select:none}
.msSvg text{font-family:var(--body,system-ui);pointer-events:none}
.msTk{cursor:pointer}.msTk.trava{cursor:default}
.msTk .anel{transition:stroke-width .15s}
.msTk:hover .anel{stroke-width:6}
.msTk.vez .halo{animation:msVez 1.4s ease-in-out infinite}
@keyframes msVez{50%{opacity:.25;transform:scale(1.12)}}
.msTk .halo{transform-box:fill-box;transform-origin:center}
.msTk.caido{opacity:.55}
.msTk.alvo .mira{display:block}.msTk .mira{display:none}
.msTr{pointer-events:stroke}.msAr{pointer-events:all}
.msVista.ferr-apaga .msTr:hover,.msVista.ferr-apaga .msAr:hover{opacity:.4}
.msDica{position:absolute;left:10px;bottom:10px;padding:6px 10px;border-radius:8px;background:#000b;color:var(--msMut);font-size:13px;pointer-events:none;max-width:calc(100% - 20px)}
.msDica:empty{display:none}
.msInfo{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:8px 12px;border-top:1px solid var(--msLin);background:#121016;font-size:14px;color:var(--msMut);min-height:44px}
.msInfo b{color:var(--msTx)}
.msInfo .d{display:inline-flex;gap:6px;align-items:baseline;padding:3px 9px;border-radius:999px;background:#ffffff0d}
.msInfo .d i{font-style:normal;font-size:12px;color:var(--msOra)}
.msInfo button{height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--msOra);background:none;color:var(--msOra);font:700 13px var(--body,system-ui);cursor:pointer}
.msPainel{position:absolute;z-index:3;top:52px;right:8px;width:min(340px,calc(100% - 16px));max-height:calc(100% - 60px);overflow:auto;padding:14px;border-radius:12px;background:#17141dee;border:1px solid var(--msLin);box-shadow:0 18px 50px #000a;backdrop-filter:blur(8px)}
.msPainel h3{margin:0 0 10px;font:400 20px var(--disp,system-ui);letter-spacing:.04em}
.msPainel label{display:grid;gap:4px;margin:0 0 10px;font-size:13px;font-weight:700;color:var(--msMut)}
.msPainel input,.msPainel select{width:100%;min-height:38px;padding:6px 9px;border-radius:8px;border:1px solid var(--msLin);background:#0d0c11;color:var(--msTx);font:500 14px var(--body,system-ui)}
.msPainel input[type=checkbox]{width:20px;min-height:20px}
.msPainel .lin{display:flex;gap:8px;align-items:center}
.msPainel .lin>*{flex:1}
.msPainel .bts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.msPainel .bts button,.msPainel .esc button{min-height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--msLin);background:#ffffff0a;color:var(--msTx);font:600 13px var(--body,system-ui);cursor:pointer}
.msPainel .bts .pri{background:var(--msOra);border-color:var(--msOra);color:#1a0d05}
.msPainel .esc{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.msPainel .esc button.on{background:var(--msOra);color:#1a0d05;border-color:var(--msOra)}
.msPainel .fund{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}
.msPainel .fund button{aspect-ratio:16/10;border-radius:8px;border:2px solid transparent;background:#222 center/cover;color:#fff;font:700 11px var(--body,system-ui);text-shadow:0 1px 3px #000;cursor:pointer;display:grid;place-items:end start;padding:4px}
.msPainel .fund button.on{border-color:var(--msOra)}
.msPainel p{margin:0 0 10px;font-size:13px;color:var(--msMut)}
.msEf text{font:900 26px var(--disp,system-ui);paint-order:stroke;stroke:#000;stroke-width:5px}
@media(max-width:640px){.msBarra button{min-width:38px;height:38px;padding:0 7px;font-size:16px}.msBarra .txt{display:none}.msBarra .txt.sempre{display:inline}}
`;
let cssPosto=false;const poeCss=()=>{if(cssPosto)return;cssPosto=true;const s=document.createElement('style');s.textContent=CSS;document.head.append(s)};

/* ========================================================================= */
function monta(host,op){
  poeCss();
  const O=Object.assign({tokens:()=>[],podeMover:()=>true,mestre:()=>true,alvos:()=>[],salvar:()=>{},som:()=>{},presets:[],lados:{a:'Aliados',i:'Inimigos'}},op);
  host.innerHTML=`<div class="ms"><div class="msBarra"></div><div class="msVista ferr-mover"><svg class="msSvg" xmlns="${NS}"><defs></defs><g class="msCena"></g><g class="msTmp"></g><g class="msEf"></g></svg><div class="msDica"></div></div><div class="msInfo"></div></div>`;
  const R=host.firstElementChild,barra=R.querySelector('.msBarra'),vista=R.querySelector('.msVista'),svg=R.querySelector('.msSvg'),defs=svg.querySelector('defs'),cena=svg.querySelector('.msCena'),tmp=svg.querySelector('.msTmp'),ef=svg.querySelector('.msEf'),dica=R.querySelector('.msDica'),info=R.querySelector('.msInfo');
  let ferr='mover',cor=CORES[0],areaK='circ',sel=null,vb=null,ultPing=0,ultFx=0,ultArea=null,painel=null,regua=null,vivo=true;
  const E=()=>O.estado();
  /* uma ponta de seta por cor (context-stroke não funciona em todo navegador) */
  const ponta=c=>{c=String(c||'#fff');const id='msP'+c.replace(/[^a-z0-9]/gi,'');if(!defs.querySelector('#'+id)){const m=document.createElementNS(NS,'marker');m.id=id;['viewBox','0 0 10 10','refX','6','refY','5','markerWidth','4.5','markerHeight','4.5','orient','auto-start-reverse'].reduce((a,v,i,arr)=>{if(i%2===0)m.setAttribute(v,arr[i+1]);return a},0);m.innerHTML=`<path d="M0 0L10 5L0 10Z" fill="${c}"/>`;defs.append(m)}return `url(#${id})`};
  const tokens=()=>{const e=E();return O.tokens().map(t=>({...t,p:e.pos[t.id]})).filter(t=>t.p)};
  const raio=t=>e0().cel*.42*(t.tam||1);
  const e0=()=>E()||novo();
  /* letras legíveis em qualquer zoom: nunca menores que ~11px na tela */
  const F=n=>{const e=e0(),px=vb&&svg.clientWidth?Math.max(vb.w/svg.clientWidth,vb.h/(svg.clientHeight||1)):1;return Math.max(e.cel*n,11*px).toFixed(1)};

  /* --- posições automáticas pra quem ainda não está na mesa --- */
  function posiciona(){const e=E();if(!e)return false;let mudou=false;const lista=O.tokens(),porLado={};
    for(const t of lista){if(e.pos[t.id])continue;(porLado[t.lado||'a']=porLado[t.lado||'a']||[]).push(t)}
    for(const [lado,ts] of Object.entries(porLado)){
      ts.forEach((t,i)=>{
        const ancora=t.dono&&e.pos[t.dono];
        if(ancora){e.pos[t.id]={x:ancora.x+e.cel*.9,y:ancora.y+e.cel*.6};return}
        const x=Math.round(lado==='a'?e.w*e.cel*.34:lado==='i'?e.w*e.cel*.66:e.w*e.cel*.5);let y=e.h*e.cel/2,k=0;
        const livre=yy=>!Object.values(e.pos).some(p=>Math.hypot(p.x-x,p.y-yy)<e.cel*1.5);
        while(!livre(y)&&k<40){k++;y=e.h*e.cel/2+Math.ceil(k/2)*(k%2?1:-1)*e.cel*1.7}
        e.pos[t.id]={x,y:Math.round(y)};});
      mudou=true}
    /* tira quem saiu da luta */
    const ids=new Set(lista.map(t=>t.id));for(const id of Object.keys(e.pos))if(!ids.has(id)){delete e.pos[id];delete e.rastro[id];mudou=true}
    return mudou}

  /* --- câmera --- */
  /* enquadra: por padrão aproxima onde estão as peças; ⛶ alterna com a mesa inteira */
  let auto=true,nAuto=-1;
  const enquadra=(tudo)=>{const e=e0(),W=e.w*e.cel,H=e.h*e.cel,m=e.cel*.6;vb={x:-m,y:-m,w:W+m*2,h:H+m*2};
    const r=svg.getBoundingClientRect(),ps=Object.values(e.pos);nAuto=ps.length;auto=true;
    if(!tudo&&ps.length&&r.width&&r.height){let x0=Math.min(...ps.map(p=>p.x)),x1=Math.max(...ps.map(p=>p.x)),y0=Math.min(...ps.map(p=>p.y)),y1=Math.max(...ps.map(p=>p.y));
      const pad=e.cel*3.4,cx=(x0+x1)/2,cy=(y0+y1)/2,asp=r.width/r.height;let w=Math.max(x1-x0+pad*2,e.cel*12),h=Math.max(y1-y0+pad*2,e.cel*9);if(w/h<asp)w=h*asp;else h=w/asp;
      if(w<vb.w||h<vb.h)vb={x:cx-w/2,y:cy-h/2,w,h}}
    aplicaVb()};
  const aplicaVb=()=>svg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const ctm=()=>svg.getScreenCTM();
  const mundo=(cx,cy)=>{const p=svg.createSVGPoint();p.x=cx;p.y=cy;return p.matrixTransform(ctm().inverse())};
  function zoom(f,cx,cy){auto=false;clearTimeout(zoom.t);zoom.t=setTimeout(()=>{if(!G)desenha()},160);const e=e0(),antes=mundo(cx,cy),W=e.w*e.cel;const nw=Math.min(W*3,Math.max(W*.12,vb.w*f));const k=nw/vb.w;vb.w=nw;vb.h*=k;aplicaVb();const dep=mundo(cx,cy);vb.x+=antes.x-dep.x;vb.y+=antes.y-dep.y;aplicaVb()}

  /* --- barra de ferramentas --- */
  function rBarra(){const m=O.mestre();
    barra.innerHTML=FERR.map(([k,i,n])=>`<button class="${k===ferr?'on':''}" data-f="${k}" title="${n}" aria-label="${n}">${i}</button>`).join('')
      +(['caneta','seta','area'].includes(ferr)?`<span class="sep"></span>${CORES.map(c=>`<button class="cor${c===cor?' on':''}" style="--c:${c};background:${c}" data-c="${c}" aria-label="Cor ${c}"></button>`).join('')}`:'')
      +(ferr==='area'?`<span class="sep"></span>${AREAS.map(([k,n])=>`<button class="txt sempre${k===areaK?' on':''}" data-ak="${k}">${n}</button>`).join('')}`:'')
      +`<span class="sep"></span><button class="${VIS.lin?'on':''}" data-v="lin" title="${VIS.lin?'Esconder':'Mostrar'} linhas de alcance, medidas e rastros" aria-label="Linhas de alcance e rastros">〰</button><button class="${VIS.des?'on':''}" data-v="des" title="${VIS.des?'Esconder':'Mostrar'} desenhos e áreas" aria-label="Desenhos e áreas">✎</button>`
      +`<span class="dir"><button data-z="1.25" aria-label="Afastar">−</button><button data-z=".8" aria-label="Aproximar">+</button><button data-z="0" title="Enquadrar a mesa" aria-label="Enquadrar">⛶</button>`
      +(m?`<button data-p="formacao" title="Formação">⚑ <span class="txt">Formação</span></button><button data-p="config" title="Ajustes da mesa">⚙ <span class="txt">Mesa</span></button>`:'')+`</span>`;
    barra.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{escolhe(b.dataset.f)});
    barra.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cor=b.dataset.c;rBarra()});
    barra.querySelectorAll('[data-ak]').forEach(b=>b.onclick=()=>{areaK=b.dataset.ak;rBarra()});
    barra.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{const z=+b.dataset.z;if(!z){enquadra(enquadra.tudo=!enquadra.tudo);O.som('tic');return}const r=svg.getBoundingClientRect();zoom(z,r.left+r.width/2,r.top+r.height/2)});
    barra.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{VIS[b.dataset.v]=VIS[b.dataset.v]?0:1;salvaVis();rBarra();desenha()});
    barra.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>abrePainel(b.dataset.p));
  }
  const DICAS={mover:'Arraste as peças. Arraste o fundo pra mover a mesa. Toque numa peça pra ver distâncias. Duplo toque no chão = ping.',mira:'Toque nas peças pra marcar ou desmarcar como alvo.',regua:'Arraste pra medir.',caneta:'Desenhe livre na mesa.',seta:'Arraste pra traçar a trajetória.',area:'Arraste a partir do centro (círculo) ou da origem (cone e linha).',ping:'Toque num ponto pra chamar atenção.',apaga:'Toque num desenho ou área pra apagar.'};
  function escolhe(f){ferr=f;vista.className='msVista ferr-'+f;regua=null;tmp.innerHTML='';dica.textContent=DICAS[f]||'';clearTimeout(escolhe.t);escolhe.t=setTimeout(()=>{if(dica.textContent===DICAS[f])dica.textContent=''},3500);O.som('tic');rBarra()}

  /* --- desenho principal --- */
  function desenha(){if(!vivo)return;const e=E();if(!e){cena.innerHTML='';return}
    if(posiciona())O.salvar();
    if(O.rodada){const rd=O.rodada();if(rd!==e.rod){e.rastro={};e.rod=rd}}
    if(!vb||(auto&&Object.keys(e.pos).length!==nAuto))enquadra();
    const W=e.w*e.cel,H=e.h*e.cel,c=e.cel,s=c/2,hh=Math.sqrt(3)*s;
    defs.querySelectorAll('pattern,clipPath,radialGradient').forEach(n=>n.remove());defs.insertAdjacentHTML('afterbegin',`<pattern id="msGq" width="${c}" height="${c}" patternUnits="userSpaceOnUse"><path d="M${c} 0H0V${c}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="1.2"/></pattern>
      <pattern id="msGh" width="${3*s}" height="${hh}" patternUnits="userSpaceOnUse"><path d="M0 ${hh/2}L${s/2} 0H${1.5*s}L${2*s} ${hh/2}L${1.5*s} ${hh}H${s/2}ZM${2*s} ${hh/2}H${3*s}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="1.2"/></pattern>
      <clipPath id="msCl" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>
      <radialGradient id="msVin" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>`);
    const T=tokens(),alv=new Set(O.alvos()),m=O.mestre(),ts=c*.32;
    let h=`<rect x="0" y="0" width="${W}" height="${H}" fill="${esc(e.fundoCor)}"/>`;
    if(e.fundo)h+=`<image href="${esc(e.fundo)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
    if(e.escuro)h+=`<rect width="${W}" height="${H}" fill="#000" opacity="${e.escuro}"/>`;
    if(e.grade!=='nada')h+=`<rect width="${W}" height="${H}" fill="url(#${e.grade==='hex'?'msGh':'msGq'})"/>`;
    h+=`<rect width="${W}" height="${H}" fill="url(#msVin)" pointer-events="none"/><rect width="${W}" height="${H}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>`;
    /* áreas */
    if(VIS.des)e.areas.forEach((A,i)=>{h+=`<g class="msAr" data-ar="${i}" fill="${A.c}" fill-opacity=".18" stroke="${A.c}" stroke-width="3" stroke-dasharray="10 6">${formaArea(e,A)}</g>`});
    /* traços */
    if(VIS.des)e.tracos.forEach((t,i)=>{
      if(t.k==='s')h+=`<line class="msTr" data-tr="${i}" x1="${t.p[0]}" y1="${t.p[1]}" x2="${t.p[2]}" y2="${t.p[3]}" stroke="${t.c}" stroke-width="7" stroke-linecap="round" marker-end="${ponta(t.c)}" opacity=".92"/>`;
      else{let d='';for(let k=0;k<t.p.length;k+=2)d+=(k?'L':'M')+t.p[k]+' '+t.p[k+1];h+=`<path class="msTr" data-tr="${i}" d="${d}" fill="none" stroke="${t.c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`}});
    /* rastros de movimento (desta rodada) */
    if(VIS.lin)for(const t of T){const r=e.rastro[t.id];if(!r||!r.length)continue;const pts=[...r,[t.p.x,t.p.y]];let tot=0;for(let k=1;k<pts.length;k++)tot+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);
      h+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${esc(t.cor||'#fff')}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" opacity=".85" marker-end="${ponta(t.cor||'#fff')}"/>`;
      pts.slice(0,-1).forEach(p=>h+=`<circle cx="${p[0]}" cy="${p[1]}" r="${c*.16}" fill="none" stroke="${esc(t.cor||'#fff')}" stroke-opacity=".5" stroke-width="2"/>`);
      const p0=pts[pts.length-2];h+=`<text x="${(p0[0]+t.p.x)/2}" y="${(p0[1]+t.p.y)/2-8}" text-anchor="middle" font-size="${F(.3)}" font-weight="700" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke" opacity=".85">${fm(tot/c*e.m)} m</text>`}
    /* anéis de alcance da peça selecionada */
    const S=VIS.lin&&sel&&T.find(t=>t.id===sel);
    if(S){e.faixas.slice().reverse().forEach(([lim,n],k)=>{const rr=lim/e.m*c;h+=`<circle cx="${S.p.x}" cy="${S.p.y}" r="${rr}" fill="${esc(S.cor||'#fff')}" fill-opacity="${.03+k*.015}" stroke="${esc(S.cor||'#fff')}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="${k===e.faixas.length-1?'':'8 8'}"/><text x="${S.p.x}" y="${S.p.y-rr+c*.34}" text-anchor="middle" font-size="${F(.26)}" font-weight="700" fill="#fff" fill-opacity=".75">${esc(n)} · ${fm(lim)} m</text>`});
      for(const t of T){if(t.id===S.id||(t.oculto&&!m&&t.lado!=='a'))continue;const d=metros(e,S.p,t.p);const vx=t.p.x-S.p.x,vy=t.p.y-S.p.y,L=Math.hypot(vx,vy)||1,a=raio(S)+4,b=raio(t)+4;
        if(alv.has(t.id))h+=`<line x1="${S.p.x+vx/L*a}" y1="${S.p.y+vy/L*a}" x2="${t.p.x-vx/L*b}" y2="${t.p.y-vy/L*b}" stroke="#ff3b3b" stroke-width="3" stroke-dasharray="12 6"/>`;
        h+=`<text x="${t.p.x}" y="${t.p.y-raio(t)-12}" text-anchor="middle" font-size="${F(.3)}" font-weight="800" fill="${alv.has(t.id)?'#ffb4b4':'#fff'}" stroke="#000" stroke-width="5" paint-order="stroke">${fm(d)} m</text>`}}
    /* peças */
    for(const t of T.sort((a,b)=>(a.vez?1:0)-(b.vez?1:0))){
      const r=raio(t),cr=t.cor||(t.lado==='a'?'#4cc3ff':'#d7263d'),esconde=t.oculto&&!m&&t.lado!=='a';
      const pv=t.vidaMax?Math.max(0,Math.min(1,t.vida/t.vidaMax)):null,pc=t.ckMax?Math.max(0,Math.min(1,t.ck/t.ckMax)):null;
      const corV=pv==null?'':pv>.5?'#7bd389':pv>.25?'#f5d76e':'#ff4d4d';
      h+=`<g class="msTk${t.vez?' vez':''}${alv.has(t.id)?' alvo':''}${t.caido?' caido':''}${O.podeMover(t.id)?'':' trava'}" data-tk="${esc(t.id)}" transform="translate(${t.p.x} ${t.p.y})"${esconde?' opacity=".22"':''}>
        <circle class="halo" r="${r+12}" fill="none" stroke="${cr}" stroke-width="3" opacity="${t.vez?.9:0}"/>
        <circle r="${r+3}" fill="#000" opacity=".45" transform="translate(3 5)"/>
        <circle r="${r}" fill="#121016"/>
        ${t.img&&!esconde?`<image href="${esc(t.img)}" x="${-r}" y="${-r}" width="${r*2}" height="${r*2}" clip-path="url(#msCl)" preserveAspectRatio="xMidYMid slice"/>`:`<text y="${r*.36}" text-anchor="middle" font-size="${r*1.05}" font-weight="700" fill="${cr}" style="font-family:var(--brush,serif)">${esc(esconde?'?':(t.rot||t.nome?.[0]||'?'))}</text>`}
        <circle class="anel" r="${r}" fill="none" stroke="${cr}" stroke-width="4"/>
        ${pv!=null&&!esconde?`<circle r="${r+5.5}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="5"/><circle r="${r+5.5}" fill="none" stroke="${corV}" stroke-width="4" pathLength="100" stroke-dasharray="${pv*100} 100" transform="rotate(-90)"/>`:''}
        ${pc!=null&&!esconde?`<circle r="${r-3.5}" fill="none" stroke="#4cc3ff" stroke-opacity=".9" stroke-width="2.5" pathLength="100" stroke-dasharray="${pc*100} 100" transform="rotate(-90)"/>`:''}
        ${t.caido?`<path d="M${-r*.6} ${-r*.6}L${r*.6} ${r*.6}M${r*.6} ${-r*.6}L${-r*.6} ${r*.6}" stroke="#ff4d4d" stroke-width="5" stroke-linecap="round"/>`:''}
        <g class="mira"><circle r="${r+9}" fill="none" stroke="#ff3b3b" stroke-width="3" stroke-dasharray="6 5"/><path d="M0 ${-r-16}V${-r-6}M0 ${r+6}V${r+16}M${-r-16} 0H${-r-6}M${r+6} 0H${r+16}" stroke="#ff3b3b" stroke-width="3"/></g>
        ${esconde?'':`<text y="${r+(+F(.32))+8}" text-anchor="middle" font-size="${F(.32)}" font-weight="700" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke">${esc((t.nome||'').slice(0,16))}</text>`}
      </g>`}
    cena.innerHTML=h;
    if(regua)desenhaRegua();
    /* ping e efeito vindos de outro aparelho */
    if(e.ping&&e.ping.t!==ultPing){ultPing=e.ping.t;if(Date.now()-e.ping.t<6000)efPing(e.ping)}
    if(e.fx&&e.fx.t!==ultFx){ultFx=e.fx.t;if(Date.now()-e.fx.t<8000)efAtaque(e.fx)}
    rInfo();
  }

  /* --- painel de informação embaixo --- */
  function rInfo(){const e=E();if(!e){info.innerHTML='';return}const T=tokens(),m=O.mestre();
    if(ultArea&&e.areas[ultArea.i]===ultArea.A){const A=ultArea.A,ds=T.filter(t=>!t.caido&&dentro(e,A,t.p,raio(t)*.6));
      info.innerHTML=`<b>Área (${A.k==='circ'?'raio':'alcance'} ${fm(A.r/e.cel*e.m)} m):</b> ${ds.length?ds.map(t=>`<span class="d">${esc(t.nome)}</span>`).join(''):'ninguém dentro'} ${O.aoArea&&ds.length?'<button data-ua>Usar como alvos</button>':''}`;
      const b=info.querySelector('[data-ua]');if(b)b.onclick=()=>{O.aoArea(ds.map(t=>t.id));O.som('tic')};return}
    const S=sel&&T.find(t=>t.id===sel);
    if(!S){info.innerHTML=`<span>${T.length} peça(s) · 1 quadrado = ${fm(e.m)} m · ${O.mestre()?'mestre':'jogador'}</span>`;return}
    const outros=T.filter(t=>t.id!==S.id&&!(t.oculto&&!m&&t.lado!=='a')).map(t=>({t,d:metros(e,S.p,t.p)})).sort((a,b)=>a.d-b.d);
    info.innerHTML=`<b>${esc(S.nome)}</b>${outros.map(({t,d})=>`<span class="d">${esc(t.nome)} <b>${fm(d)} m</b> <i>${esc(faixa(e,d))}</i></span>`).join('')}`;
  }

  /* --- régua --- */
  function desenhaRegua(){const e=E(),{a,b}=regua,d=metros(e,a,b),c=e.cel;
    tmp.innerHTML=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#fff" stroke-width="3" stroke-dasharray="10 6"/><circle cx="${a.x}" cy="${a.y}" r="6" fill="#fff"/><circle cx="${b.x}" cy="${b.y}" r="6" fill="#fff"/>
      <text x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2-12}" text-anchor="middle" font-size="${F(.4)}" font-weight="900" fill="#fff" stroke="#000" stroke-width="6" paint-order="stroke">${fm(d)} m · ${esc(faixa(e,d))}</text>`}

  /* --- efeitos --- */
  function efPing(p){const e=e0(),c=e.cel;O.som('ping');
    const g=document.createElementNS(NS,'g');g.innerHTML=[0,1,2].map(k=>`<circle cx="${p.x}" cy="${p.y}" r="10" fill="none" stroke="${p.c||'#ff6a13'}" stroke-width="5"><animate attributeName="r" from="${c*.2}" to="${c*2.2}" dur="1.3s" begin="${k*.35}s" fill="freeze"/><animate attributeName="opacity" from="1" to="0" dur="1.3s" begin="${k*.35}s" fill="freeze"/></circle>`).join('')+`<circle cx="${p.x}" cy="${p.y}" r="${c*.16}" fill="${p.c||'#ff6a13'}"><animate attributeName="opacity" values="1;1;0" dur="2.4s" fill="freeze"/></circle>`;
    ef.append(g);setTimeout(()=>g.remove(),2600)}
  /* fx = {de, alvos:[{id,txt,cor}], cor} — projétil do autor até cada alvo, impacto e número subindo */
  function efAtaque(fx){const e=e0(),T=tokens(),de=T.find(t=>t.id===fx.de),c=e.cel;if(!de)return;
    (fx.alvos||[]).forEach((al,k)=>{const t=T.find(x=>x.id===al.id);if(!t)return;
      const g=document.createElementNS(NS,'g');const cr=fx.cor||'#ff6a13',mesmo=t.id===de.id;
      g.innerHTML=(mesmo?'':`<line x1="${de.p.x}" y1="${de.p.y}" x2="${de.p.x}" y2="${de.p.y}" stroke="${cr}" stroke-width="5" stroke-linecap="round" opacity=".9"/><circle r="${c*.16}" fill="#fff" stroke="${cr}" stroke-width="6" cx="${de.p.x}" cy="${de.p.y}"/>`)
        +`<circle class="boom" cx="${t.p.x}" cy="${t.p.y}" r="0" fill="${cr}" fill-opacity=".35" stroke="${cr}" stroke-width="5" opacity="0"/><text x="${t.p.x}" y="${t.p.y-raio(t)-14}" text-anchor="middle" fill="${al.cor||'#fff'}" opacity="0">${esc(al.txt||'')}</text>`;
      ef.append(g);const L=g.querySelector('line'),P=g.querySelector('circle:not(.boom)'),B=g.querySelector('.boom'),X=g.querySelector('text');
      const t0=performance.now()+k*110,dv=mesmo?0:380;
      const passo=n=>{const q=(n-t0)/dv;if(q<0)return requestAnimationFrame(passo);
        if(!mesmo&&q<=1){const ee=1-Math.pow(1-q,3),x=de.p.x+(t.p.x-de.p.x)*ee,y=de.p.y+(t.p.y-de.p.y)*ee;P.setAttribute('cx',x);P.setAttribute('cy',y);L.setAttribute('x2',x);L.setAttribute('y2',y);L.setAttribute('x1',de.p.x+(x-de.p.x)*Math.max(0,q-.35));L.setAttribute('y1',de.p.y+(y-de.p.y)*Math.max(0,q-.35));return requestAnimationFrame(passo)}
        if(P){P.remove();L.remove()}
        const z=(n-t0-dv)/700;if(z<=1){B.setAttribute('r',c*(.3+z*1.1));B.setAttribute('opacity',1-z);X.setAttribute('opacity',Math.min(1,z*4)*(z>.8?(1-z)*5:1));X.setAttribute('y',t.p.y-raio(t)-14-z*c*.9);return requestAnimationFrame(passo)}
        g.remove()};
      requestAnimationFrame(passo)});
    /* tremidinha na mesa */
    vista.animate([{transform:'translate(0,0)'},{transform:'translate(-4px,2px)'},{transform:'translate(3px,-2px)'},{transform:'translate(0,0)'}],{duration:260,delay:380});
  }

  /* --- ponteiro: arrastar, medir, desenhar, pinça --- */
  const pts=new Map();let G=null,ultToque=0;
  const encaixa=(e,p)=>{if(!e.enc)return p;const c=e.cel;return {x:Math.floor(p.x/c)*c+c/2,y:Math.floor(p.y/c)*c+c/2}};
  svg.addEventListener('pointerdown',ev=>{const e=E();if(!e)return;fechaPainel();
    pts.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});try{svg.setPointerCapture(ev.pointerId)}catch(_){}
    if(pts.size===2){const [p1,p2]=[...pts.values()];G={k:'pinca',d0:Math.hypot(p1.x-p2.x,p1.y-p2.y),vb0:{...vb},m0:mundo((p1.x+p2.x)/2,(p1.y+p2.y)/2)};tmp.innerHTML='';return}
    if(pts.size>2)return;
    const w=mundo(ev.clientX,ev.clientY),tk=ev.target.closest?.('[data-tk]')?.dataset.tk,esc_=ctm().a;
    const pan=()=>({k:'pan',c:{x:ev.clientX,y:ev.clientY},vb0:{...vb},s:esc_,mexeu:false});
    if(ferr==='mover'){if(tk&&O.podeMover(tk)){const p=e.pos[tk];G={k:'tk',id:tk,ini:{...p},o:w,mexeu:false}}else if(tk)G={k:'toque',id:tk};else G=pan()}
    else if(ferr==='mira'){if(tk){O.aoMirar&&O.aoMirar(tk);O.som('tic');G={k:'nada'}}else G=pan()}
    else if(ferr==='regua'){regua={a:w,b:w};G={k:'regua'}}
    else if(ferr==='caneta')G={k:'caneta',p:[Math.round(w.x),Math.round(w.y)]};
    else if(ferr==='seta')G={k:'seta',a:w,b:w};
    else if(ferr==='area')G={k:'area',a:w,b:w};
    else if(ferr==='ping'){fazPing(w);G={k:'nada'}}
    else if(ferr==='apaga'){const tr=ev.target.closest?.('[data-tr]'),ar=ev.target.closest?.('[data-ar]');
      if(tr){e.tracos.splice(+tr.dataset.tr,1);O.salvar();O.som('tic');desenha()}else if(ar){e.areas.splice(+ar.dataset.ar,1);ultArea=null;O.salvar();O.som('tic');desenha()}G={k:'nada'}}
  });
  svg.addEventListener('pointermove',ev=>{if(!pts.has(ev.pointerId)||!G)return;pts.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});const e=E();if(!e)return;
    if(G.k==='pinca'){if(pts.size<2)return;auto=false;const [p1,p2]=[...pts.values()],d=Math.hypot(p1.x-p2.x,p1.y-p2.y);const W=e.w*e.cel,nw=Math.min(W*3,Math.max(W*.12,G.vb0.w*G.d0/d)),k=nw/G.vb0.w;
      clearTimeout(zoom.t);zoom.t=setTimeout(()=>{if(!G)desenha()},200);vb={x:0,y:0,w:nw,h:G.vb0.h*k};aplicaVb();const mid=mundo((p1.x+p2.x)/2,(p1.y+p2.y)/2);vb.x=G.m0.x-mid.x;vb.y=G.m0.y-mid.y;aplicaVb();return}
    const w=mundo(ev.clientX,ev.clientY);
    if(G.k==='pan'){const dx=ev.clientX-G.c.x,dy=ev.clientY-G.c.y;if(Math.abs(dx)+Math.abs(dy)>4){G.mexeu=true;auto=false}vb.x=G.vb0.x-dx/G.s;vb.y=G.vb0.y-dy/G.s;aplicaVb()}
    else if(G.k==='tk'){let p={x:G.ini.x+w.x-G.o.x,y:G.ini.y+w.y-G.o.y};p={x:Math.max(0,Math.min(e.w*e.cel,p.x)),y:Math.max(0,Math.min(e.h*e.cel,p.y))};p=encaixa(e,p);
      if(!G.mexeu&&Math.hypot(w.x-G.o.x,w.y-G.o.y)<6)return;G.mexeu=true;G.p=p;
      const el=cena.querySelector(`[data-tk="${CSS_ESC(G.id)}"]`);if(el)el.setAttribute('transform',`translate(${p.x} ${p.y})`);
      const d=metros(e,G.ini,p);tmp.innerHTML=`<line x1="${G.ini.x}" y1="${G.ini.y}" x2="${p.x}" y2="${p.y}" stroke="#fff" stroke-width="3" stroke-dasharray="4 8" stroke-linecap="round" opacity=".8"/><circle cx="${G.ini.x}" cy="${G.ini.y}" r="${e.cel*.42}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="5 5"/><text x="${p.x}" y="${p.y-e.cel*.75}" text-anchor="middle" font-size="${F(.36)}" font-weight="900" fill="#fff" stroke="#000" stroke-width="5" paint-order="stroke">${fm(d)} m</text>`}
    else if(G.k==='regua'){regua.b=w;desenhaRegua()}
    else if(G.k==='caneta'){const l=G.p.length;if(Math.hypot(w.x-G.p[l-2],w.y-G.p[l-1])<3)return;G.p.push(Math.round(w.x),Math.round(w.y));let d='';for(let k=0;k<G.p.length;k+=2)d+=(k?'L':'M')+G.p[k]+' '+G.p[k+1];tmp.innerHTML=`<path d="${d}" fill="none" stroke="${cor}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`}
    else if(G.k==='seta'){G.b=w;tmp.innerHTML=`<line x1="${G.a.x}" y1="${G.a.y}" x2="${w.x}" y2="${w.y}" stroke="${cor}" stroke-width="7" stroke-linecap="round" marker-end="${ponta(cor)}"/><text x="${w.x}" y="${w.y-16}" text-anchor="middle" font-size="${F(.32)}" font-weight="800" fill="#fff" stroke="#000" stroke-width="5" paint-order="stroke">${fm(metros(e,G.a,w))} m</text>`}
    else if(G.k==='area'){G.b=w;const A=fazArea(G.a,w);const ds=tokens().filter(t=>!t.caido&&dentro(e,A,t.p,raio(t)*.6));
      tmp.innerHTML=`<g fill="${cor}" fill-opacity=".22" stroke="${cor}" stroke-width="3">${formaArea(e,A)}</g><text x="${w.x}" y="${w.y-16}" text-anchor="middle" font-size="${F(.32)}" font-weight="800" fill="#fff" stroke="#000" stroke-width="5" paint-order="stroke">${fm(A.r/e.cel*e.m)} m · ${ds.length} dentro</text>`}
  });
  const solta=ev=>{if(!pts.has(ev.pointerId))return;pts.delete(ev.pointerId);const e=E();if(!G||!e){G=null;return}
    if(G.k==='pinca'){if(pts.size<1)G=null;return}
    const g=G;G=null;
    if(g.k==='tk'){tmp.innerHTML='';if(g.mexeu&&g.p){const r=e.rastro[g.id]||(e.rastro[g.id]=[]);r.push([Math.round(g.ini.x),Math.round(g.ini.y)]);if(r.length>8)r.shift();e.pos[g.id]={x:Math.round(g.p.x),y:Math.round(g.p.y)};O.som('solta');O.salvar();desenha()}else seleciona(g.id)}
    else if(g.k==='toque')seleciona(g.id);
    else if(g.k==='pan'&&!g.mexeu){const ag=Date.now();if(ag-ultToque<320)fazPing(mundo(ev.clientX,ev.clientY));else if(sel||ultArea){sel=null;ultArea=null;O.aoSelecionar&&O.aoSelecionar(null);desenha()}ultToque=ag}
    else if(g.k==='caneta'){tmp.innerHTML='';if(g.p.length>=4){e.tracos.push({k:'p',c:cor,p:simplifica(g.p,1.6)});if(e.tracos.length>120)e.tracos.shift();O.salvar();desenha()}}
    else if(g.k==='seta'){tmp.innerHTML='';if(Math.hypot(g.b.x-g.a.x,g.b.y-g.a.y)>e.cel*.4){e.tracos.push({k:'s',c:cor,p:[g.a.x,g.a.y,g.b.x,g.b.y].map(Math.round)});O.salvar();desenha()}}
    else if(g.k==='area'){tmp.innerHTML='';if(Math.hypot(g.b.x-g.a.x,g.b.y-g.a.y)>e.cel*.3){const A=fazArea(g.a,g.b);e.areas.push(A);if(e.areas.length>30)e.areas.shift();ultArea={i:e.areas.length-1,A};O.salvar();desenha()}}
  };
  svg.addEventListener('pointerup',solta);svg.addEventListener('pointercancel',solta);
  svg.addEventListener('wheel',ev=>{ev.preventDefault();zoom(ev.deltaY>0?1.12:1/1.12,ev.clientX,ev.clientY)},{passive:false});
  const fazArea=(a,b)=>({k:areaK,c:cor,x:Math.round(a.x),y:Math.round(a.y),r:Math.round(Math.hypot(b.x-a.x,b.y-a.y)),a:r1(Math.atan2(b.y-a.y,b.x-a.x)*100)/100});
  function fazPing(w){const e=E();e.ping={x:Math.round(w.x),y:Math.round(w.y),t:Date.now(),c:cor};ultPing=e.ping.t;efPing(e.ping);O.salvar()}
  function seleciona(id){sel=sel===id?null:id;ultArea=null;O.som('tic');O.aoSelecionar&&O.aoSelecionar(sel);desenha()}

  /* --- atalhos de teclado (só quando a mesa está visível) --- */
  const tecla=ev=>{if(!R.isConnected||!R.offsetParent)return;const tg=ev.target;if(tg&&(tg.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(tg.tagName)))return;if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
    const k={v:'mover',m:'mira',r:'regua',p:'caneta',s:'seta',a:'area',g:'ping',e:'apaga'}[ev.key.toLowerCase()];if(k){ev.preventDefault();ev.stopPropagation();escolhe(k)}};
  document.addEventListener('keydown',tecla,true);

  /* --- painéis: ajustes e formação --- */
  function fechaPainel(){if(painel){painel.remove();painel=null}}
  function abrePainel(qual){fechaPainel();const e=E();if(!e)return;O.som('tic');painel=document.createElement('div');painel.className='msPainel';vista.append(painel);
    painel.addEventListener('pointerdown',ev=>ev.stopPropagation());
    if(qual==='formacao'){const lados=[...new Set(O.tokens().filter(t=>!t.dono).map(t=>t.lado||'a'))];const F=[['linha','Linha'],['cunha','Cunha'],['coluna','Coluna'],['escudo','Frente e retaguarda'],['circulo','Círculo'],['solto','Espalhado']];const esc_={};lados.forEach(l=>esc_[l]=l==='a'?'cunha':'linha');
      const r=()=>{painel.innerHTML=`<h3>FORMAÇÃO</h3><p>Monta cada lado de frente pro outro, no meio da mesa. Depois é só arrastar quem quiser ajustar.</p>
        ${lados.map(l=>`<label>${esc(O.lados[l]||l)}</label><div class="esc">${F.map(([k,n])=>`<button data-fl="${l}" data-fk="${k}" class="${esc_[l]===k?'on':''}">${n}</button>`).join('')}</div>`).join('')}
        <label>Distância entre os grupos (m)<input type="number" id="msFd" min="1" value="${Math.round(e.w*e.m*.45)}"></label>
        <label>Espaço entre aliados (m)<input type="number" id="msFe" min=".5" step=".5" value="${fm(e.m*1.2).replace(',','.')}"></label>
        <div class="bts"><button class="pri" id="msFok">Aplicar</button><button id="msFx">Fechar</button></div>`;
        painel.querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>{esc_[b.dataset.fl]=b.dataset.fk;O.som('tic');r()});
        painel.querySelector('#msFx').onclick=fechaPainel;
        painel.querySelector('#msFok').onclick=()=>{const D=Math.max(1,+painel.querySelector('#msFd').value)/e.m*e.cel,P=Math.max(.5,+painel.querySelector('#msFe').value)/e.m*e.cel,cx=e.w*e.cel/2,cy=e.h*e.cel/2;
          lados.forEach((l,k)=>{const ts=O.tokens().filter(t=>(t.lado||'a')===l&&!t.dono&&!t.caido),dir=k===0?1:-1;const pos=formacao(esc_[l],ts.length,cx-dir*D/2,cy,dir,Math.max(P,e.cel*1.25)*Math.max(1,...ts.map(t=>+t.tam||1)));
            ts.forEach((t,i)=>{const p=pos[i];e.pos[t.id]={x:Math.max(e.cel/2,Math.min(e.w*e.cel-e.cel/2,p.x)),y:Math.max(e.cel/2,Math.min(e.h*e.cel-e.cel/2,p.y))}})});
          /* parceiros colam no dono */
          O.tokens().filter(t=>t.dono&&e.pos[t.dono]).forEach(t=>{const a=e.pos[t.dono];e.pos[t.id]={x:a.x+(a.x<cx?-1:1)*e.cel*.8,y:a.y+e.cel*.7}});
          e.rastro={};O.salvar();O.som('solta');fechaPainel();vb=null;desenha()}};r();return}
    const r=()=>{painel.innerHTML=`<h3>MESA</h3>
      <label>Fundo</label><div class="fund"><button data-fu="" class="${!e.fundo?'on':''}" style="background:${esc(e.fundoCor)}">Liso</button>${O.presets.map(p=>`<button data-fu="${esc(p.u)}" class="${e.fundo===p.u?'on':''}" style="background-image:url('${esc(p.u)}')">${esc(p.n)}</button>`).join('')}<button data-fu="?" class="${e.fundo&&e.fundo.startsWith('data:')?'on':''}">⬆ Enviar</button></div>
      <div class="lin"><label>Cor do chão<input type="color" id="msCo" value="${esc(e.fundoCor)}"></label><label>Escurecer<input type="range" id="msEs" min="0" max=".8" step=".05" value="${e.escuro}"></label></div>
      <div class="lin"><label>Grade<select id="msGr">${[['quad','Quadrada'],['hex','Hexagonal'],['nada','Sem grade']].map(([k,n])=>`<option value="${k}"${e.grade===k?' selected':''}>${n}</option>`).join('')}</select></label><label>1 quadrado = (m)<input type="number" id="msM" min=".1" step=".5" value="${e.m}"></label></div>
      <div class="lin"><label>Largura (quadrados)<input type="number" id="msW" min="6" max="200" value="${e.w}"></label><label>Altura (quadrados)<input type="number" id="msH" min="6" max="200" value="${e.h}"></label></div>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="msEn"${e.enc?' checked':''}> Encaixar as peças na grade</label>
      <label>Faixas de alcance (metros e nome, uma por linha)<textarea id="msFa" rows="4" style="width:100%;padding:6px 9px;border-radius:8px;border:1px solid var(--msLin);background:#0d0c11;color:var(--msTx);font:500 14px var(--body,system-ui)">${e.faixas.map(([m,n])=>m+' '+n).join('\n')}</textarea></label>
      <div class="bts"><button class="pri" id="msOk">Salvar</button><button id="msLd">Limpar desenhos</button><button id="msLr">Limpar rastros</button><button id="msXx">Fechar</button></div>`;
      painel.querySelectorAll('[data-fu]').forEach(b=>b.onclick=()=>{const u=b.dataset.fu;if(u!=='?'){e.fundo=u;O.salvar();desenha();r();return}
        const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;let url;try{url=O.encolhe?await O.encolhe(f):await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(f)})}catch(_){return}
          e.fundo=url;/* ajusta a proporção da mesa à imagem */const im=new Image();im.onload=()=>{const q=im.naturalWidth/im.naturalHeight;e.h=Math.max(6,Math.round(e.w/q));vb=null;O.salvar();desenha();r()};im.src=url};inp.click()});
      painel.querySelector('#msXx').onclick=fechaPainel;
      painel.querySelector('#msLd').onclick=()=>{e.tracos=[];e.areas=[];ultArea=null;O.salvar();desenha()};
      painel.querySelector('#msLr').onclick=()=>{e.rastro={};O.salvar();desenha()};
      painel.querySelector('#msOk').onclick=()=>{const q=s=>painel.querySelector(s);const ow=e.w,oh=e.h;
        e.fundoCor=q('#msCo').value;e.escuro=+q('#msEs').value;e.grade=q('#msGr').value;e.m=Math.max(.1,+q('#msM').value||1.5);e.w=Math.max(6,Math.min(200,+q('#msW').value|0));e.h=Math.max(6,Math.min(200,+q('#msH').value|0));e.enc=q('#msEn').checked;
        const fa=q('#msFa').value.split('\n').map(l=>l.trim().match(/^([\d.,]+)\s+(.+)$/)).filter(Boolean).map(m=>[+m[1].replace(',','.'),m[2].trim()]).filter(x=>x[0]>0).sort((a,b)=>a[0]-b[0]);if(fa.length)e.faixas=fa;
        if(ow!==e.w||oh!==e.h){for(const p of Object.values(e.pos)){p.x=Math.min(p.x,e.w*e.cel-e.cel/2);p.y=Math.min(p.y,e.h*e.cel-e.cel/2)}vb=null}
        O.salvar();O.som('solta');fechaPainel();desenha()};
      painel.querySelector('#msEs').oninput=ev=>{e.escuro=+ev.target.value;desenha()};};
    r()}
  const CSS_ESC=s=>window.CSS&&CSS.escape?CSS.escape(s):String(s).replace(/"/g,'\\"');

  rBarra();
  const ro=new ResizeObserver(()=>{if(vb)aplicaVb()});ro.observe(vista);
  return {desenha,efeito:fx=>{const e=E();if(!e)return;e.fx=Object.assign({t:Date.now()},fx);ultFx=e.fx.t;efAtaque(e.fx)},
    seleciona:id=>{sel=id;desenha()},enquadra:()=>{vb=null;desenha()},elemento:R,
    destroi(){vivo=false;document.removeEventListener('keydown',tecla,true);ro.disconnect();host.innerHTML=''}};
}
return {novo,monta,metros,faixa,dentro,formacao};
})();
if(typeof window!=='undefined')window.Mesa=Mesa;
