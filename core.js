/* ===== core.js: dados, utilitários e regras financeiras ===== */
'use strict';
const $=s=>document.querySelector(s);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dt=s=>new Date(s+'T12:00');
const hoje=()=>iso(new Date());
const addD=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const mAdd=(k,n)=>iso(new Date(+k.slice(0,4),+k.slice(5,7)-1+n,1,12)).slice(0,7);
const diaNoMes=(k,d)=>k+'-'+pad(Math.min(d,new Date(+k.slice(0,4),+k.slice(5,7),0).getDate()));
const dif=(a,b)=>Math.round((dt(a)-dt(b))/864e5);
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const mNome=s=>MESES[+s.slice(5,7)-1];
const dbr=s=>s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4);
const diaTxt=s=>{const n=dif(s,hoje());if(n===0)return'Hoje';if(n===-1)return'Ontem';if(n===1)return'Amanhã';return['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][dt(s).getDay()]+', '+dbr(s)};
const brl=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const cent=v=>Math.round(v*100)/100;
const CORES=['#38bdf8','#4ade80','#f472b6','#fb7185','#fbbf24','#a78bfa','#22d3ee','#818cf8'];
const corDe=s=>CORES[[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%CORES.length];
const P_={trendUp:'M3 17l6-6 4 4 8-8M15 7h6v6',trendDown:'M3 7l6 6 4-4 8 8M15 17h6v-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',chev:'M6 9l6 6 6-6',repeat:'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',bell:'M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',up:'M12 19V5M6 11l6-6 6 6',down:'M12 5v14M6 13l6 6 6-6',plus:'M12 5v14M5 12h14',swap:'M7 4L3 8l4 4M3 8h18M17 20l4-4-4-4M21 16H3',card:'M3 6h18v12H3zM3 10h18M7 15h4',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M21 21l-5-5',list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',dots:'M5 12h.01M12 12h.01M19 12h.01',target:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',wallet:'M3 7h16v12H3zM3 7l12-3v3M16 13h.01',cal:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',chart:'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',bot:'M5 8h14v11H5zM12 4v4M9 13h.01M15 13h.01',gear:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',home:'M4 11l8-7 8 7v9H4z'};
const IC=P_;
const ico=p=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>';

/* ---- armazenamento ---- */
const KEY='financas.v1';
const CD=['Alimentação','Moradia','Transporte','Saúde','Educação','Lazer','Compras','Assinaturas','Construção','Casamento','Outros'];
const CR=['Salário','Vendas','Freelance','Rendimentos','Outros'];
const novoD=()=>({contas:[{id:uid(),nome:'Conta principal',s0:0,cor:'#7c3aed'}],cards:[],tx:[],subs:[],metas:[],orc:{},cd:CD.slice(),cr:CR.slice(),cfg:{}});
const novoALL=()=>{const id=uid();return{user:null,cfg:{tema:'dark'},cur:id,sp:[{id:id,nome:'Pessoal',d:novoD()}]}};
let ALL,D,P={tipo:'mes',m:hoje().slice(0,7)},falhouSalvar=false;
try{ALL=JSON.parse(localStorage.getItem(KEY))}catch(e){ALL=null}
if(!ALL||!ALL.sp)ALL=novoALL();
const esp=()=>ALL.sp.find(s=>s.id===ALL.cur)||ALL.sp[0];
D=esp().d;
function save(){try{localStorage.setItem(KEY,JSON.stringify(ALL));falhouSalvar=false}catch(e){if(!falhouSalvar)toast('Não foi possível salvar neste navegador. Faça um backup.');falhouSalvar=true}}
function rng(){if(P.tipo==='livre')return[P.a,P.b];if(P.tipo==='ano')return[P.m.slice(0,4)+'-01-01',P.m.slice(0,4)+'-12-31'];if(P.tipo==='tudo')return['0000-01-01','9999-12-31'];return[P.m+'-01',P.m+'-31']}
const plabel=()=>P.tipo==='livre'?dbr(P.a).slice(0,5)+' a '+dbr(P.b).slice(0,5):P.tipo==='ano'?'Ano '+P.m.slice(0,4):P.tipo==='tudo'?'Tudo':mNome(P.m+'-01')+' '+P.m.slice(0,4);

/* ---- contas e cálculos ---- */
const nomeConta=id=>(D.contas.find(c=>c.id===id)||{nome:'—'}).nome;
const nomeCard=id=>(D.cards.find(c=>c.id===id)||{nome:'—'}).nome;
function saldo(c){return cent(D.tx.reduce((s,x)=>{if(x.t==='x'){if(x.conta===c.id)s-=x.v;if(x.dest===c.id)s+=x.v;return s}if(x.conta!==c.id)return s;if(x.t==='r'&&x.pg)return s+x.v;if((x.t==='d'&&x.pg)||x.t==='f'||x.t==='m')return s-x.v;return s},c.s0))}
const disp=()=>cent(D.contas.reduce((s,c)=>s+saldo(c),0));
const reserv=()=>cent(D.metas.reduce((s,m)=>s+m.atual,0));
function calc(a,b){const r={rec:0,recP:0,dsp:0,dspP:0,fixa:0,vari:0,cat:{},conta:{},card:{}},som=(o,k,v)=>o[k]=cent((o[k]||0)+v);
  D.tx.forEach(x=>{if(x.d<a||x.d>b)return;if(x.t==='r')x.pg?r.rec+=x.v:r.recP+=x.v;else if(x.t==='d'||x.t==='c'){x.pg?r.dsp+=x.v:r.dspP+=x.v;x.sub?r.fixa+=x.v:r.vari+=x.v;som(r.cat,x.cat,x.v);x.t==='c'?som(r.card,x.card,x.v):som(r.conta,x.conta,x.v)}});
  ['rec','recP','dsp','dspP','fixa','vari'].forEach(k=>r[k]=cent(r[k]));return r}
const mCalc=k=>calc(k+'-01',k+'-31');

/* ---- cartões ---- */
/* a fatura é identificada pelo mês em que fecha; compra no dia do fechamento vai para a próxima */
function fatKey(c,d){const k=d.slice(0,7);return d>=diaNoMes(k,c.fech)?mAdd(k,1):k}
const fatDatas=(c,k)=>({fech:diaNoMes(k,c.fech),venc:diaNoMes(c.venc>c.fech?k:mAdd(k,1),c.venc)});
function fatList(c){const g={},h=hoje();D.tx.forEach(x=>{if(x.t==='c'&&x.card===c.id)(g[x.fat]=g[x.fat]||[]).push(x)});
  return Object.keys(g).sort().map(k=>{const it=g[k],d=fatDatas(c,k),pago=it.every(x=>x.pg);return{k:k,it:it,dt:d,pago:pago,tot:cent(it.reduce((s,x)=>s+x.v,0)),st:pago?'Paga':h>d.venc?'Atrasada':h>=d.fech?'Fechada':'Aberta'}})}
const limUsado=c=>cent(D.tx.filter(x=>x.t==='c'&&x.card===c.id&&!x.pg).reduce((s,x)=>s+x.v,0));
function compra(c,desc,val,d,cat,n,obs){const tot=Math.round(val*100),base=Math.floor(tot/n),grp=uid(),k0=fatKey(c,d);
  for(let i=0;i<n;i++)D.tx.push({id:uid(),t:'c',card:c.id,grp:grp,desc:desc+(n>1?' ('+(i+1)+'/'+n+')':''),v:(base+(i<tot-base*n?1:0))/100,d:diaNoMes(mAdd(d.slice(0,7),i),+d.slice(8)),fat:mAdd(k0,i),cat:cat,obs:obs,pg:false})}

/* ---- recorrentes ---- */
function proxCobranca(s){const h=hoje();if(s.freq==='anual'){const f=y=>diaNoMes(y+'-'+pad(s.mes),s.dia),y=+h.slice(0,4);return f(y)>=h?f(y):f(y+1)}
  const k=h.slice(0,7),d=diaNoMes(k,s.dia);return d>=h?d:diaNoMes(mAdd(k,1),s.dia)}
function gerarRec(){const k=hoje().slice(0,7);let mudou=false;D.subs.forEach(s=>{
  if(s.ativa===false){s.ult=k;return}
  for(let m=s.ult?mAdd(s.ult,1):k;m<=k;m=mAdd(m,1)){
    if(s.freq==='anual'&&+m.slice(5)!==s.mes)continue;
    if(!D.tx.some(x=>x.sub===s.id&&x.d.slice(0,7)===m)){D.tx.push({id:uid(),t:s.t||'d',sub:s.id,desc:s.nome,v:s.v,d:diaNoMes(m,s.dia),cat:s.cat,conta:s.conta,pg:false});mudou=true}}
  if(s.ult!==k){s.ult=k;mudou=true}});return mudou}

/* ---- alertas: [tipo, título, texto] ---- */
function alertas(){const h=hoje(),k=h.slice(0,7),L=[];
  D.tx.forEach(x=>{if(x.t!=='d'||x.pg)return;const n=dif(x.d,h);if(n<0)L.push(['r','Conta atrasada',x.desc+' · '+brl(x.v)+' venceu em '+dbr(x.d)]);else if(n<=3)L.push(['w','Conta a vencer',x.desc+' · '+brl(x.v)+' em '+dbr(x.d)])});
  D.cards.forEach(c=>fatList(c).forEach(f=>{const n=dif(f.dt.venc,h);if(!f.pago&&n<=5)L.push([n<0?'r':'w',n<0?'Fatura atrasada':'Fatura a vencer',c.nome+' · '+brl(f.tot)+' · '+dbr(f.dt.venc)])}));
  const o=D.orc[k]||{},cc=mCalc(k).cat;Object.keys(o).forEach(g=>{const p=o[g]?(cc[g]||0)/o[g]:0;if(p>=.8)L.push([p>=1?'r':'w',p>=1?'Limite estourado':'Perto do limite',g+': '+Math.round(p*100)+'% usado'])});
  D.contas.forEach(c=>{if(saldo(c)<0)L.push(['r','Saldo negativo',c.nome+': '+brl(saldo(c))])});
  return L.sort((a,b)=>a[0].localeCompare(b[0]))}

function donut(L,centro,sub){const tot=L.reduce((s,x)=>s+x[1],0)||1;let ac=0;
  return'<div class="donut"><svg viewBox="0 0 42 42">'+L.map(x=>{const p=x[1]/tot*100,o=25-ac;ac+=p;return'<circle r="15.915" cx="21" cy="21" fill="none" stroke="'+x[2]+'" stroke-width="7" stroke-dasharray="'+p+' '+(100-p)+'" stroke-dashoffset="'+o+'"/>'}).join('')+'</svg><div class="dc"><b class="num">'+esc(centro)+'</b><small>'+esc(sub)+'</small></div></div><div class="leg">'+L.map(x=>'<div><i style="background:'+x[2]+'"></i><span>'+esc(x[0])+'<small class="num">'+brl(x[1])+'</small></span><b>'+Math.round(x[1]/tot*100)+'%</b></div>').join('')+'</div>'}

const contaOpts=()=>D.contas.map(c=>[c.id,c.nome]);
const cardOpts=()=>D.cards.map(c=>[c.id,c.nome]);
const catOpts=t=>(t==='r'?D.cr:D.cd).map(c=>[c,c]);
