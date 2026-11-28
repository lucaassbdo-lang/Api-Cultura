
/* ===== Calculadora (trazida do API//CULTURA): escreve a conta do jeito que se fala e puxa os números da ficha ou do lutador ===== */
let kcExp='',kcOrig='';
const kcHist=()=>cfg.contas||(cfg.contas=[]);
const kcFmt=v=>v==null?'':Math.abs(v)>=1e15?v.toExponential(4):v.toLocaleString('pt-BR',{maximumFractionDigits:4});
/* origem: 'f:<idFicha>' ou 'l:<idLutador>' */
function kcVars(orig){
  const [t,id]=String(orig||'').split(':'),H=kcHist()[0];let b=null;
  if(t==='l'&&typeof AR!=='undefined'&&AR){const c=AR.comb.find(x=>x.id===id);if(c){const s=c.st||{};
    b=[['vida','Vida agora',c.vida],['vidamax','Vida máxima',s.vidaMax],['ck','Chakra agora',c.ck],['ckmax','Chakra máximo',s.ckMax],['soco','Soco',s.soco],['arma','Arma',s.arma],['jut','Jutsu (rank C)',s.jut],['gen','Genjutsu (C)',s.gen],['cura','Cura (C)',s.cura],['res','Resistência',s.res],['acoes','Ações',s.acoes],['nivel','Nível',c.nv],
       ['tai','Taijutsu',s.tai],['agi','Agilidade',s.agi],['con','Constituição',s.con],['cha','Chakra (atributo)',s.cha],['nin','Ninjutsu',s.nin],['agen','Genjutsu (atributo)',s.genA],['men','Mente',s.men]]}}
  if(!b){const f=fichas.find(x=>x.id===id)||fichas.find(x=>x.id===fAtual);
    if(f){const k=calc(f),a=attrs(f);
      b=[['vida','Vida',k.vida],['ck','Chakra',k.ck],['soco','Soco',k.soco],['arma','Arma',k.arma],['jut','Jutsu (rank C)',k.jut],['gen','Genjutsu (C)',k.gen],['cura','Cura (C)',k.cura],['res','Resistência',k.res],['acoes','Ações',k.acoes],['nivel','Nível',f.nivel],
         ['tai','Taijutsu',a.tai],['agi','Agilidade',a.agi],['con','Constituição',a.con],['cha','Chakra (atributo)',a.cha],['nin','Ninjutsu',a.nin],['agen','Genjutsu (atributo)',a.gen],['men','Mente',a.men]]}}
  b=(b||[]).map(([k,l,v])=>[k,l,Math.round((+v||0)*100)/100]);
  /* multiplicadores de rank dos jutsus: jut × rb */
  const R=MOTOR.RKM;['D','C','B','A','S'].forEach(r=>b.push(['r'+r.toLowerCase(),'Rank '+r+' (×'+R[r][0]+')',R[r][0]]));
  b.push(['ans','Último resultado',H?H.v:0]);return b;
}
/* lê conta do jeito brasileiro: 1.000,5 · 45k · 2kk · 10% · x e ÷ */
function kcConta(src,vars){
  let t=String(src).toLowerCase().replace(/×|x(?![a-z])/g,'*').replace(/÷/g,'/').replace(/−|–/g,'-').replace(/\s+/g,' ');
  t=t.replace(/(\d)\.(?=\d{3}(?!\d))/g,'$1').replace(/(\d),(\d)/g,'$1.$2');
  const tk=[];let i=0;
  while(i<t.length){const c=t[i];
    if(c===' '){i++;continue}
    if(/[\d.]/.test(c)){let j=i;while(j<t.length&&/[\d.]/.test(t[j]))j++;
      let n=parseFloat(t.slice(i,j));if(isNaN(n))throw 'número estranho';
      while(t[j]==='k'){n*=1000;j++}
      if(t[j]==='m'&&!/[a-z]/.test(t[j+1]||'')){n*=1e6;j++}
      tk.push({n});i=j;continue}
    if(/[a-zà-ú_]/.test(c)){let j=i;while(j<t.length&&/[a-zà-ú_0-9]/.test(t[j]))j++;
      const w=t.slice(i,j),v=vars.find(x=>x[0]===w);
      if(!v)throw `não conheço "${w}"`;
      tk.push({n:+v[2]||0});i=j;continue}
    if('+-*/^()%'.includes(c)){tk.push({o:c});i++;continue}
    throw `"${c}" não é conta`}
  let p=0;const pk=()=>tk[p],nx=()=>tk[p++];
  function prim(){const x=nx();if(!x)throw 'conta incompleta';
    if(x.o==='-')return {v:-prim().v};
    if(x.o==='+')return prim();
    if(x.o==='('){const v=add().v;if(!pk()||pk().o!==')')throw 'falta fechar parêntese';nx();return post({v})}
    if(x.n!==undefined)return post({v:x.n});
    throw 'conta incompleta'}
  function post(r){while(pk()&&pk().o==='%'){nx();r={v:r.v/100,pct:true}}return r}
  function pow(){let a=prim();if(pk()&&pk().o==='^'){nx();const b=pow();a={v:Math.pow(a.v,b.v)}}return a}
  function mul(){let a=pow();
    while(pk()&&(pk().o==='*'||pk().o==='/'||pk().n!==undefined||pk().o==='(')){
      const o=(pk().o==='*'||pk().o==='/')?nx().o:'*',b=pow();
      if(o==='/'&&b.v===0)throw 'divisão por zero';
      a={v:o==='*'?a.v*b.v:a.v/b.v}}
    return a}
  function add(){let a=mul();
    while(pk()&&(pk().o==='+'||pk().o==='-')){
      const o=nx().o,b=mul(),dd=b.pct?a.v*b.v:b.v;
      a={v:o==='+'?a.v+dd:a.v-dd}}
    return a}
  if(!tk.length)return null;
  const r=add();
  if(p<tk.length)throw 'sobrou coisa na conta';
  if(!isFinite(r.v))throw 'deu infinito';
  return Math.round(r.v*1e6)/1e6;
}
const KC_TECLAS=[['C','limpar'],['(',''],[')',''],['⌫','apagar'],['7'],['8'],['9'],['÷'],['4'],['5'],['6'],['×'],['1'],['2'],['3'],['−'],['0'],[','],['%'],['+'],['k','mil'],['^','potência'],['ans','último'],['=','guardar']];
function kcOrigens(){
  const o=fichas.filter(f=>!f.morto).map(f=>['f:'+f.id,'Ficha · '+f.nome]);
  if(typeof AR!=='undefined'&&AR)for(const c of AR.comb)o.push(['l:'+c.id,'Luta · '+c.nome]);
  return o;
}
function kcProntas(orig){
  const v=Object.fromEntries(kcVars(orig).map(x=>[x[0],x[2]])),R=MOTOR.RKM,L=[];
  if(v.soco!=null){L.push(['soco',v.soco],['arma',v.arma]);
    ['D','C','B','A','S'].forEach(r=>L.push(['jutsu '+r+' · '+R[r][1]+' chakra',Math.round(v.jut*R[r][0])]));
    L.push(['cura C',v.cura],['cura B',Math.round(v.cura*R.B[0])],['resistência (defendendo ×2)',v.res*2])}
  return L;
}
function abreCalc(orig){
  kcOrig=orig||kcOrig;const ors=kcOrigens();if(!ors.some(o=>o[0]===kcOrig))kcOrig=ors[0]?ors[0][0]:'';
  const m=modal('<div id="kcRaiz"></div>');m.classList.add('kcModal');
  const pinta=()=>{
    const vars=kcVars(kcOrig),H=kcHist(),pr=kcProntas(kcOrig);
    $('#kcRaiz',m).innerHTML=`<h2 style="font:400 26px var(--disp);margin:0 0 8px">CALCULADORA</h2>
    <p class="kcLead">Escreva do jeito que fala: <b>45k − 12.500</b>, <b>jut × rb</b>, <b>soco + 10%</b>.</p>
    <label class="kcOrig"><span>Números de</span><select id="kcOrig">${ors.length?ors.map(([k,n])=>`<option value="${esc(k)}" ${k===kcOrig?'selected':''}>${esc(n)}</option>`).join(''):'<option value="">sem fichas</option>'}</select></label>
    <div class="kcVisor"><input id="kcIn" class="kcExp" value="${esc(kcExp)}" placeholder="0" autocomplete="off" spellcheck="false" inputmode="decimal" aria-label="Conta"><div class="kcRes" id="kcRes" aria-live="polite"></div></div>
    <div class="kcTeclas">${KC_TECLAS.map(([k,ti])=>`<button type="button" class="kcK ${k==='='?'eq':/^[÷×−+^%]$/.test(k)?'op':/^(C|⌫)$/.test(k)?'fn':''}" data-ck="${esc(k)}"${ti?` title="${esc(ti)}"`:''}>${esc(k)}</button>`).join('')}</div>
    <div class="kcLab">números · toque pra usar</div><div class="kcChips">${vars.map(([k,l,v])=>`<button type="button" class="kcV" data-cv="${k}" title="${esc(l)}"><b>${k}</b><span>${kcFmt(v)}</span></button>`).join('')}</div>
    ${pr.length?`<div class="kcLab">contas prontas</div><div class="kcProntas">${pr.map(([n,v])=>`<div><span>${esc(n)}</span><b>${kcFmt(v)}</b></div>`).join('')}</div>`:''}
    <div class="kcLab">guardadas · ${H.length}${H.length?' <button type="button" class="kcLimpa" id="kcLimpa">limpar</button>':''}</div>
    ${H.length?`<ol class="kcHist">${H.map((c,i)=>`<li><button type="button" class="kcUsa" data-cu="${i}"><span>${esc(c.e)}</span><b>= ${kcFmt(c.v)}</b></button><button type="button" class="kcDel" data-cd="${i}" aria-label="Apagar">✕</button></li>`).join('')}</ol>`:'<p class="kcVazio">Aperte <b>=</b> ou Enter pra guardar a conta.</p>'}
    <div style="margin-top:12px"><button class="bt" data-fecha>Fechar</button></div>`;
    liga();previa()};
  const previa=()=>{const el=$('#kcRes',m);if(!el)return;if(!kcExp.trim()){el.className='kcRes';el.textContent='';return}
    try{const v=kcConta(kcExp,kcVars(kcOrig));el.className='kcRes ok';el.textContent=v==null?'':'= '+kcFmt(v)}catch(e){el.className='kcRes err';el.textContent=String(e)}};
  const poe=txt=>{const i=$('#kcIn',m);if(!i)return;const a=i.selectionStart??i.value.length,b=i.selectionEnd??a;kcExp=i.value.slice(0,a)+txt+i.value.slice(b);i.value=kcExp;const p=a+txt.length;try{i.focus();i.setSelectionRange(p,p)}catch(e){}previa()};
  const guarda=()=>{if(!kcExp.trim())return;let v;try{v=kcConta(kcExp,kcVars(kcOrig))}catch(e){previa();return}
    if(v==null)return;const H=kcHist();H.unshift({e:kcExp.trim(),v});if(H.length>40)H.length=40;salvaCfg();kcExp='';pinta();const i=$('#kcIn',m);if(i)i.focus()};
  const tecla=k=>{const i=$('#kcIn',m);
    if(k==='C'){kcExp='';if(i){i.value='';i.focus()}previa();return}
    if(k==='⌫'){if(!i)return;const a=i.selectionStart??i.value.length,b=i.selectionEnd??a;
      if(a===b&&a>0){kcExp=i.value.slice(0,a-1)+i.value.slice(a);i.value=kcExp;try{i.focus();i.setSelectionRange(a-1,a-1)}catch(e){}}
      else{kcExp=i.value.slice(0,a)+i.value.slice(b);i.value=kcExp;try{i.focus();i.setSelectionRange(a,a)}catch(e){}}
      previa();return}
    if(k==='=')return guarda();poe(k)};
  const liga=()=>{
    $('#kcOrig',m).onchange=e=>{kcOrig=e.target.value;pinta()};
    $('#kcIn',m).oninput=e=>{kcExp=e.target.value;previa()};
    $('#kcIn',m).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();guarda()}};
    $$('[data-ck]',m).forEach(b=>b.onclick=()=>tecla(b.dataset.ck));
    $$('[data-cv]',m).forEach(b=>b.onclick=()=>poe(b.dataset.cv));
    $$('[data-cu]',m).forEach(b=>b.onclick=()=>{const c=kcHist()[+b.dataset.cu];if(c)poe(String(c.v).replace('.',','))});
    $$('[data-cd]',m).forEach(b=>b.onclick=()=>{kcHist().splice(+b.dataset.cd,1);salvaCfg();pinta()});
    const l=$('#kcLimpa',m);if(l)l.onclick=()=>{cfg.contas=[];salvaCfg();pinta()}};
  pinta();const i=$('#kcIn',m);if(i)i.focus();
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#fCalc,#arCalc');if(!b)return;
  if(b.id==='fCalc')return abreCalc(fAtual?'f:'+fAtual:'');
  const v=typeof AR!=='undefined'&&AR?MOTOR.daVez(AR):null;abreCalc(v?'l:'+v.id:'');
});
