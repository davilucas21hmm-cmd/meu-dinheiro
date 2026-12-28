/* ===== anim.js: indicadores deslizantes, transições e resposta ao toque ===== */
'use strict';
(function(){
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,ORDEM={inicio:0,trans:1,plan:2,mais:3};
let antes=null,ultAba=null,saida;
const nav=$('#nav'),npil=document.createElement('i');npil.className='nav-pil';nav.prepend(npil);

function navPilula(){const b=nav.querySelector('button.on');if(!b||nav.hidden||!b.offsetWidth){npil.style.opacity=0;return}
  Object.assign(npil.style,{opacity:1,width:b.offsetWidth+'px',height:b.offsetHeight+'px',transform:'translate('+b.offsetLeft+'px,'+b.offsetTop+'px)'})}

function abas(){const a=$('#app .abas'),p=$('#pager');if(!a||!p){ultAba=null;return}
  const pil=document.createElement('i');pil.className='pilula';a.prepend(pil);
  const bs=a.querySelectorAll('button');
  const mover=()=>{if(!p.clientWidth)return;const x=Math.max(0,Math.min(bs.length-1,p.scrollLeft/p.clientWidth)),i=Math.floor(x),f=x-i,u=bs[i],v=bs[i+1]||u;
    pil.style.width=(u.offsetWidth+(v.offsetWidth-u.offsetWidth)*f)+'px';pil.style.transform='translateX('+(u.offsetLeft+(v.offsetLeft-u.offsetLeft)*f)+'px)'};
  mover();p.addEventListener('scroll',mover,{passive:true})}

function saudacao(){const m=$('#app .topo .mes');if(!m)return;
  const h=new Date().getHours(),o=h<5?'Boa noite':h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
  const n=(D.cfg.nome||(ALL.user&&ALL.user.nome)||'').trim().split(' ')[0];
  const c=document.createElement('div');c.className='ola';c.innerHTML='<b>'+o+(n?', '+esc(n):'')+'</b>';m.before(c);c.appendChild(m)}

const original=render;
render=function(keep){
  original(keep);
  const app=$('#app'),mudou=antes!==view;
  app.classList.remove('de-dir','de-esq');
  if(!keep&&mudou&&antes!==null)app.classList.add((ORDEM[view]??4)>=(ORDEM[antes]??4)?'de-dir':'de-esq');
  antes=view;
  saudacao();abas();navPilula();
  nav.classList.toggle('chama',!D.tx.length);
};

/* fechar com animação quando a pessoa toca em cancelar/fora, ou arrasta para baixo */
const abre=sheet;
sheet=function(h){clearTimeout(saida);abre(h)};
A.fechar=()=>{const s=$('#sheet');if(s.hidden)return;if(calmo)return fechar();s.classList.add('saindo');clearTimeout(saida);saida=setTimeout(fechar,220)};

let y0=null,caixa=null,dy=0;
document.addEventListener('touchstart',e=>{const b=e.target.closest('#sheet:not(.radial) .box');y0=null;if(b&&b.scrollTop<=0&&!e.target.closest('input,select,textarea')){caixa=b;y0=e.touches[0].clientY;dy=0}},{passive:true});
document.addEventListener('touchmove',e=>{if(y0===null)return;dy=Math.max(0,e.touches[0].clientY-y0);caixa.style.transition='none';caixa.style.translate='0 '+dy+'px'},{passive:true});
function solta(){if(y0===null)return;y0=null;caixa.style.transition='translate .22s';if(dy>90){caixa.style.translate='0 100%';setTimeout(fechar,200)}else caixa.style.translate='0 0'}
document.addEventListener('touchend',solta);document.addEventListener('touchcancel',solta);

/* onda no ponto do toque */
document.addEventListener('pointerdown',e=>{if(calmo||!e.target.closest('button,[role=button]'))return;
  const o=document.createElement('i');o.className='onda';o.style.left=e.clientX+'px';o.style.top=e.clientY+'px';document.body.appendChild(o);setTimeout(()=>o.remove(),500)});
addEventListener('resize',()=>{navPilula();render(true)});
setTimeout(navPilula,60);
render(true);
})();
