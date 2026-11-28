
/* =====================================================================
   EXTRA: estilo da ficha, modo mestre, trava de pontos, inventário,
   diário, selos, Cartão Ninja, Bingo Book, ficha teste e arena
   ===================================================================== */

/* ---------- dados ---------- */
const ROLOS=[['sapo','Sapo','Contrato do Jiraiya',''],['cobra','Cobra','Contrato do Orochimaru','-cobra'],['lesma','Lesma','Contrato da Tsunade','-lesma'],['proibido','Proibido','O pergaminho do Primeiro','-proibido']];
const ROLO_COR={sapo:'#bea98e',cobra:'#bfb3cc',lesma:'#cad8e0',proibido:'#d6bf86'};
const FUNDOS=[['padrao','Escuro','o fundo do menu',''],['vila','Konoha','a vila ao entardecer','assets/vila.webp'],['academia','Academia','a sala de aula','assets/academia.webp'],['kyuubi','Noite da Kyuubi','a arte do título','assets/titulo.webp']];
const CORES=['#ff6a13','#d7263d','#ffcf3a','#6fe0a0','#4cc3ff','#5b8cff','#b48cff','#ff79c6','#efe5cf'];
const FONTES=[['anton','Anton','impacto','"Anton",Impact,sans-serif'],['pincel','Yuji Syuku','pincel','"Yuji Syuku","Shippori Mincho",serif'],['serif','Shippori Mincho','pergaminho','"Shippori Mincho",Georgia,serif'],['raj','Rajdhani','militar','"Rajdhani","Segoe UI",sans-serif']];
const TRILHAS=[['menu','Staff Roll','a do menu'],['titulo','Abertura','a da tela-título'],['criacao','Final Showdown','a da criação'],['','Silêncio','sem música']];
const KANJIS='忍炎水雷風土影光闇龍狼鬼月血夢心剣花雪桜蛇鷹狐獅火氷'.split('');
const EST0={rolo:'sapo',kanji:'',cor:'',fundo:'padrao',img:'',luz:70,blur:0,vin:40,mus:'menu',fonte:'anton'};
const est=f=>Object.assign({},EST0,f.est||{});
const SELO_N={'子':'Rato','丑':'Boi','寅':'Tigre','卯':'Coelho','辰':'Dragão','巳':'Serpente','午':'Cavalo','未':'Carneiro','申':'Macaco','酉':'Galo','戌':'Cão','亥':'Javali'};
const SELOS={'Gōkakyū':'巳未申亥午寅','Hōsenka':'子寅戌丑卯寅','Chidori':'丑卯申','Raikiri':'丑卯申','Kawarimi':'未亥丑戌巳','Bunshin':'未巳寅','Henge':'戌亥未','Kuchiyose':'亥戌酉申未','Kai':'未','Suiryūdan':'丑申卯子亥酉丑午酉子寅戌寅巳丑未巳亥未子','Doryūheki':'寅卯亥戌','Kirigakure':'未','Mizu Bunshin':'未巳寅','Kage Bunshin':'十','Tajū Kage Bunshin':'十','Narakumi':'巳未'};
const FERRAMENTAS=[['Kunai','arma'],['Shuriken','arma'],['Fūma Shuriken','arma'],['Senbon','arma'],['Fio de aço','ferramenta'],['Papel explosivo','selo'],['Bomba de fumaça','ferramenta'],['Bomba de luz','ferramenta'],['Makibishi','ferramenta'],['Pílula de soldado','remédio'],['Pílula de sangue','remédio'],['Antídoto','remédio'],['Pergaminho de selamento','selo'],['Rações','suprimento']];
const RANK_BB=nv=>nv>80?'S+':nv>65?'S':nv>45?'A':nv>25?'B':nv>10?'C':'D';

/* ---------- ficha teste (pra caçar bug) ---------- */
const TESTE_ID='ficha-teste';
function fichaTeste(){return {id:TESTE_ID,teste:true,nome:'Ryuu Teste',idade:'13',vila:'Konoha',ret:'',cla:'hyuuga',cls:'tai',nivel:18,patente:'Genin',afin:'Raiton · Suiton',
  livres:{tai:17,agi:14,con:12,cha:8},clsp:{tai:12,agi:10,con:8},perks:{'Punho de Aço':2,'Passo Fantasma':1,'Pele de Ferro':1},
  jutsus:[{n:'Kawarimi',m:'Intermediário',a:100,ma:40},{n:'Raikyū',m:'Iniciante',a:60,ma:0},{n:'Konoha Senpū',m:'Intermediário',a:100,ma:70},{n:'Golpe do Dragão Quieto',r:'B',e:'Técnica própria de teste: palma com chakra que empurra.',s:'辰寅子',m:'Iniciante',a:30,ma:0}],
  romp:0,vidaAt:null,ckAt:null,inv:'',hist:'Ficha de teste. Mexa à vontade: dá pra restaurar nas Configurações.',parc:'',alem:'',morto:false,
  ryo:1500,itens:[{n:'Kunai',q:6,t:'arma'},{n:'Shuriken',q:10,t:'arma'},{n:'Papel explosivo',q:2,t:'selo'},{n:'Pílula de soldado',q:1,t:'remédio'}],
  diario:[{id:'d1',em:Date.now(),titulo:'Sessão 0: o exame da academia',texto:'Passou no exame com o Bunshin tremido. Ganhou a bandana.',img:''}],
  est:{rolo:'cobra',kanji:'龍',cor:'#4cc3ff',fundo:'vila',luz:60,blur:2,vin:50,mus:'menu',fonte:'anton'},trava:{livres:{tai:17,agi:14,con:12,cha:8},clsp:{tai:12,agi:10,con:8}},hp:[]}}
/* a ficha de teste (Ryuu) não é mais criada sozinha */

/* ---------- modo mestre ---------- */
let mestreOnline=false;
const ehMestre=()=>mestreOnline||!!window.__dono||!!window.__porta;

/* ---------- trava de pontos ---------- */
function travar(f){f.trava={livres:{...(f.livres||{})},clsp:{...(f.clsp||{})}}}
function podeTirar(f,d,k){if(ehMestre()||f.libera)return true;return (f[d]?.[k]||0)>(f.trava?.[d]?.[k]||0)}
function regPonto(f,d,k,v){(f.hp=f.hp||[]).push({em:Date.now(),d,k,v});if(f.hp.length>300)f.hp.splice(0,f.hp.length-300)}

/* ---------- estilo aplicado na tela da ficha ---------- */
function aplicaEstilo(f){
  const e=est(f),S=$('#ficha'),R=$('#rolo'),suf=(ROLOS.find(r=>r[0]===e.rolo)||ROLOS[0])[3];
  const cor=e.cor||'#ff6a13';
  S.style.setProperty('--ora',cor);S.style.setProperty('--ora2',`color-mix(in srgb,${cor} 55%,#fff)`);
  S.style.setProperty('--fNome',(FONTES.find(x=>x[0]===e.fonte)||FONTES[0])[3]);
  R.style.setProperty('--rf',`url(assets/rolo-fim${suf}.png)`);R.style.setProperty('--rp',`url(assets/rolo-papel${suf}.png)`);
  R.style.setProperty('--rvt',`url(assets/rolo-vara-topo${suf}.png)`);R.style.setProperty('--rvm',`url(assets/rolo-vara-meio${suf}.png)`);R.style.setProperty('--rvb',`url(assets/rolo-vara-base${suf}.png)`);
  R.style.setProperty('--rfc',ROLO_COR[e.rolo]||ROLO_COR.sapo);
  $('.rPapel',R).style.setProperty('--ora',`color-mix(in srgb,${cor} 62%,#2b1d10)`);$('.rPapel',R).style.setProperty('--ora2',`color-mix(in srgb,${cor} 45%,#2b1d10)`);
  $('.rVara i',R).textContent=e.kanji||'忍';
  const F=$('#fFundo'),fu=FUNDOS.find(x=>x[0]===e.fundo),src=e.fundo==='img'?e.img:(fu?fu[3]:'');
  F.style.backgroundImage=src?`url("${src}")`:'none';F.style.filter=`blur(${e.blur}px) brightness(${e.luz}%)`;F.style.setProperty('--vin',e.vin/100);F.classList.toggle('on',!!src);
}
function limpaEstilo(){const S=$('#ficha');['--ora','--ora2','--fNome'].forEach(p=>S.style.removeProperty(p))}

/* ---------- abas novas da ficha ---------- */
const EXTRA_ABA={};
EXTRA_ABA.inv={html(f){
  const m=ehMestre(),it=f.itens||[];
  return `<div class="bloco"><h2>Ryō e inventário</h2>${m?'':'<p class="trv">Travado pro jogador: quem adiciona e tira é o mestre. Você pode marcar o uso de um item.</p>'}
  <div class="invTopo"><div class="ryo"><small>Ryō</small>${m?`<input id="iRyo" type="number" min="0" value="${f.ryo||0}">`:`<b>${fmt(f.ryo||0)}</b>`}</div>
  ${m?`<div class="invAdd"><select id="iPre"><option value="">Ferramenta ninja…</option>${FERRAMENTAS.map(x=>`<option>${x[0]}</option>`).join('')}</select><input id="iNome" placeholder="ou outro item"><button class="bt pri" id="iAdd">Adicionar</button></div>`:''}</div>
  <div class="itens">${it.map((x,i)=>`<div class="item"><b>${esc(x.n)}</b><small>${esc(x.t||'item')}</small><span class="q">×${x.q}</span>
    <div class="itBt">${x.q>0?`<button class="bt mini" data-iu="${i}">Usar</button>`:''}${m?`<button class="bt mini" data-iq="${i}" data-v="1" aria-label="Mais">+</button><button class="bt mini" data-iq="${i}" data-v="-1" aria-label="Menos">−</button><button class="bt mini" data-ix="${i}" aria-label="Remover">✕</button>`:''}</div></div>`).join('')||'<p style="color:var(--mut)">Bolsa vazia.</p>'}</div></div>
  ${f.inv?`<div class="bloco"><h2>Anotações antigas</h2><p style="white-space:pre-wrap">${esc(f.inv)}</p></div>`:''}`},
 bind(f,re){
  const r=$('#iRyo');if(r)r.onchange=()=>{f.ryo=Math.max(0,+r.value||0);re()};
  const add=$('#iAdd');if(add)add.onclick=()=>{const n=$('#iPre').value||$('#iNome').value.trim();if(!n)return toast('Escolha ou escreva um item');f.itens=f.itens||[];const t=(FERRAMENTAS.find(x=>x[0]===n)||[0,'item'])[1];const ja=f.itens.find(x=>x.n===n);if(ja)ja.q++;else f.itens.push({n,q:1,t});sfx('ok');re()};
  $$('[data-iu]').forEach(b=>b.onclick=()=>{const x=f.itens[+b.dataset.iu];if(x.q>0){x.q--;toast(`${x.n} usado. Restam ${x.q}.`)}re()});
  $$('[data-iq]').forEach(b=>b.onclick=()=>{const x=f.itens[+b.dataset.iq];x.q=Math.max(0,x.q+(+b.dataset.v));re()});
  $$('[data-ix]').forEach(b=>b.onclick=()=>{f.itens.splice(+b.dataset.ix,1);re()});
 }};
EXTRA_ABA.diario={html(f){
  const D=(f.diario||[]).slice().sort((a,b)=>b.em-a.em);
  return `<div class="bloco"><h2>Backlore</h2><textarea id="fHist" style="min-height:160px" placeholder="Quem é esse ninja, de onde veio, o que quer.">${esc(f.hist)}</textarea></div>
  <div class="bloco"><h2>Diário de sessões</h2><div class="diNovo"><input id="dTit" placeholder="Título (ex.: Sessão 3: a ponte)"><textarea id="dTx" placeholder="O que aconteceu"></textarea>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><label class="bt">Imagem<input type="file" accept="image/*" id="dImg" hidden></label><span id="dImgOk" class="trv"></span><button class="bt pri" id="dAdd">Registrar</button></div></div>
  <div class="diLista">${D.map(x=>`<article class="diEnt"><header><b>${esc(x.titulo||'Sem título')}</b><time>${new Date(x.em).toLocaleDateString('pt-BR')}</time><button class="bt mini" data-dx="${esc(x.id)}" aria-label="Apagar">✕</button></header>${x.img?`<img src="${esc(x.img)}" alt="">`:''}<p>${esc(x.texto)}</p></article>`).join('')||'<p style="color:var(--mut)">Nada registrado ainda.</p>'}</div></div>`},
 bind(f,re){
  let img='';
  $('#dImg').onchange=e=>{const fl=e.target.files[0];if(!fl)return;miniImg(fl,720,u=>{img=u;$('#dImgOk').textContent='imagem pronta'})};
  $('#dAdd').onclick=()=>{const t=$('#dTit').value.trim(),x=$('#dTx').value.trim();if(!t&&!x)return toast('Escreva algo');(f.diario=f.diario||[]).push({id:'d'+Date.now().toString(36),em:Date.now(),titulo:t,texto:x,img});sfx('ok');re()};
  $$('[data-dx]').forEach(b=>b.onclick=()=>{f.diario=f.diario.filter(x=>x.id!==b.dataset.dx);re()});
 }};
EXTRA_ABA.estilo={html(f){
  const e=est(f);
  return `<div class="esGrade">
  <section class="bloco larga"><h2>Pergaminho</h2><div class="esOps">${ROLOS.map(r=>`<button class="esOp${e.rolo===r[0]?' on':''}" data-er="${r[0]}"><span class="esRolo" style="background-image:url(assets/rolo-papel${r[3]}.png)"></span><b>${r[1]}</b><u>${r[2]}</u></button>`).join('')}</div></section>
  <section class="bloco"><h2>Kanji pessoal</h2><p>Vai na etiqueta do pergaminho, no retrato e na carta da galeria.</p><div class="esKj"><input id="eKj" maxlength="2" value="${esc(e.kanji)}" placeholder="忍" aria-label="Kanji"></div><div class="esKjs">${KANJIS.map(k=>`<button class="${e.kanji===k?'on':''}" data-ek="${k}">${k}</button>`).join('')}</div></section>
  <section class="bloco"><h2>Cor de destaque</h2><div class="esCores">${CORES.map(c=>`<button class="${(e.cor||'#ff6a13')===c?'on':''}" data-ec="${c}" style="--c:${c}" aria-label="Cor ${c}"></button>`).join('')}<label class="esCorLivre" aria-label="Outra cor"><input type="color" id="eCor" value="${e.cor||'#ff6a13'}"></label></div></section>
  <section class="bloco larga"><h2>Cenário</h2><div class="esOps">${FUNDOS.map(x=>`<button class="esOp${e.fundo===x[0]?' on':''}" data-ef="${x[0]}"><span class="esPrev" ${x[3]?`style="background-image:url(${x[3]})"`:''}></span><b>${x[1]}</b><u>${x[2]}</u></button>`).join('')}
    <label class="esOp${e.fundo==='img'?' on':''}"><span class="esPrev up" ${e.img?`style="background-image:url('${esc(e.img)}')"`:''}>${e.img?'':'+'}</span><b>Imagem minha</b><u>sobe do aparelho</u><input type="file" accept="image/*" id="eImg" hidden></label></div>
    <div class="esSl">${[['luz','Luz',20,120,'%'],['blur','Desfoque',0,14,'px'],['vin','Vinheta',0,90,'%']].map(([k,n,a,b,u])=>`<label><span>${n}</span><input type="range" min="${a}" max="${b}" value="${e[k]}" data-es="${k}"><output>${e[k]}${u}</output></label>`).join('')}</div></section>
  <section class="bloco"><h2>Música da ficha</h2><div class="esLista">${TRILHAS.map(t=>`<button class="${e.mus===t[0]?'on':''}" data-em="${t[0]}"><b>${t[1]}</b><u>${t[2]}</u></button>`).join('')}</div></section>
  <section class="bloco"><h2>Fonte do nome</h2><div class="esLista">${FONTES.map(x=>`<button class="${e.fonte===x[0]?'on':''}" data-eo="${x[0]}" style="font-family:${x[3].replace(/"/g,"'")}"><b>${esc(f.nome)}</b><u>${x[2]}</u></button>`).join('')}</div></section>
  </div><p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="bt" id="eZera">Voltar ao padrão</button><span class="trv">As mudanças valem na hora e ficam salvas neste ninja.</span></p>`},
 bind(f,re){
  const muda=fn=>{f.est=est(f);fn(f.est);salvar();aplicaEstilo(f);const y=$('#ficha').scrollTop;rFicha();$('#ficha').scrollTop=y};
  $$('[data-er]').forEach(b=>b.onclick=()=>{muda(e=>e.rolo=b.dataset.er);papelSom()});
  $$('[data-ek]').forEach(b=>b.onclick=()=>{muda(e=>e.kanji=b.dataset.ek);sfx('ok')});
  $('#eKj').onchange=e=>muda(x=>x.kanji=e.target.value.trim().slice(0,2));
  $$('[data-ec]').forEach(b=>b.onclick=()=>{muda(e=>e.cor=b.dataset.ec);sfx('hover')});
  $('#eCor').onchange=e=>muda(x=>x.cor=e.target.value);
  $$('[data-ef]').forEach(b=>b.onclick=()=>{muda(e=>e.fundo=b.dataset.ef);toca('aba')});
  $('#eImg').onchange=e=>{const fl=e.target.files[0];if(!fl)return;miniImg(fl,1280,u=>muda(x=>{x.img=u;x.fundo='img'}))};
  $$('[data-es]').forEach(s=>s.oninput=()=>{f.est=est(f);f.est[s.dataset.es]=+s.value;s.nextElementSibling.textContent=s.value+(s.dataset.es==='blur'?'px':'%');aplicaEstilo(f);clearTimeout(s._t);s._t=setTimeout(salvar,300)});
  $$('[data-em]').forEach(b=>b.onclick=()=>{muda(e=>e.mus=b.dataset.em);trilha(b.dataset.em||null)});
  $$('[data-eo]').forEach(b=>b.onclick=()=>{muda(e=>e.fonte=b.dataset.eo);sfx('ok')});
  $('#eZera').onclick=()=>{f.est={...EST0};salvar();aplicaEstilo(f);trilha('menu');rFicha()};
 }};
EXTRA_ABA.cartao={html(f){
  return `<div class="cdGrade"><section class="bloco"><h2>Cartão Ninja</h2><p>O cartão de informação, no estilo dos do Kabuto. Sai como imagem pra mandar no Discord.</p><canvas id="cvCard" width="1080" height="1350" class="cdPrev"></canvas><button class="bt pri" id="cdBaixa">Baixar cartão</button></section>
  <section class="bloco"><h2>Bingo Book</h2><p>A página de procurado desse ninja.</p><div class="campos"><div class="campo"><label for="bbRec">Recompensa (ryō)</label><input id="bbRec" type="number" min="0" value="${f.bbRec||Math.round(f.nivel*f.nivel*250/1000)*1000}"></div><div class="campo"><label for="bbCond">Condição</label><select id="bbCond">${['Vivo ou morto','Só vivo','Só morto'].map(x=>`<option${x===(f.bbCond||'Vivo ou morto')?' selected':''}>${x}</option>`).join('')}</select></div></div>
  <div class="campo"><label for="bbTx">Descrição</label><textarea id="bbTx" style="min-height:80px" placeholder="Crimes, técnicas conhecidas, aviso pra quem cruzar com ele.">${esc(f.bbTx||'')}</textarea></div>
  <canvas id="cvBB" width="1080" height="1440" class="cdPrev"></canvas><button class="bt pri" id="bbBaixa">Baixar página</button></section></div>`},
 bind(f,re){
  const desenha=()=>{cartaoNinja(f,$('#cvCard'));bingoBook(f,$('#cvBB'))};
  Promise.all(['400 92px Anton','400 60px "Yuji Syuku"','700 40px Rajdhani','600 30px Rajdhani'].map(x=>document.fonts.load(x).catch(()=>0))).then(desenha);
  ['bbRec','bbCond','bbTx'].forEach(id=>{const el=$('#'+id);el.oninput=()=>{f[id]=id==='bbRec'?+el.value:el.value;clearTimeout(el._t);el._t=setTimeout(()=>{salvar();bingoBook(f,$('#cvBB'))},250)}});
  $('#cdBaixa').onclick=()=>baixaCanvas($('#cvCard'),`cartao-${slug(f.nome)}.png`);
  $('#bbBaixa').onclick=()=>baixaCanvas($('#cvBB'),`bingo-book-${slug(f.nome)}.png`);
 }};

/* ---------- utilitários de imagem ---------- */
const slug=s=>String(s||'ninja').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'ninja';
function miniImg(file,max,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);cb(cv.toDataURL('image/jpeg',.72))};im.src=r.result};r.readAsDataURL(file)}
async function baixaCanvas(cv,nome){
  const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
  try{const d=window.claude?.use?await claude.use('downloads'):null;if(d){await d.save({filename:nome,data:blob});toast('Imagem salva');return}}catch(e){if(e&&e.code==='declined')return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
const carregaImg=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
function cobre(x,im,X,Y,W,H){const s=Math.max(W/im.width,H/im.height),w=im.width*s,h=im.height*s;x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.drawImage(im,X+(W-w)/2,Y+(H-h)/2*.4,w,h);x.restore()}
function txt(x,t,X,Y,font,cor,al){x.font=font;x.fillStyle=cor;x.textAlign=al||'left';x.fillText(t,X,Y)}
function cabe(x,t,max,font){const m=font.match(/^(.*?)(\d+)px(.*)$/);let s=+m[2];while(s>18){x.font=m[1]+s+'px'+m[3];if(x.measureText(t).width<=max)break;s-=2}return m[1]+s+'px'+m[3]}

async function cartaoNinja(f,cv){
  const x=cv.getContext('2d'),W=cv.width,H=cv.height,k=calc(f),e=est(f),cor=e.cor||'#ff6a13',c=CLA(f.cla)||{n:'?'},cl=CLSF(f.cls)||{n:'?'};
  x.fillStyle='#0b0a0d';x.fillRect(0,0,W,H);
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,cor+'40');g.addColorStop(.5,'#0b0a0d00');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.save();x.globalAlpha=.07;txt(x,e.kanji||'忍',W-40,H-60,'700 620px "Yuji Syuku",serif','#fff','right');x.restore();
  x.fillStyle=cor;x.beginPath();x.moveTo(0,0);x.lineTo(W,0);x.lineTo(W,26);x.lineTo(0,70);x.fill();
  txt(x,'CARTÃO NINJA',60,130,'400 34px "Anton",Impact','#efe5cf');txt(x,'忍者情報カード',W-60,130,'400 30px "Yuji Syuku",serif',cor,'right');
  const ret=await carregaImg(f.ret);const RX=60,RY=170,RW=420,RH=540;
  x.fillStyle='#1d1a22';x.fillRect(RX,RY,RW,RH);if(ret)cobre(x,ret,RX,RY,RW,RH);else txt(x,e.kanji||'忍',RX+RW/2,RY+RH/2+90,'400 260px "Yuji Syuku",serif','#ffffff22','center');
  x.strokeStyle=cor;x.lineWidth=6;x.strokeRect(RX,RY,RW,RH);
  const tx=530;txt(x,f.nome.toUpperCase(),tx,250,cabe(x,f.nome.toUpperCase(),W-tx-60,'400 92px "Anton",Impact'),'#efe5cf');
  txt(x,`${c.n} · ${cl.n}`,tx,310,'700 40px "Rajdhani",sans-serif',cor);
  txt(x,`${f.vila} · ${f.patente}`,tx,360,'600 34px "Rajdhani",sans-serif','#b3abbe');
  txt(x,`Nível ${f.nivel} · ${k.t[2]}`,tx,408,'600 34px "Rajdhani",sans-serif','#b3abbe');
  let ay=470;(f.afin||'').split(/\s*·\s*/).filter(Boolean).forEach((a,i)=>{const w=x.measureText(a).width;x.font='700 28px "Rajdhani",sans-serif';const ww=x.measureText(a).width+30,X=tx+i%3*(ww+10);x.fillStyle=cor+'33';x.fillRect(X,ay+Math.floor(i/3)*52,ww,42);txt(x,a,X+15,ay+30+Math.floor(i/3)*52,'700 28px "Rajdhani",sans-serif','#efe5cf')});
  const L=[['Vida',fmt(k.vida)],['Chakra',fmt(k.ck)],['Soco',fmt(k.soco)],['Arma',fmt(k.arma)],['Jutsu C',fmt(k.jut)],['Ações',k.acoes]];
  L.forEach((s,i)=>{const X=tx+(i%3)*170,Y=590+Math.floor(i/3)*96;txt(x,s[0].toUpperCase(),X,Y,'700 22px "Rajdhani",sans-serif','#7a7286');txt(x,String(s[1]),X,Y+46,'400 46px "Anton",Impact','#efe5cf')});
  /* radar */
  const n=ATR.length,R=175,cx=W/2,cy=1030,mx=Math.max(50,...ATR.map(a=>k.a[a.k]));
  const pt=(i,r)=>{const t=-Math.PI/2+i*2*Math.PI/n;return [cx+Math.cos(t)*r,cy+Math.sin(t)*r]};
  x.strokeStyle='#3a3442';x.lineWidth=2;[1,.66,.33].forEach(fr=>{x.beginPath();ATR.forEach((_,i)=>{const p=pt(i,R*fr);i?x.lineTo(...p):x.moveTo(...p)});x.closePath();x.stroke()});
  x.beginPath();ATR.forEach((a,i)=>{const p=pt(i,R*Math.max(.04,k.a[a.k]/mx));i?x.lineTo(...p):x.moveTo(...p)});x.closePath();x.fillStyle=cor+'55';x.fill();x.strokeStyle=cor;x.lineWidth=5;x.stroke();
  ATR.forEach((a,i)=>{const p=pt(i,R+52);txt(x,a.n.slice(0,3).toUpperCase(),p[0],p[1]-4,'400 30px "Anton",Impact','#efe5cf','center');txt(x,String(k.a[a.k]),p[0],p[1]+28,'700 26px "Rajdhani",sans-serif',cor,'center')});
  txt(x,'KON//FUSÃO',60,H-40,'400 30px "Anton",Impact','#7a7286');txt(x,new Date().toLocaleDateString('pt-BR'),W-60,H-40,'600 26px "Rajdhani",sans-serif','#7a7286','right');
}
async function bingoBook(f,cv){
  const x=cv.getContext('2d'),W=cv.width,H=cv.height,e=est(f),rk=RANK_BB(f.nivel);
  x.fillStyle='#e9dcbf';x.fillRect(0,0,W,H);
  for(let i=0;i<9000;i++){x.fillStyle=`rgba(90,60,20,${Math.random()*.06})`;x.fillRect(Math.random()*W,Math.random()*H,2,2)}
  const v=x.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.75);v.addColorStop(0,'#0000');v.addColorStop(1,'#5a3a1455');x.fillStyle=v;x.fillRect(0,0,W,H);
  x.strokeStyle='#3a2410';x.lineWidth=4;x.strokeRect(40,40,W-80,H-80);x.lineWidth=1.5;x.strokeRect(54,54,W-108,H-108);
  txt(x,'ビンゴブック',W/2,150,'400 64px "Yuji Syuku",serif','#2b1d10','center');txt(x,'BINGO BOOK',W/2,205,'400 44px "Anton",Impact','#7a1f1f','center');
  const ret=await carregaImg(f.ret);const RX=W/2-230,RY=250,RW=460,RH=560;
  x.fillStyle='#cdbb96';x.fillRect(RX,RY,RW,RH);if(ret){x.save();x.filter='sepia(.55) contrast(1.1)';cobre(x,ret,RX,RY,RW,RH);x.restore()}else txt(x,e.kanji||'忍',W/2,RY+RH/2+90,'400 260px "Yuji Syuku",serif','#2b1d1033','center');
  x.strokeStyle='#2b1d10';x.lineWidth=8;x.strokeRect(RX,RY,RW,RH);
  txt(x,'PROCURADO',W/2,905,'400 96px "Anton",Impact','#2b1d10','center');
  txt(x,f.nome.toUpperCase(),W/2,985,cabe(x,f.nome.toUpperCase(),W-200,'400 70px "Anton",Impact'),'#7a1f1f','center');
  x.font='700 36px "Rajdhani",sans-serif';const vila=f.vila||'?',vw=x.measureText(vila).width;txt(x,vila,W/2,1035,'700 36px "Rajdhani",sans-serif','#2b1d10','center');x.strokeStyle='#7a1f1f';x.lineWidth=5;x.beginPath();x.moveTo(W/2-vw/2-14,1022);x.lineTo(W/2+vw/2+14,1022);x.stroke();
  txt(x,`RANK ${rk}`,180,1120,'400 54px "Anton",Impact','#2b1d10');txt(x,(f.bbCond||'Vivo ou morto').toUpperCase(),W-180,1120,'700 34px "Rajdhani",sans-serif','#2b1d10','right');
  txt(x,'RECOMPENSA',W/2,1190,'700 30px "Rajdhani",sans-serif','#5a3a14','center');txt(x,(f.bbRec===0?'???':fmt(f.bbRec??Math.round(f.nivel*f.nivel*250/1000)*1000))+' ryō',W/2,1255,'400 66px "Anton",Impact','#2b1d10','center');
  const t=(f.bbTx||'').trim();if(t){x.font='600 28px "Rajdhani",sans-serif';const pal=t.split(/\s+/);let l='',y=1310;for(const p of pal){if(x.measureText(l+p).width>W-220){txt(x,l,W/2,y,'600 28px "Rajdhani",sans-serif','#3a2410','center');l='';y+=34;if(y>1380)break}l+=p+' '}if(y<=1380)txt(x,l,W/2,y,'600 28px "Rajdhani",sans-serif','#3a2410','center')}
  x.save();x.translate(W-190,330);x.rotate(-.25);x.strokeStyle='#b3122bcc';x.lineWidth=8;x.beginPath();x.arc(0,0,92,0,Math.PI*2);x.stroke();txt(x,'手配',0,24,'400 74px "Yuji Syuku",serif','#b3122bcc','center');x.restore();
}

/* =====================================================================
   ARENA
   ===================================================================== */
const ARENA_KEY='konfusao.arena';
let AR=null,arHist=[],arAcao={autor:'',tipo:'soco',rank:'C',elem:'',alvos:[],extra:0,ignora:0,dAtk:'',def:{},conds:[],nomeTec:''};
const EU=()=>cfg.perfil||null;
const NUVEM={modo:'local',db:null,rev:0,ouvindo:false,
  async init(){
    try{
      if(typeof window.claude?.use==='function'){
        const db=await Promise.race([claude.use('db'),new Promise(r=>setTimeout(()=>r(null),6000))]);
        if(db){const u=await claude.use('user');this.db=db;this.modo='artefato';
          try{const id=await u.id();const me=await u.me?.();cfg.perfil=Object.assign({},cfg.perfil||{},{id,apelido:cfg.perfil?.apelido||me?.name||'Ninja',online:true});salvaCfg()}catch(e){}
          try{mestreOnline=!!(await u.isOwner())}catch(e){}
          this.ouve();return}
        try{const u=await claude.use('user');if(u)mestreOnline=!!(await u.isOwner())}catch(e){}
      }
    }catch(e){}
    if(typeof window.claude?.use!=='function')try{const r=await fetch('/api/arena',{headers:{accept:'application/json'}});if(r.ok&&(r.headers.get('content-type')||'').includes('json')){this.modo='netlify';const v=await r.json();if(v&&v.s){AR=JSON.parse(v.s);this.rev=v.rev;this.baseS=v.s}this.pollar();return}}catch(e){}
    this.modo='local';try{AR=JSON.parse(localStorage.getItem(ARENA_KEY)||'null')}catch(e){AR=null}
  },
  ouve(){if(this.ouvindo||!this.db)return;this.ouvindo=true;
    try{this.db.doc('arena/mesa').onSnapshot(snap=>{const v=snap&&(typeof snap.data==='function'?snap.data():(snap.data!==undefined?snap.data:snap));if(v&&v.s){try{const novo=JSON.parse(v.s);if(!novo){AR=null;if(atual==='arena')rArena()}else if(!AR||novo.rev>=(AR.rev||0)){AR=novo;if(atual==='arena')rArena()}}catch(e){}}})}catch(e){}},
  /* consulta adaptativa: rápida quando a luta mexe, devagar quando parada, nada com a aba escondida */
  pollar(){let espera=1500,quietos=0;const vai=async()=>{
      /* não busca enquanto há jogada nossa por salvar: senão a versão velha do servidor atropela a jogada */
      if(!document.hidden&&atual==='arena'&&!this.sujo&&!this.salvando){try{const r=await fetch('/api/arena?rev='+encodeURIComponent(this.rev??''));const v=await r.json();
        if(!this.sujo&&!this.salvando&&v&&!v.igual&&v.rev!==this.rev){this.rev=v.rev;this.baseS=v.s||'null';AR=JSON.parse(v.s||'null');rArenaSuave();quietos=0}else quietos++}catch(e){quietos++}}
      espera=quietos<10?1500:quietos<40?4000:10000;this.timer=setTimeout(vai,espera)};
    this.acorda=()=>{quietos=0;clearTimeout(this.timer);this.timer=setTimeout(vai,400)};
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.acorda()});
    this.timer=setTimeout(vai,espera)},
  async apaga(){
    if(this.modo==='artefato'){try{await this.db.doc('arena/mesa').set({s:'null',rev:0,em:Date.now()})}catch(e){}}
    else if(this.modo==='netlify'){try{await fetch('/api/arena',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({s:'null',apaga:true})});this.rev=0;this.baseS='null'}catch(e){}}
    else{try{localStorage.removeItem(ARENA_KEY)}catch(e){}}
  },
  /* manda a luta pro servidor, uma vez por vez (várias jogadas seguidas viram um envio só, sempre sobre a versão mais nova) */
  async envia(){
    this.salvando=true;let tent=0;
    try{
      while(this.sujo&&AR&&tent++<4){
        this.sujo=false;const s=JSON.stringify(AR);
        let r,v;try{r=await fetch('/api/arena',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({s,base:this.rev})});v=await r.json()}catch(e){this.sujo=true;toast('Sem conexão com o servidor.');break}
        if(r.status===409&&v.atual){
          /* alguém salvou no meio: junta a nossa jogada com a dele em vez de jogar a nossa fora */
          let base=null,rem=null;try{base=JSON.parse(this.baseS||'null');rem=JSON.parse(v.atual.s||'null')}catch(e){}
          AR=fundeAR(base,AR,rem);this.rev=v.atual.rev;this.baseS=v.atual.s;this.sujo=true;rArenaSuave();
        }else if(v.rev!=null){this.rev=v.rev;this.baseS=s}
        else{toast(v.erro||'Não deu pra salvar a arena.');break}
      }
    }finally{this.salvando=false}
  },
  async salva(){
    if(!AR)return;this.acorda&&this.acorda();AR.rev=(AR.rev||0)+1;const s=JSON.stringify(AR);
    if(this.modo==='artefato'){try{await this.db.doc('arena/mesa').set({s,rev:AR.rev,em:Date.now()})}catch(e){toast('Não deu pra salvar online (só quem foi convidado pode mexer).')}}
    else if(this.modo==='netlify'){this.sujo=true;if(!this.salvando)await this.envia()}
    else{try{localStorage.setItem(ARENA_KEY,s)}catch(e){}}
  }};
/* junta duas versões da luta que partiram da mesma base: o que EU mudei vale, o resto vem do servidor */
function fundeAR(b,l,r){
  if(!l||!r||l.id!==r.id)return r||l;      /* outra luta (ou apagada): vale a do servidor */
  if(!b||b.id!==l.id)return l;
  const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const out=JSON.parse(JSON.stringify(r)),bm=new Map(b.comb.map(c=>[c.id,c])),lm=new Map(l.comb.map(c=>[c.id,c])),vistos=new Set(),comb=[];
  for(const c of r.comb){vistos.add(c.id);const bc=bm.get(c.id),lc=lm.get(c.id);
    if(!lc){if(!bc)comb.push(c);continue}        /* eu tirei da luta (tinha na base): sai; o outro pôs agora: fica */
    comb.push(bc&&eq(bc,lc)?c:lc)}                /* eu não mexi: vale o do servidor; eu mexi: vale o meu */
  for(const c of l.comb)if(!vistos.has(c.id)&&!bm.has(c.id))comb.push(c); /* entrou por mim */
  out.comb=comb;
  for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){
    if(k==='comb'||k==='log'||k==='rev')continue;
    if(!eq(b[k],l[k]))out[k]=l[k]}
  const ids=new Set(comb.map(c=>c.id));out.ordem=(out.ordem||[]).filter(x=>ids.has(x));
  if(out.vez>=out.ordem.length)out.vez=0;
  const chave=x=>x.em+'|'+x.t,ja=new Set((r.log||[]).map(chave)),bl=new Set((b.log||[]).map(chave));
  out.log=(r.log||[]).concat((l.log||[]).filter(x=>!bl.has(chave(x))&&!ja.has(chave(x)))).sort((x,y)=>x.em-y.em).slice(-400);
  out.rev=r.rev;return out;
}
const modoTxt=()=>({local:'Neste aparelho',artefato:'Online (Claude)',netlify:'Online (servidor)'}[NUVEM.modo]);
function lutadorDeFicha(f,lado){
  const k=calc(f),e=est(f);
  const st={...k.a,genA:k.a.gen,soco:Math.round(k.soco),arma:Math.round(k.arma),jut:Math.round(k.jut),gen:Math.round(k.gen),cura:Math.round(k.cura),res:Math.round(k.res),acoes:k.acoes,cls:f.cls,cla:f.cla,assin:f.assin||0,passo:pl(f,'Passo Fantasma'),vidaMax:Math.round(k.vida),ckMax:Math.round(k.ck)};
  return MOTOR.lutador({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),nome:f.nome,lado,fichaId:f.id,nv:f.nivel,st,kanji:e.kanji||'忍',cor:e.cor||'',vida:Math.min(st.vidaMax,f.vidaAt??st.vidaMax),ck:Math.min(st.ckMax,f.ckAt??st.ckMax),dono:f.dono||null,ret:''});
}
const NPC_TIPO={tai:['Taijutsu',{tai:.4,agi:.25,con:.25,cha:.1}],ken:['Espadachim',{agi:.4,tai:.2,con:.25,cha:.15}],nin:['Ninjutsu',{nin:.4,cha:.3,con:.2,agi:.1}],gen:['Genjutsu',{gen:.4,cha:.3,men:.15,con:.15}],shi:['Tanque',{con:.5,tai:.2,cha:.2,agi:.1}]};
function npc(nome,nv,tipo,lado,chefe){
  const [_,p]=NPC_TIPO[tipo]||NPC_TIPO.tai,tot=3*nv+30+2*nv,livres={};for(const k in p)livres[k]=Math.round(tot*p[k]);
  const f={id:'npc',nome,cla:'semcla',cls:tipo==='shi'?'shi':tipo,nivel:nv,livres,clsp:{},perks:{}};
  const L=lutadorDeFicha(f,lado);L.chefe=!!chefe;L.fichaId=null;if(chefe){L.st.vidaMax*=2;L.vida=L.st.vidaMax}return L;
}
function podeMexer(c){if(!c)return false;if(ehMestre())return true;const eu=EU();return !!(eu&&c.dono&&c.dono===eu.id)}
/* controle do mestre: só age quem ele liberou (AR.lib). A liberação zera quando a vez passa, a menos que "liberar a vez sozinho" esteja ligado. */
const liberado=c=>!!(AR&&c&&((AR.lib||[]).includes(c.id)||(c.mestreDe&&(AR.lib||[]).includes(c.mestreDe))));
function podeAgir(c){if(!c)return false;if(ehMestre())return true;return podeMexer(c)&&liberado(c)}
function ajustaLib(){const v=MOTOR.daVez(AR);AR.lib=AR.auto&&v&&v.lado==='a'?[v.id]:[]}
function passaVez(){MOTOR.proximo(AR);ajustaLib()}
function snapshot(){if(AR){arHist.push(JSON.stringify(AR));if(arHist.length>25)arHist.shift()}}
function salvaAR(){NUVEM.salva()}

/* redesenha sem voltar ao topo: guarda a rolagem da cena e o campo em foco */
let arPend=false;
function rArena(){
  const cena=$('#arena'),y=cena?cena.scrollTop:0,ae=document.activeElement;let foco=null;
  if(ae&&ae.closest&&ae.closest('#arCorpo')&&ae!==document.body){
    const da=Object.keys(ae.dataset||{})[0];
    foco={id:ae.id||'',sel:da?`[data-${da.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())}="${ae.dataset[da]}"]`:'',ini:ae.selectionStart,fim:ae.selectionEnd}}
  rArena0();
  if(cena)cena.scrollTop=y;
  if(foco){const el=foco.id?document.getElementById(foco.id):(foco.sel?document.querySelector('#arCorpo '+foco.sel):null);
    if(el){try{el.focus({preventScroll:true});if(foco.ini!=null&&el.setSelectionRange)el.setSelectionRange(foco.ini,foco.fim)}catch(x){}}}
  if(cena){cena.scrollTop=y;requestAnimationFrame(()=>{cena.scrollTop=y})}
}
/* vindo da nuvem: não atropela quem está digitando */
function rArenaSuave(){const ae=document.activeElement;if(ae&&ae.closest&&ae.closest('#arCorpo')&&/INPUT|TEXTAREA/.test(ae.tagName)){arPend=true;return}rArena()}
document.addEventListener('focusout',()=>{if(arPend){arPend=false;setTimeout(()=>{if(atual==='arena')rArena()},60)}});
function rArena0(){
  const B=$('#arCorpo'),eu=EU();
  $('#arModo').textContent=modoTxt()+(ehMestre()?' · mestre':'');
  $('#arQuem').textContent=eu?.apelido?eu.apelido:'Entrar';
  if(!AR){B.innerHTML=`<div class="arVazio"><h2>Nenhuma luta aberta</h2><p>${ehMestre()?'Abra uma arena, chame os ninjas das fichas e monte os inimigos.':'Espere o mestre abrir a arena, ou entre como mestre nas Configurações.'}</p>${ehMestre()?'<button class="bt pri" id="arNova">Abrir arena</button>':''}</div>`;const n=$('#arNova');if(n)n.onclick=novaLuta;return}
  const vez=MOTOR.daVez(AR);
  if(!arAcao.autor||!MOTOR.achar(AR,arAcao.autor))arAcao.autor=vez?.id||AR.comb[0]?.id||'';
  if(!ehMestre()&&!podeAgir(MOTOR.achar(AR,arAcao.autor))){const p=AR.comb.find(c=>!c.caido&&podeAgir(c));if(p)arAcao.autor=p.id}
  const meus=eu?AR.comb.filter(c=>!c.caido&&c.dono&&c.dono===eu.id):[],travado=!ehMestre()&&meus.length&&!meus.some(podeAgir);
  const card=c=>{const v=Math.max(0,c.vida/c.st.vidaMax*100),k=Math.max(0,c.ck/c.st.ckMax*100),eu2=EU();
    return `<div class="luta${c.caido?' caido':''}${vez&&vez.id===c.id?' vez':''}${arAcao.alvos.includes(c.id)?' alvo':''}" data-lc="${c.id}" style="--c:${esc(c.cor||(c.lado==='a'?'#4cc3ff':'#d7263d'))}">
      <div class="lTopo"><i>${esc(c.kanji||'忍')}</i><b>${esc(c.nome)}</b>${c.chefe?'<span class="tag r">CHEFE</span>':''}${vez&&vez.id===c.id?'<span class="tag">VEZ</span>':''}${c.lado==='a'&&!c.caido?(liberado(c)?'<span class="tag lib">LIBERADO</span>':'<span class="tag trv">🔒</span>'):''}${c.dono&&eu2&&c.dono===eu2.id?'<span class="tag b">seu</span>':''}</div>
      <div class="lBar"><span class="v" style="width:${v}%"></span>${c.escudo.v?`<span class="e" style="width:${Math.min(100,c.escudo.v/c.st.vidaMax*100)}%"></span>`:''}</div><small>${fmt(c.vida)} / ${fmt(c.st.vidaMax)}${c.escudo.v?` · ⛨ ${fmt(c.escudo.v)}`:''}</small>
      <div class="lBar ck"><span class="v" style="width:${k}%"></span></div><small>${fmt(c.ck)} / ${fmt(c.st.ckMax)} chakra · ${MOTOR.acoesDe(c)-(vez&&vez.id===c.id?c.seq:0)} ação(ões)</small>
      ${c.cond.length?`<div class="lCond">${c.cond.map(k=>`<span>${esc(k.n)}${k.c?' ×'+k.c:''}${k.t<90?' '+k.t:''}</span>`).join('')}</div>`:''}
      ${estadoClasse(c)}
      <div class="lBt">${livres(c)}${ehMestre()&&c.lado==='a'&&!c.caido?`<button class="bt mini${liberado(c)?' on':''}" data-lb="${c.id}">${liberado(c)?'Travar':'Liberar'}</button>`:''}${ehMestre()?`<button class="bt mini" data-lv="${c.id}">Vida/chakra</button><button class="bt mini" data-lk="${c.id}">Condição</button><button class="bt mini" data-lx="${c.id}" aria-label="Tirar da luta">✕</button>`:''}${!c.dono&&eu?`<button class="bt mini" data-lm="${c.id}">É meu</button>`:''}</div></div>`};
  const al=AR.comb.filter(c=>c.lado==='a'),ini=AR.comb.filter(c=>c.lado==='i');
  const A=arAcao,autor=MOTOR.achar(AR,A.autor),ehDano=!['cura','escudo','plano','alem','leitura'].includes(A.tipo);
  const tecs=autor?.fichaId?(fichas.find(x=>x.id===autor.fichaId)?.jutsus||[]):[];
  B.innerHTML=`<div class="arTopoInfo"><b>${esc(AR.nome)}</b><span>Rodada ${AR.rodada}</span><span>Vez: ${esc(vez?.nome||'—')}</span>
    <button class="bt" id="arCalc">∑ Calculadora</button>${ehMestre()?`<button class="bt" id="arLibTodos">🔓 Liberar aliados</button><button class="bt" id="arTravaTodos">🔒 Travar todos</button><label class="arAuto"><input type="checkbox" id="arAuto"${AR.auto?' checked':''}> liberar a vez sozinho</label>`:''}${ehMestre()?`<button class="bt" id="arAdd">+ Lutador</button><button class="bt" id="arIni">${AR.ordem.length?'Reiniciar ordem':'Começar luta'}</button><button class="bt" id="arFecha">Encerrar</button>`:''}</div>
  <div class="arCampo">
   <section class="arLado ini"><h3>Inimigos</h3><div class="arTira">${ini.map(card).join('')||'<p class="trv">Ninguém.</p>'}</div></section>
   <section class="arLado ali"><h3>Aliados</h3><div class="arTira">${al.map(card).join('')||'<p class="trv">Ninguém.</p>'}</div></section>
  </div>
  <div class="arHud">
   <section class="aJan aVoce">${travado?'<div class="arTrava">🔒 Aguardando o mestre liberar o seu movimento.</div>':''}${autor?cabecaAutor(autor,vez):'<p class="trv">Escolha quem age.</p>'}
     <div class="campo"><label for="aAutor">Quem age</label><select id="aAutor">${AR.comb.filter(c=>!c.caido).map(c=>`<option value="${c.id}"${c.id===A.autor?' selected':''}${podeAgir(c)?'':' disabled'}>${esc(c.nome)}${!ehMestre()&&podeMexer(c)&&!liberado(c)?' 🔒':''}</option>`).join('')}</select></div></section>
   <section class="aJan aCmd"><h3>Comandos</h3><ul class="aMenu">${Object.entries(MOTOR.TIPOS).filter(([k])=>!['plano','leitura'].includes(k)||autor?.st.cls==='chi').map(([k,n])=>`<li><button type="button" class="${k===A.tipo?'on':''}" data-tp="${k}"><i aria-hidden="true">☛</i><em aria-hidden="true">${TIPO_IC[k]||'•'}</em>${n}</button></li>`).join('')}
     <li class="sep"><button type="button" id="aProx"${vez&&podeAgir(vez)?'':' disabled'}><i aria-hidden="true">☛</i><em aria-hidden="true">⏭</em>Passar a vez</button></li>
     ${ehMestre()?`<li><button type="button" id="aDesfaz"${arHist.length?'':' disabled'}><i aria-hidden="true">☛</i><em aria-hidden="true">↶</em>Desfazer</button></li><li><button type="button" id="aMestreVC"><i aria-hidden="true">☛</i><em aria-hidden="true">±</em>Dano / cura</button></li><li><button type="button" id="aMestreCd"><i aria-hidden="true">☛</i><em aria-hidden="true">☍</em>Efeitos</button></li>`:''}</ul></section>
   <section class="aJan aSub"><h3>${esc(MOTOR.TIPOS[A.tipo]||'Ação')}</h3>
     <div class="campos">
      <div class="campo"><label for="aAutor">Quem age</label><select id="aAutor">${AR.comb.filter(c=>!c.caido).map(c=>`<option value="${c.id}"${c.id===A.autor?' selected':''}${podeAgir(c)?'':' disabled'}>${esc(c.nome)}${!ehMestre()&&podeMexer(c)&&!liberado(c)?' 🔒':''}</option>`).join('')}</select></div>
      ${['jutsu','genjutsu','tecnica','cura','escudo'].includes(A.tipo)?`<div class="campo"><label for="aRank">Rank</label><select id="aRank">${Object.keys(MOTOR.RKM).map(r=>`<option${r===A.rank?' selected':''}>${r}</option>`).join('')}</select></div>`:''}
      ${A.tipo==='jutsu'?`<div class="campo"><label for="aElem">Elemento</label><select id="aElem"><option value="">Nenhum</option>${['katon','fuuton','raiton','doton','suiton'].map(e=>`<option value="${e}"${e===A.elem?' selected':''}>${EL[e]}</option>`).join('')}</select></div>`:''}
      ${tecs.length&&A.tipo!=='soco'&&A.tipo!=='arma'?`<div class="campo"><label for="aTec">Técnica</label><select id="aTec"><option value="">—</option>${tecs.map(j=>`<option${j.n===A.nomeTec?' selected':''}>${esc(j.n)}</option>`).join('')}</select></div>`:''}
     </div>
     ${opcoesAcao(autor)}
     ${['plano','alem'].includes(A.tipo)?'':`<div class="campo"><label>Alvos <small>(toque nos cartões ou aqui; mais de um = em área)</small></label><div class="aAlvos">${AR.comb.filter(c=>!c.caido).map(c=>`<button class="${A.alvos.includes(c.id)?'on':''}" data-aa="${c.id}">${esc(c.nome)}</button>`).join('')}</div></div>`}
     ${ehDano?`<div class="campos"><div class="campo"><label for="aDado">d20 do ataque</label><input id="aDado" type="number" min="1" max="20" placeholder="auto" value="${A.dAtk||''}"></div>
      <div class="campo"><label for="aExtra">Bônus extra</label><input id="aExtra" type="number" value="${A.extra||0}"></div>
      <div class="campo"><label for="aIgn">Ignora resistência</label><select id="aIgn">${[[0,'Não'],[.5,'50%'],[.75,'75%']].map(([v,n])=>`<option value="${v}"${+A.ignora===v?' selected':''}>${n}</option>`).join('')}</select></div></div>
      <div class="campo"><label>Condição extra no acerto</label><div class="aAlvos">${['Atordoado','Preso','Derrubado','Sangrando','Envenenado','Cego','Chakra bloqueado','Amedrontado','Em genjutsu'].map(n=>`<button class="${A.conds.includes(n)?'on':''}" data-acn="${n}">${n}</button>`).join('')}</div></div>
      ${A.alvos.length?`<div class="aDefs"><h3>Defesa de cada alvo</h3>${A.alvos.map(id=>{const a=MOTOR.achar(AR,id);if(!a)return '';const d=A.def[id]||{tipo:'nenhuma'};return `<div class="aAl"><div class="aDef"><b>${esc(a.nome)}</b>
        <select data-dt="${id}" aria-label="Defesa de ${esc(a.nome)}">${Object.entries(MOTOR.DEFS).filter(([k])=>k!=='aparar'||a.st.cls==='ken').filter(([k])=>k!=='madeira'||(a.st.cls==='kug'&&AR.comb.some(m=>m.mestreDe===a.id&&m.parceiro==='marionete'&&!m.caido))).map(([k,n])=>`<option value="${k}"${k===d.tipo?' selected':''}>${n}${k==='kawarimi'?' (50 chakra)':k==='negar'?' (só jutsu)':''}</option>`).join('')}</select>
        ${d.tipo!=='nenhuma'?`<input type="number" min="1" max="20" placeholder="d20 auto" data-dd="${id}" value="${d.d||''}" aria-label="Dado da defesa"><input type="number" placeholder="bônus" data-dx="${id}" value="${d.extra||''}" aria-label="Bônus extra da defesa">`:''}
        ${d.tipo==='negar'?`<select data-dr="${id}" aria-label="Rank do jutsu de defesa">${Object.keys(MOTOR.RKM).map(r=>`<option${r===(d.rank||'C')?' selected':''}>${r}</option>`).join('')}</select>`:''}</div>${cartaAlvo(autor,a)}</div>`}).join('')}</div>`:''}`:''}
     ${autor?`<p class="aPrev">${previa(autor)}</p>`:''}
     <div class="aBts"><button class="bt pri" id="aVai"${autor&&podeAgir(autor)?'':' disabled'}>Resolver</button></div>
   </section>
  </div>
  <section class="bloco arLog"><h2>Registro <button class="bt mini" id="arCopia">Copiar pro Discord</button></h2><div id="arLogTx">${AR.log.slice(-80).reverse().map(l=>`<p>${esc(l.t)}</p>`).join('')}</div></section>`;
  bindArena();
}
const TIPO_IC={soco:'✊',arma:'⚔',tecnica:'💥',jutsu:'🔥',genjutsu:'👁',cura:'✚',escudo:'⛨',plano:'📜',leitura:'🔎',alem:'✸'};
/* ---------- cartões da calculadora da arena ---------- */
const pct=n=>`${n}%`;
function cabecaAutor(c,vez){
  const n=MOTOR.acoesDe(c),usadas=vez&&vez.id===c.id?c.seq:0,pen=SEQ.pen*usadas;
  const k=c.cond.map(x=>x.n+(x.c?' ×'+x.c:'')).join(', ');
  return `<div class="aQuem" style="--c:${esc(c.cor||(c.lado==='a'?'#4cc3ff':'#d7263d'))}"><i>${esc(c.kanji||'忍')}</i><div><b>${esc(c.nome)}</b><small>${fmt(c.vida)}/${fmt(c.st.vidaMax)} vida · ${fmt(c.ck)}/${fmt(c.st.ckMax)} chakra</small></div>
    <div class="aChips"><span>${n-usadas} de ${n} ação(ões)</span>${pen?`<span class="r">−${pen} na próxima</span>`:''}${vez&&vez.id===c.id?'<span class="on">É a vez</span>':'<span>Fora da vez</span>'}${k?`<span class="r">${esc(k)}</span>`:''}</div></div>`;
}
function cartaAlvo(autor,a){
  const A=arAcao;
  if(['cura','escudo'].includes(A.tipo)){const b=MOTOR.danoBase(autor,A.tipo,A.rank);return `<div class="aPv"><span>${A.tipo==='cura'?'Cura':'Escudo'} de <b>${fmt(b)}</b> em ${esc(a.nome)}</span></div>`}
  if(A.nomeTec==='Kikaichū Kyūshū')return `<div class="aPv"><span>Sem dano. Marca ${esc(a.nome)} e drena <b>${ABURAME.dreno}</b> de chakra na hora (tem ${fmt(a.ck)}).</span></div>`;
  const p=MOTOR.previa(AR,autor,{...A,alvos:A.alvos},a),pr=p.pr,d=p.dano;
  const depois=x=>Math.max(0,a.vida-Math.max(0,x-p.escudo));
  const barra=[['erro',pr.erro,'#8a8f98'],['evitou',pr.evitou,'#4cc3ff'],['bloq',pr.bloq,'#7d6cff'],['raspao',pr.raspao,'#ffb020'],['acerto',pr.acerto,'#e5384f']].filter(x=>x[1]>0);
  return `<div class="aPv">
    <div class="aPvLn"><span>Ataque <b>d20 ${p.atk.b>=0?'+':''}${p.atk.b}</b></span>${p.def?`<span>Defesa <b>d20 ${p.def.b>=0?'+':''}${p.def.b}</b></span>`:`<span>${p.dt==='madeira'?'Escudo de Madeira':'Sem defesa'}</span>`}<span>Resist. <b>${fmt(A.tipo==='genjutsu'?a.st.cha:a.st.res)}</b></span>${p.escudo?`<span>⛨ <b>${fmt(p.escudo)}</b></span>`:''}</div>
    <div class="aPvBar" role="img" aria-label="Chances do golpe">${barra.map(([k,v,c])=>`<i style="width:${v}%;background:${c}" title="${k} ${v}%"></i>`).join('')}</div>
    <div class="aPvLn leg">${pr.acerto?`<span style="--c:#e5384f">Acerta ${pct(pr.acerto)}</span>`:''}${pr.raspao?`<span style="--c:#ffb020">Raspão ${pct(pr.raspao)}</span>`:''}${pr.bloq?`<span style="--c:#7d6cff">Bloqueado ${pct(pr.bloq)}</span>`:''}${pr.evitou?`<span style="--c:#4cc3ff">Evita ${pct(pr.evitou)}</span>`:''}${pr.erro?`<span style="--c:#8a8f98">Erro ${pct(pr.erro)}</span>`:''}</div>
    <div class="aPvLn dn"><span>Acerto <b>${fmt(d.acerto)}</b> → ${fmt(depois(d.acerto))}</span><span>Raspão <b>${fmt(d.raspao)}</b></span><span>Crítico <b>${fmt(d.crit)}</b> → ${fmt(depois(d.crit))}</span></div>
    ${contaDano(a,p,depois)}
    ${p.atk.nota.length?`<small class="aNota">${esc(p.atk.nota.join(' · '))}${p.def?.nota.length?' | defesa: '+esc(p.def.nota.join(' · ')):''}</small>`:''}</div>`;
}
/* quadro do golpe: total, o que sobra de vida e a conta passo a passo (como na arena do Api-Cultura) */
function contaDano(a,p,depois){
  const crit=+arAcao.dAtk===20,k=crit?'crit':'acerto',v=p.dano[k],sobra=depois(v),mx=a.st.vidaMax||1,pv=Math.max(0,a.vida/mx*100),ps=Math.max(0,sobra/mx*100);
  const passos=(p.conta[k]||[]).map(([n,x])=>`<span>${esc(String(n))} <b>${esc(String(x))}</b></span>`).join('');
  return `<div class="aDet"><div class="aDetTot"><small>em ${esc(a.nome)}</small><b class="${crit?'crit':''}">${fmt(v)}</b><u>${crit?'CRÍTICO · ':''}se acertar</u>
    <i class="aDetBar"><s style="width:${pv.toFixed(1)}%"></s><em style="left:${ps.toFixed(1)}%;width:${Math.max(0,pv-ps).toFixed(1)}%"></em></i><u>${sobra<=0?'derruba':'sobra '+fmt(sobra)+' de vida'}</u></div>
    <details class="aDetConta"${arConta?' open':''}><summary>ver a conta<u>${p.escudo?'⛨ '+fmt(p.escudo)+' de escudo':''}</u></summary><div class="aPassos">${passos}<span class="fim">= <b>${fmt(v)}</b></span></div></details>
    <div class="aDetCrit" role="group" aria-label="crítico"><button type="button" class="${crit?'':'on'}" data-crit="0">golpe normal</button><button type="button" class="c ${crit?'on':''}" data-crit="1">✸ crítico</button></div></div>`;
}
let arConta=false;
document.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('aDetConta'))arConta=e.target.open},true);
function previa(autor){
  const A=arAcao;const ba=MOTOR.bonusAtaque(AR,autor,A.tipo,+A.extra||0,MOTOR.achar(AR,A.alvos[0]),{maestria:A.maestria,previa:true}),b=MOTOR.danoBase(autor,A.tipo,A.rank),cu=MOTOR.custo(A.tipo,A.rank,autor,A.maestria);
  if(A.tipo==='plano')return `Prepara um plano (${autor.planos||0}/${1+(autor.st.assin||0)} prontos). Depois, no cartão, use o plano em alguém: +2 pra aliado ou −2 pra inimigo no próximo dado.`;
  if(A.tipo==='leitura')return 'Leitura de Combate: mostra vida, chakra e condições do alvo. Aliados ganham +1 contra ele por 2 turnos.';
  if(A.tipo==='alem'){const e=MOTOR.ESTAGIOS[A.est||'I'];return `Estágio ${A.est||'I'}: +${String(e[0]).replace('.',',')}x de dano, escudo de ${fmt(autor.st.vidaMax*e[1])}${e[2]?', +1 ação':''}, Controle DT ${e[3]} a cada turno. Dura 4 turnos e deixa Exausto.`}
  if(A.tipo==='cura')return `Cura ${fmt(b)} por alvo · custa ${cu} chakra (tem ${fmt(autor.ck)}).`;
  if(A.tipo==='escudo')return `Escudo de ${fmt(b)} por alvo, dura 3 turnos · custa ${cu} chakra.`;
  return `Ataque d20 ${ba.b>=0?'+':''}${ba.b}${ba.nota.length?' ('+ba.nota.join(', ')+')':''} · dano base ${fmt(b)}${cu?` · custa ${cu} chakra (tem ${fmt(autor.ck)})`:''}.`;
}
function bindArena(){
  const A=arAcao,re=()=>rArena();
  const on=(s,ev,fn)=>{const el=$(s);if(el)el[ev]=fn};
  on('#arAdd','onclick',addLutador);on('#arIni','onclick',()=>{snapshot();MOTOR.iniciar(AR);ajustaLib();salvaAR();re()});
  on('#arFecha','onclick',()=>{const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">ENCERRAR A LUTA?</h2><p style="color:var(--mut)">A vida e o chakra de quem veio de ficha voltam pra ficha.</p><div style="display:flex;gap:8px"><button class="bt red" data-ok>Encerrar</button><button class="bt" data-fecha>Cancelar</button></div>`);$('[data-ok]',m).onclick=()=>{for(const c of AR.comb){const f=c.fichaId&&fichas.find(x=>x.id===c.fichaId);if(f){f.vidaAt=c.vida;f.ckAt=c.ck}}salvar();AR=null;arHist=[];NUVEM.apaga();m.remove();re()}});
  on('#aAutor','onchange',e=>{A.autor=e.target.value;A.nomeTec='';re()});
  $$('[data-tp]').forEach(b=>b.onclick=()=>{A.tipo=b.dataset.tp;toca('aba');re()});
  on('#aMestreVC','onclick',()=>{const id=A.alvos[0]||A.autor;const b=$(`[data-lv="${id}"]`);if(b)b.click();else toast('Marque um alvo.')});
  on('#aMestreCd','onclick',()=>{const id=A.alvos[0]||A.autor;const b=$(`[data-lk="${id}"]`);if(b)b.click();else toast('Marque um alvo.')});
  $$('[data-crit]').forEach(b=>b.onclick=()=>{A.dAtk=b.dataset.crit==='1'?20:'';re()});on('#aRank','onchange',e=>{A.rank=e.target.value;re()});on('#aElem','onchange',e=>{A.elem=e.target.value;re()});
  on('#aTec','onchange',e=>{A.nomeTec=e.target.value;const au=MOTOR.achar(AR,A.autor),f=au&&fichas.find(x=>x.id===au.fichaId),j=f?.jutsus?.find(x=>x.n===A.nomeTec),d=j&&JT.find(x=>x[1]===j.n);if(j)A.maestria=j.m||'Intermediário';if(d||j){const r=j.r||d?.[2];if(r)A.rank=r;const fx=JT_FX[A.nomeTec];if(fx){A.tipo=fx.tipo;A.elem='';A.ignora=fx.ignora||0;A.conds=[...(fx.conds||[])]}else if(d&&EL[d[0]]&&['katon','fuuton','raiton','doton','suiton'].includes(d[0])){A.tipo='jutsu';A.elem=d[0]}else if(d&&d[0]==='gen')A.tipo='genjutsu';else if(d&&d[0]==='corpo')A.tipo='tecnica';else if(d&&d[0]==='med')A.tipo='cura'}re()});
  on('#aDado','onchange',e=>{A.dAtk=Math.max(1,Math.min(20,+e.target.value||0))||'';re()});on('#aExtra','onchange',e=>{A.extra=+e.target.value||0;re()});on('#aIgn','onchange',e=>{A.ignora=+e.target.value;re()});
  $$('[data-aa]').forEach(b=>b.onclick=()=>{const id=b.dataset.aa;A.alvos=A.alvos.includes(id)?A.alvos.filter(x=>x!==id):[...A.alvos,id];toca('aba');re()});
  $$('[data-lc]').forEach(c=>c.onclick=e=>{if(e.target.closest('button'))return;const id=c.dataset.lc;A.alvos=A.alvos.includes(id)?A.alvos.filter(x=>x!==id):[...A.alvos,id];toca('aba');re()});
  $$('[data-acn]').forEach(b=>b.onclick=()=>{const n=b.dataset.acn;A.conds=A.conds.includes(n)?A.conds.filter(x=>x!==n):[...A.conds,n];re()});
  $$('[data-dt]').forEach(s=>s.onchange=()=>{A.def[s.dataset.dt]={...(A.def[s.dataset.dt]||{}),tipo:s.value};re()});
  $$('[data-dd]').forEach(s=>s.onchange=()=>{(A.def[s.dataset.dd]=A.def[s.dataset.dd]||{tipo:'esquiva'}).d=Math.max(1,Math.min(20,+s.value||0))||0;re()});
  $$('[data-dx]').forEach(s=>s.onchange=()=>{(A.def[s.dataset.dx]=A.def[s.dataset.dx]||{tipo:'esquiva'}).extra=+s.value||0;re()});
  $$('[data-dr]').forEach(s=>s.onchange=()=>{(A.def[s.dataset.dr]=A.def[s.dataset.dr]||{tipo:'negar'}).rank=s.value});
  on('#aMae','onchange',e=>{A.maestria=e.target.value;re()});on('#aEst','onchange',e=>{A.est=e.target.value;re()});on('#aEstilo','onchange',e=>{A.estilo=e.target.value;re()});
  const ck=(id,k)=>{const el=$(id);if(el)el.onchange=()=>{A[k]=el.checked;re()}};ck('#aFolha','folha');ck('#aBist','bisturi');ck('#aLimpa','limpa');
  $$('[data-po]').forEach(s=>s.onchange=()=>{const c=MOTOR.achar(AR,s.dataset.po);const e=MOTOR.postura(AR,c,s.value);if(e){toast(e);re();return}salvaAR();toca('aba');re()});
  $$('[data-oc]').forEach(b=>b.onclick=()=>{const c=MOTOR.achar(AR,b.dataset.oc);snapshot();const e=MOTOR.entraOculto(AR,c);if(e){arHist.pop();return toast(e)}salvaAR();re()});
  $$('[data-pl]').forEach(b=>b.onclick=()=>{const c=MOTOR.achar(AR,b.dataset.pl);const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">USAR PLANO</h2><p style="color:var(--mut)">Aliado ganha +2 no próximo dado. Inimigo leva −2.</p><div class="aAlvos">${AR.comb.filter(x=>!x.caido).map(x=>`<button data-pv="${x.id}">${esc(x.nome)} ${x.lado===c.lado?'(+2)':'(−2)'}</button>`).join('')}</div><button class="bt" data-fecha style="margin-top:10px">Cancelar</button>`);
    $$('[data-pv]',m).forEach(x=>x.onclick=()=>{const al=MOTOR.achar(AR,x.dataset.pv);snapshot();const e=MOTOR.usaPlano(AR,c,al,al.lado===c.lado?2:-2);if(e)return toast(e);salvaAR();m.remove();re()})});
  $$('[data-dsa]').forEach(b=>b.onclick=()=>{const c=MOTOR.achar(AR,b.dataset.dsa);snapshot();if(MOTOR.temC(c,'Desarmado'))c.cond=c.cond.filter(k=>k.n!=='Desarmado');else MOTOR.poeCond(c,'Desarmado',99);MOTOR.log(AR,`🗡 ${c.nome} ${MOTOR.temC(c,'Desarmado')?'perdeu a arma':'pegou a arma de volta'}.`);salvaAR();re()});
  on('#arLibTodos','onclick',()=>{snapshot();AR.lib=AR.comb.filter(c=>c.lado==='a'&&!c.caido).map(c=>c.id);toast('Aliados liberados');salvaAR();re()});
  on('#arTravaTodos','onclick',()=>{snapshot();AR.lib=[];toast('Todos travados');salvaAR();re()});
  on('#arAuto','onchange',e=>{AR.auto=e.target.checked;if(AR.auto)ajustaLib();salvaAR();re()});
  $$('[data-lb]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const id=b.dataset.lb;AR.lib=(AR.lib||[]).includes(id)?AR.lib.filter(x=>x!==id):[...(AR.lib||[]),id];salvaAR();re()});
  on('#aVai','onclick',()=>{
    const autor=MOTOR.achar(AR,A.autor);if(!podeMexer(autor))return toast('Esse ninja não é seu.');if(!podeAgir(autor))return toast('O mestre ainda não liberou o seu movimento.');
    snapshot();
    const marca=autor.st.cls==='kag'&&A.alvos.length&&A.alvos.every(id=>(autor.marcas?.[id]||0)>=3);
    const r=MOTOR.agir(AR,{autor:A.autor,tipo:A.tipo,rank:A.rank,elem:A.tipo==='jutsu'?A.elem:'',alvos:A.alvos,extra:+A.extra||0,ignora:+A.ignora||0,dAtk:+A.dAtk||0,def:A.def,conds:A.conds,nomeTec:A.nomeTec,maestria:A.maestria||'Intermediário',folha:!!A.folha,bisturi:!!A.bisturi,limpa:!!A.limpa,estilo:A.estilo||'',est:A.est||'I',ocultoMarca:marca});
    if(!r.ok){arHist.pop();return toast(r.erro)}
    const ult=r.linhas.join(' ');if(/CRÍTICO/.test(ult))sfx('gongo');else if(/✔|◐|▣/.test(ult))toca('entra');else toca('aba');
    A.dAtk='';A.def={};A.conds=[];A.folha=false;A.bisturi=false;
    if(r.fimTurno&&MOTOR.daVez(AR)?.id===A.autor){toast(r.quebra?'Sequência quebrada: a vez passa.':'Acabaram as ações: a vez passa.');passaVez();A.autor=MOTOR.daVez(AR)?.id||A.autor;A.alvos=[]}
    salvaAR();re();
  });
  on('#aProx','onclick',()=>{if(!podeAgir(MOTOR.daVez(AR)))return toast('O mestre ainda não liberou o seu movimento.');snapshot();passaVez();A.autor=MOTOR.daVez(AR)?.id||A.autor;A.alvos=[];A.def={};toca('aba');salvaAR();re()});
  on('#aDesfaz','onclick',()=>{const s=arHist.pop();if(s){AR=JSON.parse(s);salvaAR();toast('Desfeito');re()}});
  on('#arCopia','onclick',async()=>{const t=AR.log.slice(-40).map(l=>l.t).join('\n');try{await navigator.clipboard.writeText('```\n'+t+'\n```');toast('Copiado')}catch(e){modal(`<textarea readonly style="min-height:300px">${esc(t)}</textarea><button class="bt" data-fecha>Fechar</button>`)}});
  $$('[data-lx]').forEach(b=>b.onclick=()=>{snapshot();AR.comb=AR.comb.filter(c=>c.id!==b.dataset.lx);AR.ordem=AR.ordem.filter(x=>x!==b.dataset.lx);if(AR.vez>=AR.ordem.length)AR.vez=0;A.alvos=A.alvos.filter(x=>x!==b.dataset.lx);salvaAR();re()});
  $$('[data-lm]').forEach(b=>b.onclick=()=>{const c=MOTOR.achar(AR,b.dataset.lm),eu=EU();if(!eu)return login();if(c.dono&&!ehMestre())return;c.dono=eu.id;salvaAR();toast(`${c.nome} agora é seu.`);re()});
  $$('[data-lv]').forEach(b=>b.onclick=()=>{const c=MOTOR.achar(AR,b.dataset.lv);const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">${esc(c.nome)}</h2><div class="campos"><div class="campo"><label for="mV">Vida</label><input id="mV" type="number" value="${c.vida}"></div><div class="campo"><label for="mC">Chakra</label><input id="mC" type="number" value="${c.ck}"></div><div class="campo"><label for="mE">Escudo</label><input id="mE" type="number" value="${c.escudo.v}"></div></div><label style="display:flex;gap:8px;align-items:center;min-height:40px"><input type="checkbox" id="mCh"${c.chefe?' checked':''}> Chefe (turnos intercalados)</label><label style="display:flex;gap:8px;align-items:center;min-height:40px"><input type="checkbox" id="mCa"${c.caido?' checked':''}> Caído</label><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-ok>Salvar</button><button class="bt" data-fecha>Cancelar</button></div>`);
    $('[data-ok]',m).onclick=()=>{snapshot();c.vida=Math.max(0,+$('#mV',m).value);c.ck=Math.max(0,+$('#mC',m).value);c.escudo={v:Math.max(0,+$('#mE',m).value),t:c.escudo.t||3};c.chefe=$('#mCh',m).checked;c.caido=$('#mCa',m).checked;MOTOR.log(AR,`✎ Mestre ajustou ${c.nome}: ${c.vida} vida, ${c.ck} chakra.`);salvaAR();m.remove();re()}});
  $$('[data-lk]').forEach(b=>b.onclick=()=>{const c=MOTOR.achar(AR,b.dataset.lk);const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">CONDIÇÕES · ${esc(c.nome)}</h2><div class="aAlvos">${COND.map(k=>`<button class="${c.cond.some(x=>x.n===k[0])?'on':''}" data-kn="${esc(k[0])}">${esc(k[0])}</button>`).join('')}</div><div class="campo" style="margin-top:10px"><label for="kT">Duração (turnos)</label><input id="kT" type="number" min="1" value="2"></div><button class="bt" data-fecha style="margin-top:10px">Pronto</button>`);
    $$('[data-kn]',m).forEach(x=>x.onclick=()=>{snapshot();const n=x.dataset.kn;if(c.cond.some(k=>k.n===n))c.cond=c.cond.filter(k=>k.n!==n);else MOTOR.poeCond(c,n,Math.max(1,+$('#kT',m).value||2));x.classList.toggle('on');salvaAR();re()})});
}
function novaLuta(){const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">ABRIR ARENA</h2><div class="campo"><label for="nA">Nome da luta</label><input id="nA" value="Ponte de Tazuna"></div><div class="campo"><label for="nI">Quem puxou a briga</label><select id="nI"><option value="a">Aliados</option><option value="i">Inimigos</option></select></div><div style="display:flex;gap:8px;margin-top:10px"><button class="bt pri" data-ok>Abrir</button><button class="bt" data-fecha>Cancelar</button></div>`);
  $('[data-ok]',m).onclick=()=>{AR=MOTOR.novaArena($('#nA',m).value.trim()||'Arena');AR.ini=$('#nI',m).value;arHist=[];salvaAR();m.remove();sfx('gongo');rArena();addLutador()}}
function addLutador(){
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">CHAMAR PRA LUTA</h2>
  <div class="campo"><label>Das fichas</label><div class="aAlvos">${fichas.filter(f=>!f.morto).map(f=>`<button data-af="${esc(f.id)}">${esc(f.nome)}</button>`).join('')||'<span class="trv">Nenhuma ficha.</span>'}</div></div>
  ${(()=>{const L=AR.comb.filter(c=>c.fichaId&&!c.caido).flatMap(c=>{const f=fichas.find(x=>x.id===c.fichaId);return (f?.parceiros||[]).map(p=>({c,f,p}))});return L.length?`<div class="campo"><label>Invocar parceiro <small>(age no turno do dono)</small></label><div class="aAlvos">${L.map(({c,p})=>`<button data-ip="${esc(c.id)}|${esc(p.id)}">${esc(p.nome)} · ${esc(c.nome)}</button>`).join('')}</div></div>`:''})()}
  <div class="campo"><label for="lLado">Lado</label><select id="lLado"><option value="a">Aliados</option><option value="i">Inimigos</option></select></div>
  <h3 style="font:400 20px var(--disp);margin:14px 0 6px">NPC rápido</h3><div class="campos"><div class="campo"><label for="nN">Nome</label><input id="nN" value="Ninja da Névoa"></div><div class="campo"><label for="nV">Nível</label><input id="nV" type="number" min="1" max="100" value="20"></div>
  <div class="campo"><label for="nT">Estilo</label><select id="nT">${Object.entries(NPC_TIPO).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></div>
  <div class="campo"><label for="nQ">Quantos</label><input id="nQ" type="number" min="1" max="20" value="1"></div><div class="campo"><label for="nHP">Vida <small>(vazio = automática)</small></label><input id="nHP" type="number" min="1" placeholder="auto"></div></div>
  <label style="display:flex;gap:8px;align-items:center;min-height:40px"><input type="checkbox" id="nC"> Chefe (vida dobrada, turnos intercalados)</label>
  <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="bt pri" id="nAdd">Criar NPC</button><button class="bt" id="nSalva">Salvar no bestiário</button><button class="bt" data-fecha>Fechar</button></div>
  <h3 style="font:400 20px var(--disp);margin:14px 0 6px">Bestiário <small style="font:12px var(--corpo,inherit);opacity:.7">(toque pra chamar pra luta)</small></h3><div class="aAlvos" id="nBest"></div>`);
  $$('[data-ip]',m).forEach(b=>b.onclick=()=>{const [cid,pid]=b.dataset.ip.split('|'),c=MOTOR.achar(AR,cid),f=fichas.find(x=>x.id===c.fichaId),p=f.parceiros.find(x=>x.id===pid);snapshot();const L=lutadorDeParceiro(f,p,c);AR.comb.push(L);MOTOR.log(AR,`💨 ${c.nome} invoca ${p.nome}.`);poofSom();b.disabled=true;salvaAR();rArena()});
  $$('[data-af]',m).forEach(b=>b.onclick=()=>{const f=fichas.find(x=>x.id===b.dataset.af);snapshot();AR.comb.push(lutadorDeFicha(f,$('#lLado',m).value));MOTOR.log(AR,`＋ ${f.nome} entrou na luta.`);b.disabled=true;salvaAR();rArena()});
  /* cria 1 ou vários NPCs de uma vez (Capanga 1, Capanga 2...), com vida opcional */
  const criaNpcs=(d)=>{
    snapshot();const q=Math.max(1,Math.min(20,+d.qtd||1)),vida=Math.round(+d.vida)||0,lado=$('#lLado',m).value;let ult=null;
    for(let i=1;i<=q;i++){
      const L=npc(q>1?`${d.nome} ${i}`:d.nome,d.nv,d.tipo,lado,d.chefe);
      if(vida>0){L.st.vidaMax=vida;L.vida=vida}
      AR.comb.push(L);ult=L}
    MOTOR.log(AR,q>1?`＋ ${q}× ${d.nome} (NPC) entraram na luta.`:`＋ ${ult.nome} (NPC) entrou na luta.`);
    salvaAR();toast(q>1?`${q} NPCs criados`:ult.nome+' criado');rArena()};
  const lerForm=()=>({nome:$('#nN',m).value.trim()||'NPC',nv:Math.max(1,Math.min(100,+$('#nV',m).value||10)),tipo:$('#nT',m).value,chefe:$('#nC',m).checked,qtd:Math.max(1,Math.min(20,+$('#nQ',m).value||1)),vida:+$('#nHP',m).value||0});
  const pintaBest=()=>{const B=cfg.bestiario||[],el=$('#nBest',m);
    el.innerHTML=B.length?B.map(x=>`<span style="display:inline-flex;gap:2px"><button data-bs="${esc(x.id)}">${esc(x.nome)} · nv ${x.nv}${x.qtd>1?' ×'+x.qtd:''}${x.chefe?' ★':''}</button><button data-bx="${esc(x.id)}" title="Apagar do bestiário" aria-label="Apagar ${esc(x.nome)} do bestiário">✕</button></span>`).join(''):'<span class="trv">Vazio. Monte um NPC acima e toque em “Salvar no bestiário”.</span>';
    $$('[data-bs]',el).forEach(b=>b.onclick=()=>{const x=(cfg.bestiario||[]).find(y=>y.id===b.dataset.bs);if(x)criaNpcs(x)});
    $$('[data-bx]',el).forEach(b=>b.onclick=()=>{cfg.bestiario=(cfg.bestiario||[]).filter(y=>y.id!==b.dataset.bx);salvaCfg();pintaBest()})};
  $('#nAdd',m).onclick=()=>criaNpcs(lerForm());
  $('#nSalva',m).onclick=()=>{const d=lerForm();cfg.bestiario=(cfg.bestiario||[]).filter(y=>y.nome!==d.nome);cfg.bestiario.push({id:'b'+Date.now().toString(36),...d});salvaCfg();pintaBest();toast(d.nome+' salvo no bestiário')};
  pintaBest();
}
/* ---------- etapa 4: login salvo no aparelho e "essas fichas são suas?" ---------- */
const PERFIL_KEY='konfusao.perfil';
(function restauraPerfil(){try{if(!cfg.perfil){const p=JSON.parse(localStorage.getItem(PERFIL_KEY)||'null');if(p&&p.id){cfg.perfil=p;salvaCfg()}}}catch(e){}})();
function gravaPerfil(p){try{if(p)localStorage.setItem(PERFIL_KEY,JSON.stringify(p));else localStorage.removeItem(PERFIL_KEY)}catch(e){}}
function mudouPerfil(){const e=$('#arQuem');if(e)e.textContent=EU()?.apelido||'Entrar'}
function login(depois){
  const eu=EU()||{};
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">${eu.apelido?'SEU LOGIN':'ENTRAR'}</h2><p style="color:var(--mut)">${NUVEM.modo==='artefato'?'Você já entrou com a sua conta do Claude. Escolha só como quer aparecer.':'Apelido e um PIN de 4 números. O PIN prova que o ninja é seu quando a mesa estiver online. O login fica salvo neste aparelho: você não precisa entrar de novo.'}</p>
  <div class="campos"><div class="campo"><label for="lgA">Apelido</label><input id="lgA" value="${esc(eu.apelido||'')}" maxlength="20"></div>${NUVEM.modo==='artefato'?'':`<div class="campo"><label for="lgP">PIN</label><input id="lgP" inputmode="numeric" maxlength="4" type="password" value=""></div>`}</div>
  <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="bt pri" data-ok>Entrar</button>${eu.apelido?'<button class="bt" id="lgMinhas">Minhas fichas</button><button class="bt" id="lgSai">Sair</button>':''}<button class="bt" data-fecha>${eu.apelido?'Fechar':'Agora não'}</button></div>`);
  const fecha=m.querySelector('[data-fecha]');if(fecha&&!eu.apelido)fecha.addEventListener('click',()=>{cfg.loginAdiado=1;salvaCfg()});
  $('[data-ok]',m).onclick=async()=>{const a=$('#lgA',m).value.trim();if(!a)return toast('Escolha um apelido');let id=eu.id;
    if(NUVEM.modo!=='artefato'){const p=$('#lgP',m).value;if(!/^\d{4}$/.test(p))return toast('O PIN tem 4 números');const h=await hash(a.toLowerCase()+':'+p);id='u'+h.slice(0,16)}
    cfg.perfil={id,apelido:a,online:NUVEM.modo==='artefato'};delete cfg.loginAdiado;salvaCfg();gravaPerfil(cfg.perfil);m.remove();mudouPerfil();toast('Bem-vindo, '+a);
    if(atual==='arena')rArena();if(atual==='fichas')rFichas();
    if(!ehMestre())setTimeout(()=>perguntaFichas(),250)};
  const mi=$('#lgMinhas',m);if(mi)mi.onclick=()=>{m.remove();perguntaFichas(true)};
  const s=$('#lgSai',m);if(s)s.onclick=()=>{delete cfg.perfil;cfg.loginAdiado=1;salvaCfg();gravaPerfil(null);m.remove();mudouPerfil();if(atual==='arena')rArena();if(atual==='fichas')rFichas()};
}
/* pergunta quais fichas são do player; só pergunta uma vez por ficha (a não ser que ele peça) */
function perguntaFichas(forcar){
  const eu=EU();if(!eu)return;if(ehMestre()&&!forcar)return;
  const visto=new Set(cfg.donoVisto||[]);
  const livres=fichas.filter(f=>!f.teste&&!f.dono&&(forcar||!visto.has(f.id)));
  const minhas=fichas.filter(f=>!f.teste&&f.dono===eu.id);
  if(!livres.length&&!forcar)return;
  if(!livres.length&&!minhas.length){toast('Nenhuma ficha sem dono por aqui.');return}
  const linha=(f,on)=>{const c=CLA(f.cla),cl=CLSF(f.cls);return `<label class="linha" style="display:flex;gap:10px;align-items:center;padding:6px 0;cursor:pointer"><input type="checkbox" data-fc="${esc(f.id)}"${on?' checked':''}><span><b>${esc(f.nome)}</b> <small style="color:var(--mut)">nv ${f.nivel} · ${esc(c?c.n:'?')} · ${esc(cl?cl.n:'?')}</small></span></label>`};
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">ESSAS FICHAS SÃO SUAS?</h2><p style="color:var(--mut)">${esc(eu.apelido)}, marque as fichas que são suas. Elas passam a entrar na arena já com você como dono, e ninguém mais consegue pegar o controle delas.</p>
  ${minhas.length?`<p style="margin:10px 0 2px"><b>Já são suas</b> <small style="color:var(--mut)">(desmarque para soltar)</small></p>${minhas.map(f=>linha(f,true)).join('')}`:''}
  ${livres.length?`<p style="margin:10px 0 2px"><b>Sem dono</b></p>${livres.map(f=>linha(f,false)).join('')}`:''}
  <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="bt pri" data-ok>Salvar</button><button class="bt" data-fecha>Nenhuma é minha</button></div>`);
  const marcaVisto=()=>{cfg.donoVisto=[...new Set([...(cfg.donoVisto||[]),...livres.map(f=>f.id)])];salvaCfg()};
  const fecha=m.querySelector('[data-fecha]');if(fecha)fecha.addEventListener('click',marcaVisto);
  $('[data-ok]',m).onclick=()=>{
    const ids=new Set($$('[data-fc]:checked',m).map(i=>i.dataset.fc));let n=0,arMexeu=false;
    for(const f of [...livres,...minhas]){
      if(ids.has(f.id)&&f.dono!==eu.id){f.dono=eu.id;f.donoNome=eu.apelido;f.em=Date.now();n++}
      else if(!ids.has(f.id)&&f.dono===eu.id){delete f.dono;delete f.donoNome;f.em=Date.now();n++}
      if(typeof AR!=='undefined'&&AR&&AR.comb)for(const c of AR.comb){if(c.fichaId===f.id&&c.lado==='a'&&!c.parceiro){const novo=ids.has(f.id)?eu.id:null;if((c.dono||null)!==novo&&(!c.dono||c.dono===eu.id)){c.dono=novo;arMexeu=true}}}
    }
    marcaVisto();if(n)salvar();if(arMexeu)salvaAR();
    m.remove();toast(n?`${n} ficha(s) atualizada(s)`:'Nada mudou');
    if(atual==='fichas')rFichas();if(atual==='arena')rArena()};
}
/* na primeira visita pede o login; depois que o login existe, só pergunta das fichas novas */
function iniciaLogin(){
  if(document.querySelector('.modal,[data-fecha]'))return;
  if(!EU()){if(!cfg.loginAdiado&&!ehMestre())login();return}
  if(!ehMestre())perguntaFichas();
}
async function hash(t){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h).toString(16).padStart(16,'0')}}
$('#arQuemBt').onclick=login;
let nuvemPronta=null;
function abreArena(){if(!nuvemPronta)nuvemPronta=NUVEM.init();rArena();nuvemPronta.then(()=>{if(atual==='arena')rArena();iniciaLogin()})}
setTimeout(()=>{try{iniciaLogin()}catch(e){}},3500);
{const b=$('#btMinhas');if(b)b.onclick=()=>{if(!EU())return login();perguntaFichas(true)}}

/* ---------- modo mestre nas configurações ---------- */
function rMestreCfg(){
  const B=$('#cfMestre');if(!B)return;
  const m=ehMestre(),t=chaveMestre();
  if(!m&&!t){B.innerHTML='';B.hidden=true;return}
  B.hidden=false;
  if(!m){
    B.innerHTML=`<h2>Mestre</h2><p>Este aparelho já passou pela porta do mestre.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="bt pri" id="cfEntraM">Entrar como mestre</button><button class="bt" id="cfEsqueceM">Esquecer este aparelho</button></div>`;
    $('#cfEntraM').onclick=async e=>{e.target.disabled=true;await entraMestre();rMestreCfg()};
    $('#cfEsqueceM').onclick=()=>esqueceMestre();
    return;
  }
  B.innerHTML=`<h2>Mestre</h2><p>Modo mestre ligado. Libera nível, patente, Rompimento, ryō, inventário, a redistribuição de pontos, o editar e o apagar ficha (que vai pra lixeira e dá pra restaurar), e deixa controlar todo mundo na arena.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">${window.__porta?'<button class="bt" id="cfSaiM">Sair do modo mestre</button>':''}${t?'<button class="bt" id="cfEsqueceM">Esquecer este aparelho</button>':''}</div><div id="cfLixo"></div><div id="cfDj"></div><div id="cfAparelhos"></div>`;
  const s=$('#cfSaiM');if(s)s.onclick=()=>{window.__porta=false;marcaMestre();toast('Modo mestre desligado');rMestreCfg()};
  const q=$('#cfEsqueceM');if(q)q.onclick=()=>esqueceMestre();
  listaLixeira();djCfg();listaAparelhos();
}

/* ---------- arena: o que cada classe mostra e pode fazer ---------- */
function estadoClasse(c){const t=[];
  if(c.impeto)t.push(`Ímpeto ${c.impeto}`);if(c.oculto)t.push('Oculto');if(c.postura)t.push(c.postura==='muralha'?'Muralha':'Contra-golpe');
  if(c.planos)t.push(`${c.planos} plano(s)`);if(c.modo)t.push(`Estágio ${c.modo.est} · ${c.modo.t}t`);
  const mk=Object.entries(c.marcas||{}).filter(([,v])=>v).map(([id,v])=>`${esc(MOTOR.achar(AR,id)?.nome||'?')} ${v}/3`);if(mk.length)t.push('Marcas: '+mk.join(', '));
  const ad=Object.keys(c.adapt||{}).map(id=>esc(MOTOR.achar(AR,id)?.nome||'?'));if(ad.length)t.push('Adaptado a '+ad.join(', '));
  if(c.buffs?.length)t.push(c.buffs.map(b=>(b.v>0?'+':'')+b.v+' plano').join(' '));if(c.quedas)t.push(`${c.quedas} queda(s)`);
  if(c.mestreDe)t.push(`${c.parceiro||'parceiro'} de ${esc(MOTOR.achar(AR,c.mestreDe)?.nome||'?')}`);
  return t.length?`<div class="lEst">${t.map(x=>`<span>${x}</span>`).join('')}</div>`:''}
function livres(c){if(!podeAgir(c)||c.caido)return '';const cl=c.st.cls,b=[];
  if(cl==='shi')b.push(`<select class="mini" data-po="${c.id}" aria-label="Postura"><option value=""${!c.postura?' selected':''}>Postura</option><option value="muralha"${c.postura==='muralha'?' selected':''}>Muralha</option><option value="contra"${c.postura==='contra'?' selected':''}>Contra-golpe</option></select>`);
  if(cl==='kag'&&!c.oculto&&MOTOR.turnoDe(AR,c))b.push(`<button class="bt mini" data-oc="${c.id}">Oculto</button>`);
  if(cl==='chi'&&c.planos)b.push(`<button class="bt mini" data-pl="${c.id}">Usar plano</button>`);
  if(cl==='ken')b.push(`<button class="bt mini" data-dsa="${c.id}">${MOTOR.temC(c,'Desarmado')?'Pegar arma':'Desarmado'}</button>`);
  return b.join('')}
function opcoesAcao(autor){if(!autor)return '';const A=arAcao,cl=autor.st.cls,o=[];
  if(['jutsu','genjutsu','tecnica'].includes(A.tipo))o.push(`<div class="campo"><label for="aMae">Maestria da técnica</label><select id="aMae">${Object.keys(MOTOR.MAESTRIA).map(m=>`<option${m===(A.maestria||'Intermediário')?' selected':''}>${m}</option>`).join('')}</select></div>`);
  if(A.tipo==='alem')o.push(`<div class="campo"><label for="aEst">Estágio</label><select id="aEst">${Object.keys(MOTOR.ESTAGIOS).map(e=>`<option${e===(A.est||'I')?' selected':''}>${e}</option>`).join('')}</select></div>`);
  if(cl==='ken'&&A.tipo==='arma')o.push(`<div class="campo"><label for="aEstilo">Estilo da Lâmina</label><select id="aEstilo"><option value="">Corte básico</option>${(autor.st.assin||0)>=1?Object.entries(MOTOR.ESTILO_KEN).map(([k,n])=>`<option value="${k}"${k===A.estilo?' selected':''}>${n}</option>`).join(''):''}</select></div>`);
  const chk=[];
  if(cl==='tai'&&['soco','tecnica'].includes(A.tipo)&&!autor.usos?.folha)chk.push(`<label class="aChk"><input type="checkbox" id="aFolha"${A.folha?' checked':''}> Folha Rodopiante (quebra a guarda)</label>`);
  if(cl==='iya'&&['soco','arma','tecnica'].includes(A.tipo)&&!autor.usos?.bisturi)chk.push(`<label class="aChk"><input type="checkbox" id="aBist"${A.bisturi?' checked':''}> Bisturi de Chakra (1x por luta)</label>`);
  if(cl==='iya'&&A.tipo==='cura'&&(autor.st.assin||0)>=1)chk.push(`<label class="aChk"><input type="checkbox" id="aLimpa"${A.limpa?' checked':''}> Tirar veneno e condições</label>`);
  const ocM=cl==='kag'&&A.alvos.length&&A.alvos.every(id=>(autor.marcas?.[id]||0)>=3);
  if(autor.oculto||ocM)chk.push(`<p class="aNota">🌑 ${autor.oculto?'Saindo do Oculto':'3 marcas: conta como Oculto'}: o alvo só defende com Kawarimi e o crítico vem no 18–20.</p>`);
  if(cl==='iya'&&['soco','arma','tecnica'].includes(A.tipo))chk.push('<p class="aNota">Golpes físicos do Iyashino ignoram a resistência.</p>');
  return (o.length?`<div class="campos">${o.join('')}</div>`:'')+(chk.length?`<div class="aChks">${chk.join('')}</div>`:'')}

/* ---------- parceiros: ficha própria e invocação na arena ---------- */
const PARC_T={invocacao:['Invocação','5 pontos por nível + 30, fórmulas normais'],companheiro:['Companheiro','5 pontos por nível + 30, fórmulas normais'],ninken:['Ninken','1 ponto por nível · vida 600 + 25 × nível'],marionete:['Marionete','vida 1.200 + 60 × Mente do dono · dano 15 × Mente do dono']};
function parcStats(f,p){
  const a=Object.fromEntries(ATR.map(x=>[x.k,+(p.at?.[x.k]||0)])),nv=+p.nv||1,dono=attrs(f);
  if(p.tipo==='marionete'){const m=dono.men;return {...a,genA:0,soco:15*m,arma:15*m,jut:0,gen:0,cura:0,res:Math.round(dono.con/2),acoes:1,cls:'kug',assin:0,passo:0,vidaMax:1200+60*m,ckMax:0}}
  if(p.tipo==='ninken')return {...a,genA:a.gen,soco:10*a.tai,arma:10*a.agi,jut:18*a.nin,gen:12*a.gen,cura:0,res:a.con,acoes:Math.min(4,1+Math.floor(a.agi/SEQ.agi)),cls:'tai',assin:0,passo:0,vidaMax:600+25*nv,ckMax:500+100*a.cha};
  return {...a,genA:a.gen,soco:10*a.tai,arma:10*a.agi,jut:18*a.nin,gen:12*a.gen,cura:15*a.nin,res:a.con,acoes:Math.min(4,1+Math.floor(a.agi/SEQ.agi)),cls:p.cls||'tai',assin:0,passo:0,vidaMax:2000+50*(nv+a.con),ckMax:500+100*a.cha};
}
const parcPts=p=>p.tipo==='marionete'?0:p.tipo==='ninken'?(+p.nv||1):5*(+p.nv||1)+30;
EXTRA_ABA.parc={html(f){
  const L=f.parceiros||[];
  return `<div class="bloco"><h2>Parceiros</h2><p class="trv">Invocações, companheiros, ninken e marionetes. Cada um tem ficha própria e pode ser chamado na arena pelo mestre.</p><button class="bt pri" id="pcNovo">+ Parceiro</button></div>
  <div class="pcGrade">${L.map(p=>{const s=parcStats(f,p),T=PARC_T[p.tipo]||PARC_T.companheiro;return `<article class="pcCarta"><header>${p.ret?`<img src="${esc(p.ret)}" alt="">`:`<i>${p.tipo==='marionete'?'傀':p.tipo==='ninken'?'犬':p.tipo==='invocacao'?'召':'友'}</i>`}<div><small>${T[0]}${p.tipo==='marionete'?'':' · nível '+(p.nv||1)}</small><b>${esc(p.nome)}</b></div></header>
    <div class="pcNum"><div><small>Vida</small><b>${fmt(s.vidaMax)}</b></div><div><small>Chakra</small><b>${fmt(s.ckMax)}</b></div><div><small>Golpe</small><b>${fmt(Math.max(s.soco,s.arma))}</b></div><div><small>Jutsu</small><b>${fmt(s.jut)}</b></div></div>
    ${p.notas?`<p>${esc(p.notas)}</p>`:''}<button class="bt mini" data-pce="${esc(p.id)}">Editar</button></article>`}).join('')||''}</div>
  ${f.parc?`<div class="bloco"><h2>Anotações antigas</h2><p style="white-space:pre-wrap">${esc(f.parc)}</p></div>`:''}`},
 bind(f,re){$('#pcNovo').onclick=()=>editaParc(f,null,re);$$('[data-pce]').forEach(b=>b.onclick=()=>editaParc(f,f.parceiros.find(p=>p.id===b.dataset.pce),re))}};
function editaParc(f,p,re){
  const n=p?JSON.parse(JSON.stringify(p)):{id:'pc'+Date.now().toString(36),nome:'',tipo:f.cls==='kug'?'marionete':'invocacao',nv:Math.max(1,Math.round(f.nivel/2)),at:{},ret:'',notas:'',cls:'tai'};let ret=n.ret;
  const m=modal(`<h2 style="font:400 26px var(--disp);margin:0 0 8px">${p?'EDITAR':'NOVO'} PARCEIRO</h2><div class="campos"><div class="campo"><label for="qN">Nome</label><input id="qN" value="${esc(n.nome)}"></div><div class="campo"><label for="qT">Tipo</label><select id="qT">${Object.entries(PARC_T).map(([k,v])=>`<option value="${k}"${k===n.tipo?' selected':''}>${v[0]}</option>`).join('')}</select></div><div class="campo"><label for="qV">Nível</label><input id="qV" type="number" min="1" max="100" value="${n.nv}"></div><div class="campo"><label for="qC">Luta como</label><select id="qC">${CLS.map(c=>`<option value="${c.id}"${c.id===n.cls?' selected':''}>${c.n}</option>`).join('')}</select></div></div>
  <p class="trv" id="qRegra"></p><div class="pcAt">${ATR.map(x=>`<label><span>${x.n}</span><input type="number" min="0" data-qa="${x.k}" value="${n.at[x.k]||0}"></label>`).join('')}</div><p class="trv" id="qSoma"></p>
  ${campoImg2('qI',ret)}<div class="campo"><label for="qX">Notas (técnicas, contrato, personalidade)</label><textarea id="qX">${esc(n.notas)}</textarea></div>
  <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="bt pri" data-ok>Salvar</button>${p?'<button class="bt red" id="qDel">Apagar</button>':''}<button class="bt" data-fecha>Cancelar</button></div>`);
  const conta=()=>{const t=$('#qT',m).value,nv=+$('#qV',m).value||1,tot=parcPts({tipo:t,nv}),u=$$('[data-qa]',m).reduce((s,i)=>s+(+i.value||0),0);$('#qRegra',m).textContent=PARC_T[t][1];$('#qSoma',m).textContent=t==='marionete'?'A marionete usa a Mente do dono, sem pontos próprios.':`${u} de ${tot} pontos usados${u>tot?' (passou do limite)':''}.`;$$('[data-qa]',m).forEach(i=>i.disabled=t==='marionete')};
  conta();m.addEventListener('input',conta);$('#qT',m).onchange=conta;
  $('#qI',m).onchange=e=>{const fl=e.target.files[0];if(!fl)return;miniImg(fl,400,u=>{ret=u;$('#qIP',m).style.backgroundImage=`url('${u}')`})};
  $('[data-ok]',m).onclick=()=>{n.nome=$('#qN',m).value.trim()||'Parceiro';n.tipo=$('#qT',m).value;n.nv=Math.max(1,+$('#qV',m).value||1);n.cls=$('#qC',m).value;n.notas=$('#qX',m).value;n.ret=ret;n.at={};$$('[data-qa]',m).forEach(i=>{const v=Math.max(0,+i.value||0);if(v)n.at[i.dataset.qa]=v});
    f.parceiros=f.parceiros||[];const i=f.parceiros.findIndex(x=>x.id===n.id);if(i>=0)f.parceiros[i]=n;else f.parceiros.push(n);salvar();m.remove();re()};
  const d=$('#qDel',m);if(d)d.onclick=()=>{f.parceiros=f.parceiros.filter(x=>x.id!==n.id);salvar();m.remove();re()};
}
function campoImg2(id,atual){return `<div class="campo"><label>Imagem</label><div class="crImg"><span class="crPrev" id="${id}P" ${atual?`style="background-image:url('${esc(atual)}')"`:''}></span><label class="bt">Escolher<input type="file" accept="image/*" id="${id}" hidden></label></div></div>`}
function lutadorDeParceiro(f,p,dono){return MOTOR.lutador({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),nome:p.nome,lado:dono.lado,fichaId:null,nv:p.nv||1,st:parcStats(f,p),kanji:p.tipo==='marionete'?'傀':p.tipo==='ninken'?'犬':'召',cor:dono.cor,dono:dono.dono,mestreDe:dono.id,parceiro:p.tipo})}
