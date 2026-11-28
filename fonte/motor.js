/* ===== motor da arena: regras puras, sem tela (dá pra testar no node) ===== */
const MOTOR=(()=>{
const RKM={D:[.7,50],C:[1,150],B:[1.2,300],A:[1.5,600],S:[2,1000]};
const d20=()=>1+Math.floor(Math.random()*20);
const clone=o=>JSON.parse(JSON.stringify(o));
const vivo=c=>c&&!c.caido;
/* qual tipo de ação ganha o +2 da classe */
const CLS_TIPO={ken:['arma'],tai:['soco','tecnica'],nin:['jutsu'],gen:['genjutsu'],iya:['cura'],kug:['arma','tecnica'],kag:['arma','soco'],chi:[],shi:[],bar:[]};
const TIPOS={soco:'Soco',arma:'Arma',tecnica:'Técnica física',jutsu:'Jutsu',genjutsu:'Genjutsu',cura:'Cura',escudo:'Escudo',plano:'Preparar plano',leitura:'Leitura de combate',alem:'Além do Limite'};
const DEFS={nenhuma:'Sem defesa',esquiva:'Desviar',bloqueio:'Defender',kawarimi:'Kawarimi',negar:'Negar',aparar:'Aparar (Kenjutsu)',madeira:'Escudo de Madeira (Kugutsu)'};
const FISICO=['soco','arma','tecnica'];
const ESTAGIOS={I:[.2,.10,0,12],II:[.4,.20,0,14],III:[.7,.35,1,16],IV:[1,.5,1,18],V:[1.5,1,1,20]};/* dano, escudo, ação extra, DT */
const MAESTRIA={Iniciante:[1.5,-2],'Intermediário':[1,0],'Avançado':[.75,1],'Oculto I':[.75,1],'Oculto II':[.75,1]};

/* monta um lutador a partir dos números já calculados da ficha */
function lutador(o){
  const st=o.st;
  return {id:o.id,nome:o.nome,lado:o.lado||'a',chefe:!!o.chefe,dono:o.dono||null,ret:o.ret||'',cor:o.cor||'',kanji:o.kanji||'',fichaId:o.fichaId||null,mestreDe:o.mestreDe||null,parceiro:o.parceiro||'',
    nv:o.nv||1,st,vida:o.vida??st.vidaMax,ck:o.ck??st.ckMax,escudo:{v:0,t:0},cond:[],seq:0,caido:false,
    impeto:0,oculto:false,marcas:{},adapt:{},postura:'',planos:0,buffs:[],modo:null,quedas:0,usos:{}};
}
function novaArena(nome){return {id:'a'+Date.now().toString(36),nome:nome||'Arena',rodada:1,ini:'a',vez:0,ordem:[],comb:[],log:[],rev:0}}
function ordem(A){
  const v=A.comb.filter(c=>vivo(c)&&!c.mestreDe),al=v.filter(c=>c.lado==='a'),ini=v.filter(c=>c.lado==='i');
  const chefes=ini.filter(c=>c.chefe),resto=ini.filter(c=>!c.chefe);
  const prim=A.ini==='i'?ini:al,seg=A.ini==='i'?al:ini;
  if(chefes.length&&al.length){ /* chefe intercalado: P1 → chefe → P2 → chefe… */
    const o=[];al.forEach((p,i)=>{o.push(p.id);o.push(chefes[i%chefes.length].id)});
    if(A.ini==='i'){o.unshift(o.pop())}
    return [...o,...resto.map(c=>c.id)];
  }
  return [...prim.map(c=>c.id),...seg.map(c=>c.id)];
}
const achar=(A,id)=>A.comb.find(c=>c.id===id);
const daVez=A=>achar(A,A.ordem[A.vez]);
/* marionete e parceiro agem no turno do dono */
const turnoDe=(A,c)=>{const v=daVez(A);return !!v&&(v.id===c.id||c.mestreDe===v.id)};
function log(A,t){A.log.push({t,em:Date.now(),r:A.rodada});if(A.log.length>400)A.log.splice(0,A.log.length-400)}
const temC=(c,n)=>c.cond.some(k=>k.n===n);
function poeCond(c,n,t,extra){const k=c.cond.find(x=>x.n===n);if(k){k.t=Math.max(k.t,t);if(extra)Object.assign(k,extra)}else c.cond.push(Object.assign({n,t},extra||{}))}
const camadas=c=>c.cond.find(k=>k.n==='Em genjutsu')?.c||0;

/* queda: d20 contra DT 10, +1 a cada queda, teto 20 */
function zerou(A,c,L){
  if(c.vida>0||c.caido)return;
  c.quedas=(c.quedas||0)+1;const dt=Math.min(20,9+c.quedas),d=d20();
  if(d>=dt){c.vida=1;L(`   ☠ ${c.nome} zerou e testou queda: d20=${d} contra DT ${dt}. Ficou de pé com 1 de vida.`)}
  else{c.caido=true;L(`   ☠ ${c.nome} zerou e testou queda: d20=${d} contra DT ${dt}. Caiu.`)}
}

/* começo do turno de alguém: condições pingam, modo testa controle */
function comecaTurno(A,c){
  if(!vivo(c))return;
  c.seq=0;c.usos.folha=false;const msgs=[];const L=t=>log(A,t);
  for(const k of c.cond){
    let p=0;if(k.n==='Sangrando'||k.n==='Queimado (Katon)')p=.03;if(k.n==='Envenenado')p=.05;
    if(p){const d=Math.round(c.st.vidaMax*p);c.vida=Math.max(0,c.vida-d);msgs.push(`${k.n} −${d}`)}
  }
  /* Colmeia: os insetos drenam o chakra de quem está Marcado e levam pro Aburame */
  const mk=c.cond.find(k=>k.n==='Marcado');
  if(mk){const ab=A.comb.find(x=>x.id===mk.por&&vivo(x));
    if(ab&&!(ab.colmeiaOff>0)){const g=Math.min(c.ck,mk.dreno||100);c.ck-=g;ab.ck=Math.min(ab.st.ckMax,ab.ck+g);msgs.push(`Marcado: os insetos drenam ${g} chakra (vão pra ${ab.nome})`)}
    else msgs.push('Marcado, mas a colmeia está fora de combate')}
  if(c.colmeiaOff>0){c.colmeiaOff--;if(!c.colmeiaOff)L(`🐛 A colmeia de ${c.nome} se recupera.`)}
  /* marionetes custam chakra pra manter */
  const fios=A.comb.filter(m=>m.mestreDe===c.id&&vivo(m)&&m.parceiro==='marionete');
  if(fios.length){const g=30*fios.length;c.ck=Math.max(0,c.ck-g);msgs.push(`fios −${g} chakra`)}
  if(c.modo){const [,,,dt]=ESTAGIOS[c.modo.est];const d=d20();msgs.push(`Controle do estágio ${c.modo.est}: d20=${d} contra DT ${dt}${d>=dt?' (no controle)':' (FALHOU: o poder escapa, mestre decide)'}`)}
  if(msgs.length)L(`⏱ ${c.nome}: ${msgs.join(', ')}.`);
  if(c.vida<=0){const ls=[];zerou(A,c,t=>ls.push(t));ls.forEach(L)}
  if(temC(c,'Atordoado'))L(`💫 ${c.nome} está Atordoado: perde as ações deste turno (ainda se defende).`);
  if(temC(c,'Paralisado (Raiton)'))L(`⚡ ${c.nome} está Paralisado: perde 1 ação neste turno.`);
}
/* fim do turno: as durações contam aqui, depois do efeito valer */
function fimTurno(A,c){
  if(!c)return;
  const tick=x=>{x.cond.forEach(k=>{if(k.t<90)k.t--});x.cond=x.cond.filter(k=>k.t>0);if(x.escudo.t>0){x.escudo.t--;if(!x.escudo.t)x.escudo.v=0}};
  tick(c);A.comb.filter(m=>m.mestreDe===c.id).forEach(tick);
  if(c.modo){c.modo.t--;if(c.modo.t<=0){log(A,`⇣ ${c.nome} sai do estágio ${c.modo.est} e fica Exausto.`);c.modo=null;poeCond(c,'Exausto',2)}}
}
function iniciar(A){A.ordem=ordem(A);A.vez=0;A.rodada=1;A.comb.forEach(c=>{c.seq=0});const c=daVez(A);log(A,`⚔ Começou a luta. Rodada 1.`);if(c){log(A,`▶ Vez de ${c.nome}.`);comecaTurno(A,c)}return A}
function proximo(A){
  if(!A.ordem.length)return iniciar(A);
  fimTurno(A,daVez(A));
  let i=A.vez+1;
  while(i<A.ordem.length&&!vivo(achar(A,A.ordem[i])))i++;
  if(i>=A.ordem.length){A.rodada++;A.ordem=ordem(A);i=0;log(A,`— Rodada ${A.rodada} —`)}
  if(!A.ordem.length)return A;
  A.vez=i;
  const c=daVez(A);if(c){log(A,`▶ Vez de ${c.nome}.`);comecaTurno(A,c);A.comb.filter(m=>m.mestreDe===c.id).forEach(m=>{m.seq=0})}
  return A;
}
function acoesDe(c){if(c.mestreDe)return 1;let n=c.st.acoes||1;if(c.modo)n+=ESTAGIOS[c.modo.est][2];if(temC(c,'Paralisado (Raiton)'))n--;if(temC(c,'Atordoado'))n=0;if(temC(c,'Exausto'))n=Math.min(n,1);return Math.max(0,n)}
const cap=x=>Math.min(5,x);
/* penalidades que valem em qualquer dado do lutador */
function penal(c,nota){let p=0;
  if(c.st.cls==='nin'&&c.ck<c.st.ckMax*.2){p-=2;nota.push('−2 Exaustão')}
  const cm=camadas(c);if(cm){p-=2*cm;nota.push(`−${2*cm} genjutsu (${cm} camada${cm>1?'s':''})`)}
  if(temC(c,'Bisturi')&&nota._fis){p-=2;nota.push('−2 Bisturi')}
  return p}
function usaBuff(c,nota){if(!c.buffs?.length)return 0;const b=c.buffs.shift();nota.push(`${b.v>0?'+':''}${b.v} plano`);return b.v}
function bonusAtaque(A,autor,tipo,extra,alvo,o){
  o=o||{};let b=0;const nota=[];nota._fis=FISICO.includes(tipo);
  if(turnoDe(A,autor)&&!autor.mestreDe){b+=1;nota.push('+1 dono')}
  const cls=autor.st.cls,desarmado=temC(autor,'Desarmado');
  if(cls==='bar'){b+=1;nota.push('+1 Baransu')}
  else if((CLS_TIPO[cls]||[]).includes(tipo)&&!(cls==='ken'&&desarmado)){b+=2;nota.push('+2 classe')}
  if(cls==='bar'&&alvo&&autor.adapt[alvo.id]){const a=1+(autor.st.assin||0);b+=a;nota.push(`+${a} Adaptação`)}
  if(alvo&&temC(alvo,'Lido')){b+=1;nota.push('+1 Leitura')}
  const m=MAESTRIA[o.maestria];if(m&&m[1]){b+=m[1];nota.push(`${m[1]>0?'+':''}${m[1]} maestria`)}
  if(extra){b+=extra;nota.push((extra>0?'+':'')+extra+' extra')}
  b=cap(b);
  b+=penal(autor,nota);
  if(!o.previa){const bf=usaBuff(autor,nota);b+=bf}
  const pen=SEQ.pen*(autor.seq||0);if(pen)nota.push('−'+pen+' sequência');
  if(temC(autor,'Cego'))nota.push('cego');
  return {b:b-pen,nota};
}
function bonusDefesa(A,alvo,tipo,extra,atk,o){
  let b=0;const nota=[];
  if(temC(alvo,'Guarda quebrada')){nota.push('guarda quebrada')}
  else{
    if(alvo.st.cls==='shi'){b+=2;nota.push('+2 classe')}
    if(alvo.st.cls==='bar'){b+=1;nota.push('+1 Baransu')}
    if(tipo==='aparar'&&alvo.st.cls==='ken'&&!temC(alvo,'Desarmado')){b+=2;nota.push('+2 classe')}
    if(tipo==='esquiva'&&alvo.st.passo){b+=alvo.st.passo;nota.push('+'+alvo.st.passo+' Passo Fantasma')}
    if(alvo.st.cls==='bar'&&atk&&alvo.adapt[atk.id]){const a=1+(alvo.st.assin||0);b+=a;nota.push(`+${a} Adaptação`)}
  }
  if(extra){b+=extra;nota.push((extra>0?'+':'')+extra+' extra')}
  b=cap(b);
  if(temC(alvo,'Exposto')){b-=2;nota.push('−2 Exposto')}
  b+=penal(alvo,nota);if(!(o&&o.previa))b+=usaBuff(alvo,nota);
  return {b,nota};
}
function danoBase(autor,tipo,rank){
  const m=RKM[rank]?.[0]??1,s=autor.st;
  if(tipo==='soco')return s.soco;if(tipo==='arma')return s.arma;
  if(tipo==='tecnica')return s.soco*m;if(tipo==='jutsu')return s.jut*m;if(tipo==='genjutsu')return s.gen*m;
  if(tipo==='cura')return s.cura*m;if(tipo==='escudo')return 12*s.nin*m;return 0;
}
function custo(tipo,rank,autor,maestria){
  const c=RKM[rank]?.[1]??0;let v=0;
  if(tipo==='tecnica')v=c/2;else if(['jutsu','genjutsu','cura','escudo'].includes(tipo))v=c;
  if(!v)return 0;
  const m=MAESTRIA[maestria];if(m)v*=m[0];
  if(autor){const cls=autor.st.cls,as=autor.st.assin||0;
    if(cls==='tai'&&(tipo==='jutsu'||tipo==='genjutsu'))v*=2;
    if(cls==='nin'&&tipo==='jutsu')v*=as>=2?.7:.9;}
  return Math.round(v);
}
const COND_EL={katon:['Queimado (Katon)',2],raiton:['Paralisado (Raiton)',1],suiton:['Encharcado (Suiton)',99]};
const ESTILO_KEN={rapido:'Rápido',pesado:'Pesado (+0,3x)',defensivo:'Defensivo',elemental:'Elemental'};

/* Aburame: Marca (1 por alvo, 3 turnos) e Katon queimando a colmeia */
function marca(A,ab,alvo,acao,L){
  const grande=acao.nomeTec==='Kidaichū',dr=grande?ABURAME.drenoGrande:ABURAME.dreno;
  const k=alvo.cond.find(x=>x.n==='Marcado');
  if(k){k.t=ABURAME.dura;k.por=ab.id;k.dreno=Math.max(k.dreno||0,dr)}else alvo.cond.push({n:'Marcado',t:ABURAME.dura,por:ab.id,dreno:dr});
  alvo.cond=alvo.cond.filter(x=>!['Furtivo','Oculto'].includes(x.n));if(alvo.oculto)alvo.oculto=false;
  L(`   ↳ ${alvo.nome} fica Marcado (${ABURAME.dura} turnos, drena ${dr} de chakra por turno).`)}
function queimaColmeia(A,ab,L){
  let n=0;for(const c of A.comb)for(const k of c.cond)if(k.n==='Marcado'&&k.por===ab.id)n++;
  for(const c of A.comb)c.cond=c.cond.filter(k=>!(k.n==='Marcado'&&k.por===ab.id));
  ab.colmeiaOff=1;L(`   🔥 O Katon queima a colmeia de ${ab.nome}: ${n} Marca(s) somem e a drenagem fica bloqueada por 1 turno.`)}

/* ---------- prévia (não gasta nada): bônus, chances e dano esperado contra UM alvo ---------- */
function previa(A,autor,acao,alvo){
  const tipo=acao.tipo,rank=acao.rank||'C',fis=FISICO.includes(tipo),r={};
  const ba=bonusAtaque(A,autor,tipo,+acao.extra||0,alvo,{maestria:acao.maestria,previa:true});
  r.atk=ba;r.base=Math.round(danoBase(autor,tipo,rank));r.custo=custo(tipo,rank,autor,acao.maestria);
  const df=(acao.def||{})[alvo.id]||{tipo:'nenhuma'};let dt=df.tipo||'nenhuma';
  const oculto=autor.oculto||acao.ocultoMarca;
  if(oculto&&!['nenhuma','kawarimi'].includes(dt))dt='nenhuma';
  if(dt==='negar'&&!['jutsu','genjutsu'].includes(tipo))dt='nenhuma';
  if(dt==='aparar'&&(alvo.st.cls!=='ken'||!fis))dt='nenhuma';
  if(dt==='esquiva'&&temC(alvo,'Preso'))dt='nenhuma';
  r.dt=dt;
  r.def=dt!=='nenhuma'&&dt!=='madeira'?bonusDefesa(A,alvo,dt,df.extra||0,autor,{previa:true}):null;
  /* chances: enumera o d20 do ataque e o da defesa (ou usa o valor digitado) */
  const critMin=oculto&&autor.st.cls==='kag'?18:20,pr={erro:0,evitou:0,raspao:0,acerto:0,bloq:0};
  const ds=acao.dAtk?[+acao.dAtk]:Array.from({length:20},(_,i)=>i+1),es=dt==='nenhuma'?[0]:(df.d?[+df.d]:Array.from({length:20},(_,i)=>i+1));
  for(const atk of ds)for(const dd of es){
    const crit=atk>=critMin,totA=Math.max(0,atk+ba.b);let res='acerto';
    if(atk===1)res='erro';
    else if(dt!=='nenhuma'&&dt!=='madeira'){const totD=Math.max(0,dd+r.def.b);
      if(crit)res=dt==='bloqueio'?'bloq':'acerto';else if(totD>totA)res=dt==='bloqueio'?'bloq':'evitou';else if(totD===totA)res='raspao';else res=dt==='bloqueio'?'bloq':'acerto'}
    pr[res]++}
  const n=ds.length*es.length;for(const k in pr)pr[k]=Math.round(pr[k]/n*100);r.pr=pr;
  /* dano em cada resultado (mesma ordem do golpe de verdade, sem sorteio) */
  const dano=(res,crit)=>{
    let d=danoBase(autor,tipo,rank);const P=[['dano base',Math.round(d)]];
    const m=(x,t)=>{d*=x;P.push([t,'×'+String(x).replace('.',',')])};
    if(fis&&autor.st.cls==='gen'){d*=.5;P.push(['Corpo de Suporte','×0,5'])}
    if(fis&&autor.st.cls==='ken'&&temC(autor,'Desarmado')){d*=.5;P.push(['desarmado','×0,5'])}
    if(acao.estilo==='pesado'&&autor.st.cls==='ken')m(1.3,'estilo Pesado');
    if(acao.elem==='doton'||acao.elem==='fuuton')m(1.1,'elemento');
    if(acao.elem==='raiton'&&temC(alvo,'Encharcado (Suiton)'))m(1.3,'alvo encharcado');
    if(autor.st.cls==='tai'&&fis&&autor.impeto){const t=[.5,.75,1];m(1+Math.min(t[autor.st.assin||0],.1*autor.impeto),'Ímpeto')}
    if(autor.st.cls==='bar'&&autor.adapt[alvo.id])m(1+.1*(1+(autor.st.assin||0)),'Adaptação');
    if(autor.modo)m(1+ESTAGIOS[autor.modo.est][0],'estágio '+autor.modo.est);
    if(crit)m(1.5,'crítico');if(res==='raspao')m(.5,'raspão');
    if(alvo.st.cls==='shi')m(.75,'Bastião do alvo');
    if(A.comb.some(s=>s.lado===alvo.lado&&s.id!==alvo.id&&s.st.cls==='shi'&&s.postura==='muralha'&&vivo(s)))m(.8,'Muralha de um aliado');
    const rb=tipo==='genjutsu'?alvo.st.cha:alvo.st.res;let ign=acao.ignora||0;if(fis&&autor.st.cls==='iya')ign=1;
    let rs=rb*(1-ign)*(res==='bloq'?2:1);const teto=d/2;
    P.push(['dano antes da resistência',Math.round(d)]);
    P.push([(tipo==='genjutsu'?'resistência de Chakra':'resistência')+(ign?' (ignora '+Math.round(ign*100)+'%)':'')+(res==='bloq'?' (dobrada, bloqueio)':''),'−'+Math.round(Math.min(rs,teto))+(rs>teto?' (teto: metade do dano)':'')]);
    rs=Math.min(rs,teto);const v=Math.round(Math.max(0,d-rs));return {v,P}};
  const D={acerto:dano('acerto',false),raspao:dano('raspao',false),crit:dano('acerto',true),bloq:dano('bloq',false)};
  r.dano={acerto:D.acerto.v,raspao:D.raspao.v,crit:D.crit.v,bloq:D.bloq.v};
  r.conta={acerto:D.acerto.P,raspao:D.raspao.P,crit:D.crit.P,bloq:D.bloq.P};
  r.escudo=alvo.escudo.v||0;
  return r;
}

/* ações de apoio sem alvo inimigo */
function apoio(A,autor,acao,L){
  if(acao.tipo==='plano'){if(autor.st.cls!=='chi')return 'Só o Chisei prepara planos.';const mx=1+(autor.st.assin||0);if(autor.planos>=mx)return `Já tem ${mx} plano(s) pronto(s).`;autor.planos++;L(`📜 ${autor.nome} prepara um plano (${autor.planos}/${mx}).`);return ''}
  if(acao.tipo==='alem'){const est=acao.est||'I';if(!ESTAGIOS[est])return 'Estágio inválido.';const [,esc]=ESTAGIOS[est];autor.modo={est,t:acao.dur||4};const v=Math.round(autor.st.vidaMax*esc);autor.escudo={v:Math.max(autor.escudo.v,v),t:acao.dur||4};L(`🔥 ${autor.nome} libera o estágio ${est}${acao.nomeTec?' ('+acao.nomeTec+')':''}: +${String(ESTAGIOS[est][0]).replace('.',',')}x de dano e escudo de ${v}. Testa Controle a cada turno.`);return ''}
  return null;
}

/* resolve uma ação inteira */
function agir(A,acao){
  const autor=achar(A,acao.autor);if(!vivo(autor))return {ok:false,erro:'Quem age está fora da luta.'};
  const tipo=acao.tipo,rank=acao.rank||'C';
  const n=acoesDe(autor);
  if(autor.seq>=n)return {ok:false,erro:`${autor.nome} já usou as ${n} ação(ões) deste turno.`};
  const res={ok:true,quebra:false,linhas:[],fimTurno:false};const L=t=>res.linhas.push(t);
  const ap=apoio(A,autor,acao,L);
  if(ap!==null){if(ap)return {ok:false,erro:ap};autor.seq++;fecha(A,autor,res,L);return res}
  const alvos=(acao.alvos||[]).map(id=>achar(A,id)).filter(vivo);
  if(!alvos.length)return {ok:false,erro:'Escolha pelo menos um alvo.'};
  if(acao.tipo==='leitura'){if(autor.st.cls!=='chi')return {ok:false,erro:'Leitura de Combate é do Chisei.'};
    for(const a of alvos){poeCond(a,'Lido',2);L(`🔍 ${autor.nome} lê ${a.nome}: ${Math.round(a.vida/a.st.vidaMax*100)}% de vida, ${a.ck} de chakra${a.cond.length?', '+a.cond.map(k=>k.n).join(', '):''}. Aliados +1 contra ele.`)}
    autor.seq++;fecha(A,autor,res,L);return res}
  if(acao.bisturi&&autor.usos.bisturi)return {ok:false,erro:'O Bisturi de Chakra já foi usado nesta luta.'};
  if(acao.folha&&autor.usos.folha)return {ok:false,erro:'A Folha Rodopiante já foi usada neste turno.'};
  if(acao.nomeTec==='Kikaichū Kyūshū'&&autor.st.cla==='aburame'){
    const g0=custo(tipo,rank,autor,acao.maestria);if(g0>autor.ck)return {ok:false,erro:`Chakra insuficiente (${autor.ck} de ${g0}).`};autor.ck-=g0;
    L(`🐛 ${autor.nome} usa Kikaichū Kyūshū${g0?` (−${g0} chakra)`:''} em ${alvos.map(a=>a.nome).join(', ')}.`);
    if(autor.colmeiaOff>0)L(`   ↳ A colmeia está queimada por mais ${autor.colmeiaOff} turno(s). Nada acontece.`);
    else for(const a of alvos){marca(A,autor,a,acao,L);const g=Math.min(a.ck,ABURAME.dreno);a.ck-=g;autor.ck=Math.min(autor.st.ckMax,autor.ck+g);L(`   ↳ Drena ${g} de chakra de ${a.nome} na hora.`)}
    autor.seq++;fecha(A,autor,res,L);return res}
  const gasto=custo(tipo,rank,autor,acao.maestria);
  if(gasto>autor.ck)return {ok:false,erro:`Chakra insuficiente (${autor.ck} de ${gasto}).`};
  autor.ck-=gasto;
  const rotulo=`${TIPOS[tipo]}${['jutsu','genjutsu','tecnica','cura','escudo'].includes(tipo)?' '+rank:''}${acao.nomeTec?' ('+acao.nomeTec+')':''}${acao.elem?' · '+acao.elem:''}${acao.estilo?' · estilo '+ESTILO_KEN[acao.estilo]:''}${acao.maestria&&acao.maestria!=='Intermediário'?' · '+acao.maestria:''}`;
  L(`🗡 ${autor.nome} usa ${rotulo}${gasto?` (−${gasto} chakra)`:''} em ${alvos.map(a=>a.nome).join(', ')}.`);
  if(tipo==='cura'||tipo==='escudo'){
    let v=Math.round(danoBase(autor,tipo,rank));
    for(const a of alvos){
      if(tipo==='cura'){let x=v;if(a.id===autor.id&&autor.st.cls==='iya'){x=Math.round(v/2);L(`   ↳ Juramento: curar a si mesmo rende metade.`)}
        const antes=a.vida;a.vida=Math.min(a.st.vidaMax,a.vida+x);L(`   ✚ ${a.nome} recupera ${a.vida-antes} de vida (${a.vida}/${a.st.vidaMax}).`);
        if(autor.st.cls==='iya'&&(autor.st.assin||0)>=1&&acao.limpa){const ruins=['Sangrando','Envenenado','Queimado (Katon)','Paralisado (Raiton)','Cego','Chakra bloqueado','Amedrontado','Em genjutsu','Bisturi'];const tirou=a.cond.filter(k=>ruins.includes(k.n)).map(k=>k.n);a.cond=a.cond.filter(k=>!ruins.includes(k.n));if(tirou.length)L(`   ↳ Palma Mística tira: ${tirou.join(', ')}.`)}}
      else{a.escudo={v:Math.max(a.escudo.v,v),t:3};L(`   ⛨ ${a.nome} ganha escudo de ${v} por 3 turnos.`)}
    }
    autor.seq++;
  }else{
    const oculto=autor.oculto||(acao.ocultoMarca);
    const atk=acao.dAtk||d20();
    const critMin=oculto&&autor.st.cls==='kag'?18:20,crit=atk>=critMin;
    if(oculto)L(`   🌑 Sai do Oculto: só Kawarimi defende${critMin<20?', crítico no 18–20':''}.`);
    if(acao.folha){autor.usos.folha=true;for(const a of alvos){poeCond(a,'Guarda quebrada',1);}L(`   🍃 Folha Rodopiante: ${alvos.map(a=>a.nome).join(', ')} perde o bônus de defesa.`)}
    const base0=danoBase(autor,tipo,rank);
    for(const a of alvos){
      const ba=bonusAtaque(A,autor,tipo,acao.extra||0,a,{maestria:acao.maestria}),totA=Math.max(0,atk+ba.b);
      L(`   🎲 Ataque${alvos.length>1?' em '+a.nome:''}: d20=${atk} ${ba.b>=0?'+':''}${ba.b} = ${totA}${ba.nota.length?' ('+ba.nota.join(', ')+')':''}${crit?' · CRÍTICO':''}${atk===1?' · FALHA':''}`);
      const df=(acao.def||{})[a.id]||{tipo:'nenhuma'};
      let dt=df.tipo||'nenhuma',alvoDano=a;
      if(oculto&&!['nenhuma','kawarimi'].includes(dt)){L(`   ↳ Contra o Oculto, ${a.nome} só pode usar Kawarimi.`);dt='nenhuma'}
      if(dt==='negar'&&!['jutsu','genjutsu'].includes(tipo)){dt='nenhuma';L(`   ↳ ${a.nome} não pode negar golpe físico (só jutsu).`)}
      if(dt==='aparar'&&(a.st.cls!=='ken'||!FISICO.includes(tipo))){L(`   ↳ Aparar é do Kenjutsu e só contra golpe físico.`);dt='nenhuma'}
      if(dt==='madeira'){const mar=A.comb.find(m=>m.mestreDe===a.id&&m.parceiro==='marionete'&&vivo(m));if(a.st.cls!=='kug'||!mar){L(`   ↳ ${a.nome} não tem marionete pra jogar na frente.`);dt='nenhuma'}else{alvoDano=mar;L(`   ↳ Escudo de Madeira: ${mar.nome} entra na frente de ${a.nome}.`);dt='nenhuma'}}
      if(dt==='esquiva'&&temC(a,'Preso')){dt='nenhuma';L(`   ↳ ${a.nome} está Preso e não consegue desviar.`)}
      if(dt==='kawarimi'||dt==='negar'){
        const c=dt==='kawarimi'?50:(RKM[df.rank||'C']?.[1]??150);
        if(a.ck<c){L(`   ↳ ${a.nome} não tem chakra pra ${DEFS[dt]} (${c}).`);dt='nenhuma'}else a.ck-=c;
      }
      let resultado='acerto';
      if(atk===1)resultado='erro';
      else if(dt!=='nenhuma'){
        const dd=df.d||d20(),bd=bonusDefesa(A,a,dt,df.extra||0,autor),totD=Math.max(0,dd+bd.b);
        L(`   🛡 ${a.nome} — ${DEFS[dt]}: d20=${dd} ${bd.b>=0?'+':''}${bd.b} = ${totD}${bd.nota.length?' ('+bd.nota.join(', ')+')':''}`);
        if(crit)resultado=dt==='bloqueio'?'bloqueado':'acerto';
        else if(totD>totA)resultado=dt==='bloqueio'?'bloqueio-quebra':'evitou';
        else if(totD===totA)resultado='raspao';
        else resultado=dt==='bloqueio'?'bloqueado':'acerto';
      }
      if(resultado==='erro'){L(`   ✗ Errou ${a.nome}.`);res.quebra=true;autor.impeto=0;continue}
      if(resultado==='evitou'){L(`   ✗ ${a.nome} ${dt==='negar'?'negou o jutsu':dt==='kawarimi'?'trocou de lugar (Kawarimi) e pode reaparecer onde quiser':dt==='aparar'?'aparou o golpe':'desviou'}. A sequência quebra.`);res.quebra=true;autor.impeto=0;continue}
      /* dano */
      let d=base0;const passo=[`base ${Math.round(base0)}`];
      const fis=FISICO.includes(tipo);
      if(fis&&autor.st.cls==='gen'){d*=.5;passo.push('½ Corpo de Suporte')}
      if(fis&&autor.st.cls==='ken'&&temC(autor,'Desarmado')){d*=.5;passo.push('½ desarmado')}
      if(acao.estilo==='pesado'&&autor.st.cls==='ken'){d*=1.3;passo.push('×1,3 Pesado')}
      if(acao.elem==='doton'||acao.elem==='fuuton'){d*=1.1;passo.push('×1,1 elemento')}
      if(acao.elem==='raiton'&&temC(a,'Encharcado (Suiton)')){d*=1.3;passo.push('×1,3 encharcado');a.cond=a.cond.filter(k=>k.n!=='Encharcado (Suiton)')}
      if(autor.st.cls==='tai'&&fis&&autor.impeto){const tetos=[.5,.75,1],x=Math.min(tetos[autor.st.assin||0],.1*autor.impeto);d*=1+x;passo.push(`×${(1+x).toFixed(2).replace('.',',')} Ímpeto`)}
      if(autor.st.cls==='bar'&&autor.adapt[a.id]){const x=.1*(1+(autor.st.assin||0));d*=1+x;passo.push(`×${(1+x).toFixed(1).replace('.',',')} Adaptação`)}
      if(autor.modo){const x=ESTAGIOS[autor.modo.est][0];d*=1+x;passo.push(`×${String(1+x).replace('.',',')} estágio ${autor.modo.est}`)}
      if(crit){d*=1.5;passo.push('×1,5 crítico')}
      if(resultado==='raspao'){d*=.5;passo.push('½ raspão')}
      const bruto=d;
      if(alvoDano.st.cls==='shi'){d*=.75;passo.push('−25% Bastião')}
      const muralha=A.comb.find(s=>s.lado===alvoDano.lado&&s.id!==alvoDano.id&&s.st.cls==='shi'&&s.postura==='muralha'&&vivo(s));
      if(muralha){d*=.8;passo.push(`−20% Muralha de ${muralha.nome}`)}
      const resBase=tipo==='genjutsu'?alvoDano.st.cha:alvoDano.st.res;
      let ign=acao.ignora||0;if(fis&&autor.st.cls==='iya'){ign=1;}
      let r=resBase*(1-ign)*(resultado==='bloqueado'||resultado==='bloqueio-quebra'?2:1);
      r=Math.min(r,d/2);d=Math.max(0,d-r);if(r)passo.push(`−${Math.round(r)} resist.`);else if(ign>=1&&resBase)passo.push('ignora resist.');
      d=Math.round(d);
      let ab=0;if(alvoDano.escudo.v>0){ab=Math.min(alvoDano.escudo.v,d);alvoDano.escudo.v-=ab;d-=ab;if(!alvoDano.escudo.v)alvoDano.escudo.t=0}
      alvoDano.vida=Math.max(0,alvoDano.vida-d);
      const tag={acerto:'✔ Acertou',raspao:'◐ Raspão em',bloqueado:'▣ Bloqueado por','bloqueio-quebra':'▣ Bloqueio firme de'}[resultado];
      L(`   ${tag} ${alvoDano.nome}: ${d} de dano${ab?` (+${ab} no escudo)`:''} · ${passo.join(' ')} → ${alvoDano.vida}/${alvoDano.st.vidaMax}`);
      /* efeitos de classe depois do golpe */
      if(resultado==='acerto'||resultado==='raspao'){
        if(autor.st.cla==='aburame'&&!autor.colmeiaOff){marca(A,autor,alvoDano,acao,L)}
        if(a.st.cla==='aburame'&&acao.elem==='katon'&&d+ab>0){queimaColmeia(A,a,L)}
        if(autor.st.cls==='tai'&&fis)autor.impeto++;
        if(autor.st.cls==='kag'){autor.marcas[a.id]=(autor.marcas[a.id]||0)+1;if(autor.marcas[a.id]>=3){L(`   ↳ Ponto Vital: 3 marcas em ${a.nome}. O próximo golpe nele conta como Oculto.`)}}
        if(tipo==='genjutsu'){const mx=[2,3,4][autor.st.assin||0]||2,cm=Math.min(mx,camadas(alvoDano)+1);poeCond(alvoDano,'Em genjutsu',99,{c:cm});L(`   ↳ ${alvoDano.nome} está em genjutsu: ${cm} camada(s), −${2*cm} nos dados.`)}
      }else if(resultado==='bloqueado'||resultado==='bloqueio-quebra')autor.impeto=0;
      if(alvoDano.st.cls==='bar'&&!alvoDano.adapt[autor.id]&&d+ab>0){alvoDano.adapt[autor.id]=true;L(`   ↳ Adaptação: ${alvoDano.nome} aprendeu o jeito de ${autor.nome}.`)}
      if(resultado==='bloqueio-quebra'){L(`   ↳ O bloqueio venceu: a sequência de ${autor.nome} quebra.`);res.quebra=true;
        if(a.st.cls==='shi'&&a.postura==='contra'){const pc=[.15,.25,.35][a.st.assin||0],v=Math.round(bruto*pc);autor.vida=Math.max(0,autor.vida-v);L(`   ↳ Contra-golpe de ${a.nome}: devolve ${v} (${pc*100}%) → ${autor.nome} ${autor.vida}/${autor.st.vidaMax}`);zerou(A,autor,L)}}
      if(acao.bisturi&&fis&&autor.st.cls==='iya'&&d+ab>0){poeCond(alvoDano,'Bisturi',3);L(`   ↳ Bisturi de Chakra: ${alvoDano.nome} leva −2 nas ações físicas por 3 turnos.`)}
      const ce=COND_EL[acao.elem];if(ce&&d+ab>0){poeCond(alvoDano,ce[0],ce[1]);L(`   ↳ ${alvoDano.nome} fica ${ce[0]}.`)}
      for(const cn of acao.conds||[]){poeCond(alvoDano,cn,2);L(`   ↳ ${alvoDano.nome} fica ${cn}.`)}
      zerou(A,alvoDano,L);
    }
    if(acao.bisturi)autor.usos.bisturi=true;
    if(oculto){autor.oculto=false;for(const a of alvos)if((autor.marcas[a.id]||0)>=3&&acao.ocultoMarca)autor.marcas[a.id]=0}
    autor.seq++;
  }
  fecha(A,autor,res,L);
  return res;
}
function fecha(A,autor,res,L){
  if(res.quebra){res.fimTurno=true;L(`   ⟲ Sequência quebrada: o turno passa.`)}
  else if(autor.seq>=acoesDe(autor)){res.fimTurno=true;L(`   ⟲ ${autor.nome} usou todas as ações.`)}
  else L(`   → ${autor.nome} ainda tem ${acoesDe(autor)-autor.seq} ação(ões) (a próxima leva −${SEQ.pen*autor.seq}).`);
  if(autor.mestreDe)res.fimTurno=false;
  res.linhas.forEach(t=>log(A,t));
}
/* ações livres (sem gastar ação) */
function postura(A,c,p){if(c.st.cls!=='shi')return 'Só o Shīrudoāto troca de postura.';if(c.usos.postura===A.rodada+':'+A.vez)return 'Já trocou de postura neste turno.';c.postura=p;c.usos.postura=A.rodada+':'+A.vez;log(A,`🛡 ${c.nome} assume a postura ${p==='muralha'?'Muralha':p==='contra'?'Contra-golpe':'neutra'}.`);return ''}
function entraOculto(A,c,dado){if(c.st.cls!=='kag')return 'Só o Kage entra no Oculto.';if(c.oculto)return 'Já está no Oculto.';const d=dado||d20(),ok=d>=10;log(A,`🌑 ${c.nome} tenta sumir: d20=${d} contra 10 → ${ok?'entrou no Oculto':'foi visto'}.`);if(ok)c.oculto=true;return ''}
function usaPlano(A,c,alvo,v){if(c.st.cls!=='chi'||!c.planos)return 'Nenhum plano pronto.';c.planos--;(alvo.buffs=alvo.buffs||[]).push({v,de:c.id});log(A,`📜 Plano de ${c.nome} dispara: ${alvo.nome} ${v>0?'+2':'−2'} no próximo dado.`);return ''}
return {previa,fimTurno,RKM,TIPOS,DEFS,ESTAGIOS,MAESTRIA,ESTILO_KEN,CLS_TIPO,d20,clone,lutador,novaArena,ordem,achar,daVez,turnoDe,iniciar,proximo,agir,acoesDe,bonusAtaque,bonusDefesa,danoBase,custo,poeCond,log,comecaTurno,postura,entraOculto,usaPlano,temC,camadas};
})();
if(typeof module!=='undefined')module.exports=MOTOR;
