/* API//CULTURA no Netlify: faz o papel do banco do Claude usando as funções do site.
   Mesma interface que o site já usa (claude.use("db"|"user"|"assets")), então o resto do código não muda. */
(function(){
  if(window.claude&&typeof window.claude.use==="function")return;
  const API="/api/nv", REVS={}, CB={}, CACHE={};
  let timer=null, rodando=false;
  const uid=(()=>{try{let u=localStorage.getItem("api:nf:uid");if(!u){u="u"+Math.random().toString(36).slice(2,12);localStorage.setItem("api:nf:uid",u)}return u}catch(e){return "anon"}})();
  const erro=(code,message)=>Object.assign(new Error(message||code),{code});
  async function req(m,url,corpo){
    const r=await fetch(url,{method:m,headers:corpo!==undefined?{"content-type":"application/json"}:{},body:corpo!==undefined?JSON.stringify(corpo):undefined,cache:"no-store"});
    let j=null;try{j=await r.json()}catch(e){}
    if(!r.ok){const t=(j&&j.erro)||("erro "+r.status);throw erro(r.status===413?"invalid_argument":r.status===429?"quota_exceeded":"rede",r.status===413?"too large":t)}
    return j;
  }
  const enc=c=>encodeURIComponent(c);
  function snap(c){
    const docs=CACHE[c]||{}, q=CB[c]?CB[c].q:{};
    let L=Object.entries(docs).map(([id,d])=>({id,exists:true,data:()=>d}));
    if(q.ord){const k=q.ord;L.sort((a,b)=>((b.data()[k]||0)-(a.data()[k]||0))*(q.dir==="asc"?-1:1))}
    if(q.lim)L=L.slice(0,q.lim);
    return {docs:L,size:L.length,empty:!L.length};
  }
  function avisa(c){(CB[c]?CB[c].fs:[]).forEach(f=>{try{f(snap(c))}catch(e){console.error(e)}})}
  /* com "desde", o servidor manda só o que mudou (e o que foi apagado) */
  async function puxa(c){
    const tem=CACHE[c]&&REVS[c]!==undefined;
    const j=await req("GET",API+"/c/"+enc(c)+(tem?"?desde="+REVS[c]:""));
    if(!j)return;
    if(j.full||!tem)CACHE[c]=j.docs||{};
    else{const o=CACHE[c];for(const k in (j.docs||{}))o[k]=j.docs[k];(j.gone||[]).forEach(k=>delete o[k])}
    REVS[c]=j.rev||0; avisa(c);
  }
  /* um pedido só pergunta o que mudou em tudo; só baixa a coleção que mudou */
  async function ronda(){
    if(rodando)return; rodando=true;
    try{
      const cs=Object.keys(CB); if(!cs.length)return;
      const j=await req("GET",API+"/revs");
      const rv=(j&&j.revs)||{};
      for(const c of cs){if((rv[c]||0)!==(REVS[c]===undefined?-1:REVS[c]))await puxa(c).catch(()=>{})}
    }catch(e){}finally{rodando=false;agenda()}
  }
  /* aba escondida: pergunta devagar e, depois de 5 min, para; ao voltar, atualiza na hora */
  let escondeuEm=document.hidden?Date.now():0;
  function agenda(){
    clearTimeout(timer);
    if(document.hidden){
      if(!escondeuEm)escondeuEm=Date.now();
      if(Date.now()-escondeuEm>5*60*1000)return;
      timer=setTimeout(ronda,30000);
    }else timer=setTimeout(ronda,Date.now()-mexeuEm>2*60*1000?12000:4000);
  }
  /* parado há 2 min: pergunta a cada 12 s; mexeu de novo, atualiza na hora e volta pros 4 s */
  let mexeuEm=Date.now();
  const mexeu=()=>{const parado=Date.now()-mexeuEm>2*60*1000;mexeuEm=Date.now();
    if(parado&&!document.hidden&&!rodando){clearTimeout(timer);ronda()}};
  ["pointerdown","keydown","wheel","touchstart"].forEach(ev=>addEventListener(ev,mexeu,{passive:true,capture:true}));
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){escondeuEm=Date.now();agenda()}
    else{escondeuEm=0;clearTimeout(timer);ronda()}
  });
  addEventListener("focus",()=>{if(!document.hidden&&!rodando){clearTimeout(timer);ronda()}});
  function colecao(c){
    const q={};
    const api={
      orderBy(k,dir){q.ord=k;q.dir=dir||"asc";return api},
      limit(n){q.lim=n;return api},
      onSnapshot(f,ferr){
        const s=CB[c]=CB[c]||{fs:[],q:{}}; s.q=Object.assign(s.q,q); s.fs.push(f);
        if(CACHE[c])setTimeout(()=>f(snap(c)),0);
        puxa(c).catch(e=>{ferr&&ferr(e)}).finally(agenda);
        return ()=>{s.fs=s.fs.filter(x=>x!==f)};
      },
      async get(){await puxa(c).catch(()=>{});return snap(c)},
      doc(id){return {
        async get(){const j=await req("GET",API+"/d/"+enc(c)+"/"+enc(id));return {id,exists:!!j.doc,data:()=>j.doc}},
        async set(corpo){await req("PUT",API+"/d/"+enc(c)+"/"+enc(id),corpo);
          if(CACHE[c])CACHE[c][id]=corpo},
        async delete(){await req("DELETE",API+"/d/"+enc(c)+"/"+enc(id));
          if(CACHE[c])delete CACHE[c][id]}
      }}
    };
    return api;
  }
  const db={collection:colecao};
  const user={id:async()=>uid};
  const assets={async upload(arq){
    if(arq.size>5.8*1024*1024)throw erro("invalid_argument","too large");
    const r=await fetch(API+"/up",{method:"POST",headers:{"content-type":arq.type||"application/octet-stream"},body:arq});
    const j=await r.json().catch(()=>null);
    if(!r.ok||!j||!j.id)throw erro("invalid_argument",(j&&j.erro)||"upload");
    return {id:j.id};
  }};
  window.claude={use:async n=>n==="db"?db:n==="user"?user:n==="assets"?assets:null};
})();
