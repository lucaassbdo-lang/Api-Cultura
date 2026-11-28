/* ===================== MESA TÁTICA NA ARENA ===================== */
const MESA_FUNDOS=[{n:'Campo de treino',u:'assets/bm-treino.webp'},{n:'Ponte na névoa',u:'assets/bm-ponte.webp'},{n:'Floresta',u:'assets/bm-floresta.webp'},{n:'Arena do Exame',u:'assets/bm-exame.webp'}];
const COR_ATQ={katon:'#ff6a13',fuuton:'#7bd389',raiton:'#f5d76e',doton:'#c9a46a',suiton:'#4cc3ff',genjutsu:'#c08cff',cura:'#7bd389',escudo:'#4cc3ff',alem:'#ff3b3b',soco:'#f4efe6',arma:'#d9d4cc',tecnica:'#ffb072',jutsu:'#ff6a13'};
let arMesa=null,arMesaHost=null,tMesa=0;
const mesaVisivel=()=>cfg.arMesa!==0;
function mesaDoAR(){if(!AR)return null;if(!AR.mesa)AR.mesa=Mesa.novo({w:32,h:20,fundo:MESA_FUNDOS[0].u,escuro:.15});return AR.mesa}
function montaMesaAR(){
  if(arMesa)return;
  arMesaHost=document.createElement('section');arMesaHost.className='arMesa';
  arMesa=Mesa.monta(arMesaHost,{
    estado:mesaDoAR,
    salvar:()=>{clearTimeout(tMesa);tMesa=setTimeout(()=>{if(AR)salvaAR()},250)},
    tokens:()=>{if(!AR)return[];const vez=MOTOR.daVez(AR);return AR.comb.map(c=>{const f=c.fichaId&&fichas.find(x=>x.id===c.fichaId);
      return {id:c.id,nome:c.nome,cor:c.cor||(c.lado==='a'?'#4cc3ff':'#d7263d'),rot:c.kanji||'忍',img:c.ret||f?.ret||'',lado:c.lado,vida:c.vida,vidaMax:c.st.vidaMax,ck:c.ck,ckMax:c.st.ckMax,caido:c.caido,vez:!!(vez&&vez.id===c.id),oculto:!!c.oculto,dono:c.mestreDe||null,tam:c.chefe?1.5:c.mestreDe?.72:1}})},
    podeMover:id=>podeMexer(MOTOR.achar(AR,id)),
    mestre:()=>ehMestre(),
    alvos:()=>arAcao.alvos,
    aoMirar:id=>{const A=arAcao;A.alvos=A.alvos.includes(id)?A.alvos.filter(x=>x!==id):[...A.alvos,id];rArena()},
    aoSelecionar:id=>{const c=id&&MOTOR.achar(AR,id);if(c&&!c.caido&&podeMexer(c)&&arAcao.autor!==id){arAcao.autor=id;arAcao.nomeTec='';rArena()}},
    aoArea:ids=>{arAcao.alvos=ids;toast(ids.length+' alvo(s) marcados pela área.');rArena()},
    rodada:()=>AR?.rodada||1,
    som:t=>t==='ping'?sfx('gongo'):t==='solta'?toca('aba'):toca('aba'),
    presets:MESA_FUNDOS,
    encolhe:f=>new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/webp',.78))};im.onerror=no;im.src=fr.result};fr.readAsDataURL(f)}),
    lados:{a:'Aliados',i:'Inimigos'}
  });
}
/* depois de cada desenho da arena, a mesa volta pro lugar (sem perder zoom nem ferramenta) */
{const _r=rArena;rArena=function(){
  if(arMesaHost&&arMesaHost.parentNode)arMesaHost.remove();
  _r();
  const topo=$('#arCorpo .arTopoInfo');
  if(!AR||!topo){if(arMesa){arMesa.destroi();arMesa=null;arMesaHost=null}return}
  const bt=document.createElement('button');bt.className='bt'+(mesaVisivel()?' on':'');bt.id='arVerMesa';bt.textContent=mesaVisivel()?'▣ Mesa':'▢ Mesa';bt.title='Mostrar ou esconder a mesa tática';
  bt.onclick=()=>{cfg.arMesa=mesaVisivel()?0:1;salvaCfg();toca('aba');rArena()};topo.append(bt);
  if(!mesaVisivel())return;
  montaMesaAR();topo.after(arMesaHost);arMesa.desenha();
}}
/* distância de quem age até cada alvo, na prévia da ação */
{const _p=previa;previa=function(autor){let s=_p(autor);const M=AR?.mesa;if(!M||!arAcao.alvos.length)return s;const pa=M.pos[autor.id];if(!pa)return s;
  const ds=arAcao.alvos.map(id=>{const a=MOTOR.achar(AR,id),pb=M.pos[id];if(!a||!pb||id===autor.id)return '';const d=Mesa.metros(M,pa,pb);return `${esc(a.nome)} a ${String(Math.round(d*10)/10).replace('.',',')} m (${esc(Mesa.faixa(M,d))})`}).filter(Boolean);
  return ds.length?s+'<br><span class="aDist">📏 '+ds.join(' · ')+'</span>':s}}
/* efeito na mesa quando uma ação resolve: projétil, impacto e número (todo mundo online vê) */
{const _agir=MOTOR.agir;MOTOR.agir=function(A,o){
  const ids=[...(o.alvos||[])],antes={};ids.forEach(id=>{const c=MOTOR.achar(A,id);if(c)antes[id]={v:c.vida,e:c.escudo.v}});
  const r=_agir(A,o);
  try{if(r&&r.ok&&A.mesa&&ids.length){const t=o.tipo,cor=COR_ATQ[o.elem]||COR_ATQ[t]||'#ff6a13';
    const alvos=ids.map(id=>{const c=MOTOR.achar(A,id),b=antes[id];if(!c||!b)return null;
      if(t==='cura'){const g=c.vida-b.v;return {id,txt:g>0?'+'+fmt(g):'cheio',cor:'#7bd389'}}
      if(t==='escudo'){const g=c.escudo.v-b.e;return {id,txt:'⛨ '+fmt(Math.max(0,g)),cor:'#8fd8ff'}}
      const d=(b.v+b.e)-(c.vida+c.escudo.v);return {id,txt:d>0?'−'+fmt(d):'defendeu',cor:d>0?(c.caido?'#ff4d4d':'#ffd2b0'):'#cfd8ff'}}).filter(Boolean);
    A.mesa.fx={t:Date.now(),de:o.autor,alvos,cor}}}catch(e){}
  return r}}
