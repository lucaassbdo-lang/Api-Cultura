/* ===== Doujutsus: montador do mestre, aba da ficha e casas (ramos) do clã ===== */
const djItens=()=>(DJS&&Array.isArray(DJS.itens)&&DJS.itens.length?DJS.itens:DJ_BASE);
const djPorId=id=>djItens().find(d=>d.id===id);
const djDe=f=>(f.dj&&djPorId(f.dj))||djItens().find(d=>d.cla===f.cla)||null;
const ramoDe=f=>CLA(f.cla)?.ramos?.find(r=>r.id===f.ramo)||null;
const djTem=f=>!!djDe(f)||!!CLA(f.cla)?.ramos;
const djEstDe=f=>{const d=djDe(f);return d?Math.max(0,Math.min(d.est.length,Math.floor(+f.djEst||0))):0};
function alemLinhas(){
  const nomeCla=id=>{const c=CLA(id);return c?c.n+(id==='namikaze'?' (oculto)':''):'Livre'};
  return [...djItens().map(d=>[d.n,nomeCla(d.cla),d.est.map(e=>e.n+(e.ef?': '+e.ef:'')).join(' · ')+(d.obs?' '+d.obs:'')]),...ALEM.slice(4)];
}
function ramoPick(f){
  const c=CLA(f.cla);if(!c||!c.ramos)return '';
  return `<div class="bloco" style="margin-top:14px"><h2>Escolha a casa do ${c.n}</h2><p>Vale pra vida toda. Só o mestre muda depois.</p><div class="grade">${c.ramos.map(r=>`<div class="carta escolha${f.ramo===r.id?' on':''}" data-ramo="${r.id}" tabindex="0" role="button" aria-pressed="${f.ramo===r.id}"><h3>${esc(r.n)}</h3><p class="frase">${esc(r.t)}</p>${r.p.map(p=>`<p><b>${esc(p[0])}</b>: ${esc(p[1])}</p>`).join('')}</div>`).join('')}</div></div>`;
}
function djSalva(itens){
  DJS={itens};try{localStorage.setItem(DJ_KEY,JSON.stringify(DJS))}catch(e){}
  nuvemSobe(DJ_KEY,DJS);
}
EXTRA_ABA.dj={html(f){
  const mestre=ehMestre(),d=djDe(f),c=CLA(f.cla),r=ramoDe(f),n=djEstDe(f);
  let h='';
  if(c&&c.ramos){
    h+=`<div class="bloco"><h2>Casa do clã</h2>`;
    if(r){h+=`<p><span class="tag r">${esc(r.n)}</span> ${esc(r.t)}</p><div class="lista">${r.p.map(p=>`<div class="linha"><b>${esc(p[0])}</b><span>${esc(p[1])}</span></div>`).join('')}</div>`;
      if(r.selo)h+=`<p class="trv">${f.seloOff?'O selo foi removido. A história mudou.':'O selo está ativo. O mestre pode acioná-lo 1x por sessão.'}</p>`}
    else h+=`<p>Esse personagem ainda não tem casa. Escolha uma (não dá pra trocar depois):</p><div class="grade">${c.ramos.map(q=>`<div class="carta escolha" data-djramo="${q.id}" tabindex="0" role="button"><h3>${esc(q.n)}</h3><p class="frase">${esc(q.t)}</p></div>`).join('')}</div>`;
    h+=`</div>`;
  }
  if(d){
    const atual=n?d.est[n-1]:null;
    h+=`<div class="bloco djCab" style="--dj:${esc(d.cor||'#d33')}"><h2>${esc(d.n)}</h2><p>${n?`Estágio atual: <b>${esc(atual.n)}</b>${atual.c?` · custo: <b>${esc(atual.c)}</b>`:''}`:'Adormecido. O mestre libera quando o olho despertar.'}</p>${d.obs&&n?`<p class="trv">${esc(d.obs)}</p>`:''}
    <div class="lista">${d.est.map((e,i)=>{const lib=i<n;return `<div class="linha djEst${lib?' lib':' trav'}"><b>${lib?'':'🔒 '}${esc(mestre||lib?e.n:'Estágio '+(i+1))}${i===n-1?' <span class="tag r">atual</span>':''}</b><span>${mestre||lib?esc(e.ef||'')+(e.c?` <i>· ${esc(e.c)}</i>`:'')+(e.f?` <i class="djPreco">· preço: ${esc(e.f)}</i>`:''):'Ainda não despertou.'}</span></div>`}).join('')}</div></div>`;
  }
  if(mestre){
    const op=(v,t,s)=>`<option value="${esc(v)}"${String(v)===String(s)?' selected':''}>${esc(t)}</option>`;
    h+=`<div class="bloco"><h2>Mestre</h2><div class="campos">
      ${d?`<div class="campo"><label for="djEst">Estágio</label><select id="djEst">${op(0,'0 — Adormecido',n)}${d.est.map((e,i)=>op(i+1,e.n,n)).join('')}</select></div>`:''}
      <div class="campo"><label for="djQual">Doujutsu</label><select id="djQual">${op('','Do clã'+(djItens().find(x=>x.cla===f.cla)?' ('+djItens().find(x=>x.cla===f.cla).n+')':' (nenhum)'),f.dj||'')}${djItens().map(x=>op(x.id,x.n,f.dj||'')).join('')}</select></div>
      ${c&&c.ramos?`<div class="campo"><label for="djRamo">Casa</label><select id="djRamo">${op('','Sem casa',f.ramo||'')}${c.ramos.map(q=>op(q.id,q.n,f.ramo||'')).join('')}</select></div>`:''}
      ${r&&r.selo?`<div class="campo"><label for="djSelo">Selo do Pássaro Engaiolado</label><select id="djSelo">${op('0','Ativo',f.seloOff?1:0)}${op('1','Removido',f.seloOff?1:0)}</select></div>`:''}
    </div></div>`;
  }
  return h||'<div class="bloco"><p>Sem doujutsu.</p></div>';
 },
 bind(f,re){
  $$('[data-djramo]').forEach(el=>{const go=()=>{if(f.ramo)return;f.ramo=el.dataset.djramo;salvar();sfx('ok');rFicha()};el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
  const liga=(id,fn)=>{const el=$('#'+id);if(el)el.onchange=()=>{fn(el.value);salvar();sfx('ok');rFicha()}};
  liga('djEst',v=>{f.djEst=+v||0});
  liga('djQual',v=>{if(v)f.dj=v;else delete f.dj;f.djEst=0});
  liga('djRamo',v=>{f.ramo=v;if(!v||!(ramoDe(f)||{}).selo)delete f.seloOff});
  liga('djSelo',v=>{if(+v)f.seloOff=true;else delete f.seloOff});
 }};

/* ---- montador (só mestre) ---- */
function djCfg(){
  const B=$('#cfDj');if(!B||!ehMestre())return;
  B.innerHTML=`<h2 style="margin-top:18px">Doujutsus</h2><p>Monte o Sharingan, o Byakugan e os seus: estágios, efeito, custo e preço. Vale pra todos os players.</p><button class="bt pri" id="djAbre">Montar doujutsus</button>`;
  $('#djAbre').onclick=djEditor;
}
function djEditor(){
  if(!ehMestre())return toast('Só o mestre monta doujutsu.');
  let L=JSON.parse(JSON.stringify(djItens())),sel=0;
  const m=modal('<div id="djEd"></div>');m.classList.add('meModal');
  const T=m.querySelector('#djEd');
  const le=()=>{const d=L[sel];if(!d)return;
    d.n=$('#dN',T).value.trim()||'Sem nome';d.cla=$('#dCla',T).value;d.cor=$('#dCor',T).value;d.obs=$('#dObs',T).value.trim();
    d.est=$$('.djE',T).map(r=>({n:$('[data-k=n]',r).value.trim()||'Estágio',ef:$('[data-k=ef]',r).value.trim(),c:$('[data-k=c]',r).value.trim(),f:$('[data-k=f]',r).value.trim()}))};
  const desenha=()=>{
    const d=L[sel];
    T.innerHTML=`<h2 style="font:400 26px var(--disp);margin:0 0 4px">MONTAR DOUJUTSUS</h2><p class="trv" style="margin:0 0 12px">Mexer aqui muda pra todo mundo. O estágio de cada ninja continua o que você deu na ficha dele.</p>
    <div class="elChips">${L.map((x,i)=>`<button type="button" class="elChip${i===sel?' on':''}" data-dsel="${i}">${esc(x.n)}</button>`).join('')}<button type="button" class="elChip" id="dNovo">+ Novo</button></div>
    ${d?`<div class="campos" style="margin-top:12px"><div class="campo"><label for="dN">Nome</label><input id="dN" value="${esc(d.n)}"></div>
    <div class="campo"><label for="dCla">Clã dono</label><select id="dCla"><option value="">Livre (só por ficha)</option>${CLAS.map(c=>`<option value="${c.id}"${d.cla===c.id?' selected':''}>${esc(c.n)}</option>`).join('')}</select></div>
    <div class="campo"><label for="dCor">Cor</label><input id="dCor" type="color" value="${esc(d.cor||'#d63a3a')}"></div></div>
    <div class="campo"><label for="dObs">Observação</label><input id="dObs" value="${esc(d.obs||'')}"></div>
    <h3 style="margin:14px 0 6px">Estágios</h3>
    ${d.est.map((e,i)=>`<div class="djE bloco" style="padding:10px;margin-bottom:8px"><div class="campos"><div class="campo"><label>Nome</label><input data-k="n" value="${esc(e.n)}"></div><div class="campo"><label>Custo por turno/uso</label><input data-k="c" value="${esc(e.c||'')}"></div></div>
      <div class="campo"><label>Efeito</label><input data-k="ef" value="${esc(e.ef||'')}"></div><div class="campo"><label>Preço / fraqueza</label><input data-k="f" value="${esc(e.f||'')}"></div>
      <button type="button" class="bt" data-dtira="${i}">Tirar estágio</button></div>`).join('')}
    <button type="button" class="bt" id="dAddE">+ Estágio</button>`:'<p>Nenhum doujutsu.</p>'}
    <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><button class="bt pri" id="dSalva">Salvar</button>${d?'<button class="bt" id="dApaga">Apagar este</button>':''}<button class="bt" id="dPadrao">Voltar ao padrão</button><button class="bt" data-fecha>Cancelar</button></div>`;
    $$('[data-dsel]',T).forEach(b=>b.onclick=()=>{le();sel=+b.dataset.dsel;desenha()});
    $('#dNovo',T).onclick=()=>{le();L.push({id:'dj'+Date.now().toString(36),n:'Novo doujutsu',cla:'',cor:'#8aa0ff',obs:'',est:[{n:'I',ef:'',c:'',f:''}]});sel=L.length-1;desenha()};
    if(d){
      $('#dAddE',T).onclick=()=>{le();d.est.push({n:'Estágio '+(d.est.length+1),ef:'',c:'',f:''});desenha()};
      $$('[data-dtira]',T).forEach(b=>b.onclick=()=>{le();if(d.est.length<2)return toast('Precisa de pelo menos 1 estágio');d.est.splice(+b.dataset.dtira,1);desenha()});
      $('#dApaga',T).onclick=()=>{if(!confirm('Apagar '+d.n+'?'))return;L.splice(sel,1);sel=0;desenha()};
    }
    $('#dPadrao',T).onclick=()=>{if(!confirm('Voltar tudo ao padrão do site? Seus doujutsus novos somem.'))return;L=JSON.parse(JSON.stringify(DJ_BASE));sel=0;desenha()};
    $('#dSalva',T).onclick=()=>{le();if(!L.length)return toast('Deixe pelo menos um doujutsu.');djSalva(L);m.remove();sfx('ok');toast('Doujutsus salvos');if(atual==='ficha')rFicha()};
  };
  desenha();
}
