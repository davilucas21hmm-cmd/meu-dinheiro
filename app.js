/* ===== app.js: navegação, formulários, ações e login ===== */
'use strict';
const VIEWS={inicio:vInicio,trans:vTrans,plan:vPlan,mais:vMais,contas:vContas,metas:vMetas,cartoes:vCartoes,cartao:vCartao,subs:vSubs,cal:vCal,rel:vRel,ia:vIA,cfg:vCfg,pagar:vPagar,saude:vSaude,simular:vSimular,ajuda:vAjuda};
let authModo=null,logado=false,pinOk=false,oculto=false,tt;
try{logado=!!ALL.user&&(ALL.user.lembrar||sessionStorage.getItem(KEY)==='1')}catch(e){}

function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}
function tema(){const t=ALL.cfg.tema||'auto';document.documentElement.dataset.theme=t==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):t}
function render(keep){
  tema();
  const app=$('#app'),nav=$('#nav');
  if(!logado&&(ALL.user||!ALL.semLogin)){nav.hidden=true;app.innerHTML=vAuth();return}
  if(ALL.cfg.pin&&!pinOk){nav.hidden=true;app.innerHTML=vPin();return}
  nav.hidden=false;
  if(gerarRec())save();
  const rolagem=app.scrollTop;
  app.className='v-'+view;
  app.innerHTML=(VIEWS[view]||vInicio)();
  const pager=$('#pager');if(pager){pager.scrollLeft=pag*pager.clientWidth;pager.onscroll=()=>{const n=Math.round(pager.scrollLeft/pager.clientWidth);if(n!==pag){pag=n;app.querySelectorAll('.abas button').forEach((b,i)=>b.classList.toggle('on',i===n))}}}
  app.classList.remove('entra');
  if(!keep){void app.offsetWidth;app.classList.add('entra');[...app.children].forEach((e,i)=>e.style.setProperty('--i',Math.min(i,9)))}
  const base=['inicio','trans','plan'].includes(view)?view:'mais';
  nav.querySelectorAll('button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===base));
  app.querySelectorAll('[data-cnt]').forEach(e=>keep?e.textContent=brl(+e.dataset.cnt):contar(e));
  requestAnimationFrame(()=>app.querySelectorAll('.bar i[data-w]').forEach(i=>i.style.width=Math.max(0,Math.min(100,+i.dataset.w))+'%'));
  document.body.classList.toggle('oculto',oculto);
  app.scrollTop=keep?rolagem:0;
}
/* valores sobem até o número final */
function contar(e){const fim=+e.dataset.cnt;if(matchMedia('(prefers-reduced-motion:reduce)').matches){e.textContent=brl(fim);return}
  const t0=performance.now(),passo=t=>{const p=Math.max(0,Math.min(1,(t-t0)/800));e.textContent=brl(fim*(1-Math.pow(1-p,3)));if(p<1&&e.isConnected)requestAnimationFrame(passo)};requestAnimationFrame(passo)}
function ir(v,id){view=v;subId=id||null;render()}

/* ---- folha inferior, formulários e confirmações ---- */
function sheet(html){$('#sheet').className='';$('#sheet').innerHTML='<div class="bg" data-a="fechar"></div><div class="box" role="dialog" aria-modal="true">'+html+'</div>';$('#sheet').hidden=false}
function fechar(){$('#sheet').className='';$('#sheet').hidden=true;$('#sheet').innerHTML=''}
function form(titulo,campos,enviar,botao){
  const opt=(o,v)=>o.map(x=>{const a=Array.isArray(x)?x:[x,x];return'<option value="'+esc(a[0])+'"'+(a[0]===v?' selected':'')+'>'+esc(a[1])+'</option>'}).join('');
  sheet('<h2>'+esc(titulo)+'</h2><form id="f" novalidate>'+campos.map(c=>{const v=c.v==null?'':c.v;
    if(c.t==='seg'){const at=c.o.includes(v)?v:c.o[0];return'<div class="seg fs">'+c.o.map(o=>'<label><input type="radio" name="'+c.k+'" value="'+o+'"'+(o===at?' checked':'')+'><span>'+o+'</span></label>').join('')+'</div>'}
    return'<label class="fld"><span>'+esc(c.l)+'</span>'+(c.t==='select'?'<select name="'+c.k+'">'+opt(c.o,v)+'</select>':'<input name="'+c.k+'" type="'+(c.t||'text')+'" value="'+esc(v)+'"'+(c.t==='number'?' step="any" inputmode="decimal"':'')+(c.r?' data-r="1"':'')+'>')+'</label>'}).join('')+
    '<p class="err" id="ferr" role="alert"></p><button class="btn p full" type="submit">'+esc(botao||'Salvar')+'</button><button class="btn full" type="button" data-a="fechar">Cancelar</button></form>');
  $('#f').onsubmit=async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));
    if([...f.querySelectorAll('[data-r]')].some(i=>!i.value.trim())){$('#ferr').textContent='Preencha os campos obrigatórios.';return}
    const atual=$('#sheet').innerHTML&&f,err=await enviar(v);
    if(err)$('#ferr').textContent=err;else if(atual.isConnected)fechar()};
}
function confirmar(msg,fn,botao){sheet('<h2>Confirmar</h2><p>'+esc(msg)+'</p><button class="btn r full" id="ok">'+esc(botao||'Excluir')+'</button><button class="btn full" data-a="fechar">Cancelar</button>');$('#ok').onclick=()=>{fechar();fn()}}
const feito=m=>{save();render(true);if(m)toast(m)};

/* ---- login local (a conta vale só neste aparelho) ---- */
async function hash(s){if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>pad(x.toString(16))).join('')}let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return'f'+h}
function vAuth(){if(!authModo)return vEntrada();const novo=authModo==='novo';
  const campo=(n,l,t,ph,ac)=>'<label class="fld"><span>'+l+'</span><div class="inp"><input name="'+n+'" type="'+t+'" placeholder="'+ph+'" autocomplete="'+ac+'">'+(t==='password'?'<button type="button" data-a="verSenha" aria-label="Mostrar senha">'+ico(IC.eye)+'</button>':'')+'</div></label>';
  return'<div class="auth"><button class="redondo" data-a="authModo" data-m="" aria-label="Voltar">'+ico(IC.left)+'</button><h1>'+(novo?'Crie sua conta':'Bem-vindo de volta')+'</h1><p class="mut">'+(novo?'Leva menos de um minuto.':'Entre para ver suas finanças.')+'</p><form id="auth" data-novo="'+(novo?1:0)+'" novalidate>'+(novo?campo('nome','Nome','text','Como quer ser chamado','name'):'')+campo('email','E-mail','email','voce@email.com','email')+campo('s1','Senha','password','Mínimo 6 caracteres',novo?'new-password':'current-password')+(novo?campo('s2','Confirmar senha','password','Repita a senha','new-password'):'')+
  '<div class="opts"><label class="sw"><input type="checkbox" name="lembrar" checked><span></span> Lembrar de mim</label>'+(novo?'':'<button type="button" class="lk" data-a="esqueci">Esqueci a senha</button>')+'</div><p class="err" id="aerr" role="alert"></p><button class="big-btn roxo" type="submit">'+(novo?'Criar conta':'Entrar')+'</button></form></div>'}
async function auth(f){
  const v=Object.fromEntries(new FormData(f)),novo=f.dataset.novo==='1',email=(v.email||'').trim().toLowerCase(),er=m=>$('#aerr').textContent=m;
  if(!/^\S+@\S+\.\S+$/.test(email))return er('Informe um e-mail válido.');
  if(novo){if(ALL.user)return er('Este aparelho já tem uma conta.');if(!v.nome.trim())return er('Informe seu nome.');if(v.s1.length<6)return er('A senha precisa de ao menos 6 caracteres.');if(v.s1!==v.s2)return er('As senhas não são iguais.');
    ALL.user={nome:v.nome.trim(),email:email,h:await hash(email+':'+v.s1)}}
  else if(!ALL.user||ALL.user.email!==email||ALL.user.h!==await hash(email+':'+v.s1))return er('E-mail ou senha incorretos.');
  ALL.user.lembrar=!!v.lembrar;logado=true;try{sessionStorage.setItem(KEY,'1')}catch(e){}save();view='inicio';render();if(novo&&!D.tx.length)form('Quanto você tem hoje?',[{k:'s',l:'Saldo atual na conta (R$)',t:'number',v:D.contas[0].s0||''}],v=>{D.contas[0].s0=cent(+v.s||0);feito('Tudo pronto')},'Começar')}
function vPin(){return'<div class="auth"><h1>Digite seu PIN</h1><form id="pinf"><label class="fld"><div class="inp"><input name="p" type="password" inputmode="numeric" maxlength="6" aria-label="PIN" autocomplete="off"></div></label><p class="err" id="aerr" role="alert"></p><button class="btn grad full">Desbloquear</button></form><button class="btn full" data-a="sair">Sair da conta</button></div>'}
const apagarTudo=()=>{ALL=novoALL();D=esp().d;logado=false;pinOk=false;authModo=null;iaChat=[];view='inicio';save();render()};

/* ---- lançamentos ---- */
function fTx(t,conta,x){const r=t==='r';form((x?'Editar ':'Nova ')+(r?'receita':'despesa'),[
  {k:'desc',l:'Descrição',v:x&&x.desc,r:1},{k:'v',l:'Valor (R$)',t:'number',v:x&&x.v,r:1},{k:'d',l:'Data',t:'date',v:x?x.d:hoje(),r:1},
  {k:'cat',t:'select',l:'Categoria',o:catOpts(t),v:x&&x.cat},{k:'conta',t:'select',l:'Conta',o:contaOpts(),v:x?x.conta:conta},
  {k:'pg',t:'seg',o:[r?'Recebida':'Paga','Pendente'],v:x&&!x.pg?'Pendente':''},{k:'obs',l:'Observações',v:x&&x.obs}],v=>{
  if(!(+v.v>0))return'Digite um valor maior que zero.';const o={t:t,desc:v.desc.trim(),v:cent(+v.v),d:v.d,cat:v.cat,conta:v.conta,pg:v.pg!=='Pendente',obs:v.obs};
  if(x)Object.assign(x,o);else D.tx.push(Object.assign({id:uid()},o));feito('Lançamento salvo')})}
function fCompraEd(x){form('Editar compra',[{k:'desc',l:'Descrição',v:x.desc,r:1},{k:'v',l:'Valor desta parcela (R$)',t:'number',v:x.v,r:1},{k:'cat',t:'select',l:'Categoria',o:catOpts('d'),v:x.cat}],v=>{if(!(+v.v>0))return'Digite um valor maior que zero.';Object.assign(x,{desc:v.desc,v:cent(+v.v),cat:v.cat});feito('Compra salva')})}
function fTransf(x){if(D.contas.length<2){toast('Crie uma segunda conta para transferir');return fConta()}
  form('Transferência',[{k:'conta',t:'select',l:'De',o:contaOpts(),v:x&&x.conta},{k:'dest',t:'select',l:'Para',o:contaOpts(),v:x?x.dest:D.contas[1].id},{k:'v',l:'Valor (R$)',t:'number',v:x&&x.v,r:1},{k:'d',l:'Data',t:'date',v:x?x.d:hoje(),r:1}],v=>{
  if(v.conta===v.dest)return'Escolha contas diferentes.';if(!(+v.v>0))return'Digite um valor maior que zero.';const o={t:'x',desc:'Transferência',conta:v.conta,dest:v.dest,v:cent(+v.v),d:v.d,pg:true};
  if(x)Object.assign(x,o);else D.tx.push(Object.assign({id:uid()},o));feito('Transferência salva')})}
function apagarTx(x){
  if(x.t==='m'){const m=D.metas.find(y=>y.id===x.meta);if(m){if(m.atual-x.v<0)return toast('Esse valor já foi retirado da meta');m.atual=cent(m.atual-x.v)}}
  if(x.t==='f')D.tx.forEach(y=>{if((x.itens||[]).includes(y.id))y.pg=false});
  D.tx=D.tx.filter(y=>y!==x&&!(x.grp&&y.grp===x.grp));feito('Excluído')}
function txMenu(id){const x=D.tx.find(y=>y.id===id);if(!x)return;const pode=x.t==='r'||x.t==='d';
  sheet('<h2>'+esc(x.desc)+'</h2><p class="mut">'+dbr(x.d)+' · '+brl(Math.abs(x.v))+(x.obs?' · '+esc(x.obs):'')+'</p>'+(pode?'<button class="btn p full" id="mpg">'+(x.pg?'Marcar como pendente':x.t==='r'?'Marcar como recebida':'Marcar como paga')+'</button>':'')+(x.t!=='m'&&x.t!=='f'?'<button class="btn full" id="med">Editar</button>':'')+'<button class="btn r full" id="mdel">Excluir</button><button class="btn full" data-a="fechar">Fechar</button>');
  if(pode)$('#mpg').onclick=()=>{x.pg=!x.pg;fechar();feito()};
  if($('#med'))$('#med').onclick=()=>x.t==='c'?fCompraEd(x):x.t==='x'?fTransf(x):fTx(x.t,x.conta,x);
  $('#mdel').onclick=()=>{if(x.sub)confirmar('Excluir este lançamento? Ele não será recriado neste mês.',()=>apagarTx(x));else confirmar(x.grp?'Excluir a compra inteira, com todas as parcelas?':'Excluir este lançamento?',()=>apagarTx(x))}}

/* ---- contas e metas ---- */
function fConta(c){form(c?'Editar conta':'Nova conta',[{k:'nome',l:'Nome',v:c&&c.nome,r:1},{k:'s0',l:'Saldo inicial (R$)',t:'number',v:c?c.s0:0},{k:'cor',t:'select',l:'Cor',o:[['#7c3aed','Roxo'],['#0e9f6e','Verde'],['#2563eb','Azul'],['#e11d48','Vermelho'],['#f59e0b','Laranja'],['#334155','Grafite']],v:c&&c.cor}],v=>{const o={nome:v.nome.trim(),s0:cent(+v.s0||0),cor:v.cor};if(c)Object.assign(c,o);else D.contas.push(Object.assign({id:uid()},o));feito('Conta salva')})}
function fMeta(m){form(m?'Editar meta':'Nova meta',[{k:'nome',l:'Nome (ex.: Casamento, Obra)',v:m&&m.nome,r:1},{k:'alvo',l:'Valor da meta (R$)',t:'number',v:m&&m.alvo,r:1},{k:'data',l:'Data prevista (opcional)',t:'date',v:m&&m.data},{k:'contrib',l:'Quanto pretende guardar por mês (opcional)',t:'number',v:m&&m.contrib},{k:'res',t:'seg',o:['Objetivo','Reserva de emergência'],v:m&&m.reserva?'Reserva de emergência':''}],v=>{if(!(+v.alvo>0))return'Informe o valor da meta.';const o={nome:v.nome.trim(),alvo:cent(+v.alvo),data:v.data,contrib:+v.contrib||0,reserva:v.res!=='Objetivo'};if(m)Object.assign(m,o);else D.metas.push(Object.assign({id:uid(),atual:0},o));feito('Meta salva')})}
function mover(m,v,conta){m.atual=cent(m.atual+v);D.tx.push({id:uid(),t:'m',meta:m.id,desc:(v>0?'Guardado em ':'Retirado de ')+m.nome,cat:'Metas',v:v,conta:conta,d:hoje(),pg:true})}
function fMover(m,sinal){form(sinal>0?'Guardar em '+m.nome:'Retirar de '+m.nome,[{k:'v',l:'Valor (R$)',t:'number',r:1},{k:'conta',t:'select',l:sinal>0?'Sair da conta':'Voltar para a conta',o:contaOpts()}],v=>{const n=cent(+v.v),c=D.contas.find(x=>x.id===v.conta);if(!(n>0))return'Digite um valor maior que zero.';if(sinal>0&&n>saldo(c))return'Saldo insuficiente nessa conta ('+brl(saldo(c))+').';if(sinal<0&&n>m.atual)return'A meta tem apenas '+brl(m.atual)+'.';mover(m,n*sinal,c.id);feito(sinal>0?'Valor guardado':'Valor retirado')})}

/* ---- planejamento ---- */
function fLimite(cat){const o=D.orc[omes]||{};form('Limite de '+mNome(omes+'-01'),[{k:'cat',t:'select',l:'Categoria',o:catOpts('d'),v:cat},{k:'v',l:'Limite (R$), 0 remove',t:'number',v:o[cat]||'',r:1}],v=>{const n=+v.v;if(!(n>=0))return'Valor inválido.';const m=D.orc[omes]=D.orc[omes]||{};if(n)m[v.cat]=cent(n);else delete m[v.cat];feito('Planejamento salvo')})}
function copiaLim(){const a=D.orc[mAdd(omes,-1)];if(!a||!Object.keys(a).length)return toast('O mês anterior não tem planejamento');D.orc[omes]=Object.assign({},a);feito('Limites copiados')}

/* ---- dados: backup, restauração e exemplo ---- */
function baixar(nome,conteudo,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo}));a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function valido(o){if(!o||!Array.isArray(o.sp)||!o.sp.length||!o.sp.every(s=>s.d&&['contas','cards','tx','subs','metas','cd','cr'].every(k=>Array.isArray(s.d[k]))&&s.d.orc&&s.d.cfg))return false;
  /* ids e cores entram em atributos HTML: só aceita formatos seguros */
  let ok=true;(function ver(x){if(x&&typeof x==='object')Object.entries(x).forEach(([k,v])=>{if(['id','sub','card','conta','dest','cur','grp','meta'].includes(k)&&typeof v==='string'&&!/^[\w-]*$/.test(v))ok=false;if(k==='cor'&&!/^#[0-9a-f]{3,8}$/i.test(v))ok=false;if(['fat','d','data','ult'].includes(k)&&typeof v==='string'&&!/^[\d-]*$/.test(v))ok=false;if(['v','s0','limite','atual','alvo','fech','venc','dia','mes'].includes(k)&&typeof v!=='number'&&!(k==='d'))ok=false;ver(v)})})(o.sp);return ok}
function restaurar(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{let o;try{o=JSON.parse(await i.files[0].text())}catch(e){}if(!valido(o))return toast('Arquivo de backup inválido');
  confirmar('Substituir todos os dados atuais pelo backup?',()=>{ALL.sp=o.sp;ALL.cur=o.sp.some(s=>s.id===o.cur)?o.cur:o.sp[0].id;D=esp().d;iaChat=[];feito('Backup restaurado')},'Substituir')};i.click()}
function demo(){confirmar('Os dados do espaço atual serão trocados por dados de exemplo.',()=>{const e=esp();D=e.d=novoD();const h=hoje(),k=h.slice(0,7),c=D.contas[0];c.s0=1200;
  const add=(t,desc,v,d,cat,pg)=>D.tx.push({id:uid(),t:t,desc:desc,v:v,d:d,cat:cat,conta:c.id,pg:pg});
  for(let i=5;i>=0;i--){const m=mAdd(k,-i);add('r','Salário',2800,m+'-05','Salário',diaNoMes(m,5)<=h);add('d','Mercado',480+i*23,m+'-08','Alimentação',diaNoMes(m,8)<=h);add('d','Material de obra',900-i*40,m+'-12','Construção',diaNoMes(m,12)<=h);add('d','Transporte',180,m+'-03','Transporte',diaNoMes(m,3)<=h)}
  const cd={id:uid(),nome:'Cartão exemplo',banco:'Banco fictício',limite:3000,fech:10,venc:17,cor:'#7c3aed'};D.cards.push(cd);compra(cd,'Geladeira',1800,h,'Casamento',10,'');
  D.subs.push({id:uid(),t:'d',nome:'Internet',v:99.9,freq:'mensal',dia:20,mes:1,cat:'Moradia',conta:c.id,ativa:true});
  D.metas.push({id:uid(),nome:'Casamento',alvo:12000,atual:0,data:addD(h,365),contrib:0});mover(D.metas[0],800,c.id);D.orc[k]={'Alimentação':600,'Construção':1000,'Transporte':200};feito('Dados de exemplo carregados')},'Carregar exemplo')}

/* ---- ações ---- */
const busc=(l,i)=>D[l].find(x=>x.id===i);
const A={
  fechar:fechar,
  atalho:d=>{P={tipo:d.t,m:hoje().slice(0,7)};render(true)},
  passo:d=>{if(P.tipo==='tudo'||P.tipo==='livre')P={tipo:'mes',m:hoje().slice(0,7)};P.m=mAdd(P.m,+d.d*(P.tipo==='ano'?12:1));render(true)},
  emBreve:d=>toast('Entrar com '+d.n+' estará disponível quando o app tiver servidor'),
  termos:()=>sheet('<h2>Termos e Privacidade</h2><p>Este app é uma ferramenta de organização pessoal. Não é um banco, não movimenta dinheiro e não dá consultoria financeira.</p><p>Seus dados ficam somente neste aparelho e não são enviados a servidores. Sem backup, eles se perdem se o navegador for limpo.</p><button class="btn full" data-a="fechar">Fechar</button>'),
  pagarTx:d=>{const x=busc('tx',d.i);form('Pagar '+x.desc+' · '+brl(x.v),[{k:'conta',t:'select',l:'Pagar com',o:contaOpts(),v:x.conta}],v=>{const c=busc('contas',v.conta);if(x.v>saldo(c))return'Saldo insuficiente ('+brl(saldo(c))+').';x.pg=true;x.conta=c.id;feito('Conta paga')},'Confirmar pagamento')},
  nav:d=>ir(d.v),go:d=>ir(d.v),verCartao:d=>ir('cartao',d.i),
  eye:()=>{oculto=!oculto;document.body.classList.toggle('oculto',oculto)},
  periodo:()=>form('Período',[{k:'tipo',t:'select',l:'Mostrar',o:[['mes','Um mês'],['ano','O ano inteiro'],['tudo','Tudo']],v:P.tipo},{k:'m',l:'Mês de referência',t:'month',v:P.m,r:1}],v=>{if(!/^\d{4}-\d{2}$/.test(v.m))return'Use o formato AAAA-MM.';P={tipo:v.tipo,m:v.m};render()},'Aplicar'),
  alertas:()=>{const L=alertas();sheet('<h2>Alertas</h2>'+(L.length?L.map(a=>'<div class="row"><i class="dot2" style="background:var(--'+a[0]+')"></i><div class="t"><b>'+esc(a[1])+'</b><small>'+esc(a[2])+'</small></div></div>').join(''):'<p class="mut">Nenhum alerta agora.</p>')+'<button class="btn full" data-a="fechar">Fechar</button>')},
  novaTx:d=>fTx(d.t,d.c),transf:()=>fTransf(),txMenu:d=>txMenu(d.i),
  pagina:d=>{const p=$('#pager');p.scrollTo({left:+d.n*p.clientWidth,behavior:'smooth'})},
  maisNovo:()=>{const o=[['transf','','swap','Transferência','#2563eb'],['novaTx','data-t="r"','trendUp','Receita','#16a34a'],['compra','','card','Despesa cartão','#0d9488'],['novaTx','data-t="d"','trendDown','Despesa','#e11d48']];
    sheet(o.map((x,i)=>'<button class="leque p'+i+'" data-a="'+x[0]+'" '+x[1]+'><i style="color:'+x[4]+'">'+ico(IC[x[2]])+'</i><span>'+x[3]+'</span></button>').join('')+'<button class="leque-x" data-a="fechar" aria-label="Fechar">'+ico(IC.plus)+'</button>');$('#sheet').className='radial'},
  ftipo:d=>{ftipo=d.f;render(true)},
  novaConta:()=>fConta(),edConta:d=>fConta(busc('contas',d.i)),
  delConta:d=>{if(D.contas.length<2)return toast('Mantenha ao menos uma conta');if(D.tx.some(x=>x.conta===d.i||x.dest===d.i)||D.subs.some(s=>s.conta===d.i))return toast('Essa conta tem lançamentos ou recorrentes');confirmar('Excluir esta conta?',()=>{D.contas=D.contas.filter(c=>c.id!==d.i);feito('Conta excluída')})},
  extrato:d=>{const L=D.tx.filter(x=>x.conta===d.i||x.dest===d.i).sort((a,b)=>b.d.localeCompare(a.d));sheet('<h2>Extrato · '+esc(nomeConta(d.i))+'</h2>'+(L.length?L.map(x=>{const s=x.t==='r'||(x.t==='x'&&x.dest===d.i)||(x.t==='m'&&x.v<0)?'+':'−';return'<div class="row"><div class="t"><b>'+esc(x.desc)+'</b><small>'+dbr(x.d)+(x.pg?'':' · pendente')+'</small></div><span class="num '+(s==='+'?'g':'r')+'">'+s+brl(Math.abs(x.v))+'</span></div>'}).join(''):'<p class="mut">Sem movimentos.</p>')+'<button class="btn full" data-a="fechar">Fechar</button>')},
  novoCartao:()=>fCartao(null),edCartao:d=>fCartao(busc('cards',d.i)),compra:d=>fCompra(d.c),
  delCartao:d=>confirmar('Excluir o cartão e suas compras? Pagamentos já feitos continuam no extrato.',()=>{D.cards=D.cards.filter(c=>c.id!==d.i);D.tx=D.tx.filter(x=>!(x.t==='c'&&x.card===d.i));view='cartoes';feito('Cartão excluído')}),
  pagarFat:d=>{const c=busc('cards',d.i),f=fatList(c).find(x=>x.k===d.k),it=f.it.filter(x=>!x.pg),tot=cent(it.reduce((s,x)=>s+x.v,0));
    form('Pagar fatura · '+brl(tot),[{k:'conta',t:'select',l:'Pagar com',o:contaOpts()}],v=>{const ct=busc('contas',v.conta);if(tot>saldo(ct))return'Saldo insuficiente ('+brl(saldo(ct))+').';it.forEach(x=>x.pg=true);D.tx.push({id:uid(),t:'f',desc:'Fatura '+c.nome,cat:'Fatura',v:tot,conta:ct.id,d:hoje(),pg:true,itens:it.map(x=>x.id)});feito('Fatura paga')},'Pagar')},
  novaSub:()=>fSub(null),edSub:d=>fSub(busc('subs',d.i)),
  pausaSub:d=>{const s=busc('subs',d.i);s.ativa=s.ativa===false;feito()},cancSub:d=>{const s=busc('subs',d.i);s.cancelar=!s.cancelar;feito()},
  delSub:d=>confirmar('Excluir este recorrente? O histórico pago é mantido.',()=>{D.subs=D.subs.filter(s=>s.id!==d.i);D.tx=D.tx.filter(x=>!(x.sub===d.i&&!x.pg&&x.d>=hoje()));feito('Excluído')}),
  novaMeta:()=>fMeta(),edMeta:d=>fMeta(busc('metas',d.i)),aporte:d=>fMover(busc('metas',d.i),1),retira:d=>fMover(busc('metas',d.i),-1),
  histMeta:d=>{const L=D.tx.filter(x=>x.meta===d.i).reverse();sheet('<h2>Histórico</h2>'+(L.length?L.map(x=>'<div class="row"><div class="t">'+dbr(x.d)+'</div><span class="num '+(x.v>0?'g':'r')+'">'+(x.v>0?'+':'−')+brl(Math.abs(x.v))+'</span></div>').join(''):'<p class="mut">Sem movimentos.</p>')+'<button class="btn full" data-a="fechar">Fechar</button>')},
  delMeta:d=>{const m=busc('metas',d.i);confirmar('Excluir a meta?'+(m.atual>0?' Os '+brl(m.atual)+' voltam para '+D.contas[0].nome+'.':''),()=>{if(m.atual>0)mover(m,-m.atual,D.contas[0].id);D.metas=D.metas.filter(x=>x!==m);feito('Meta excluída')})},
  reservaMeses:()=>form('Reserva de emergência',[{k:'n',l:'Meses de despesas',t:'number',v:D.cfg.reservaMeses||6,r:1}],v=>{const n=Math.round(+v.n);if(!(n>=1&&n<=36))return'Entre 1 e 36 meses.';D.cfg.reservaMeses=n;feito()}),
  mesPlan:d=>{omes=mAdd(omes,+d.d);render(true)},novoLim:()=>fLimite(D.cd[0]),limite:d=>fLimite(d.k),copiaLim:copiaLim,
  planMenu:()=>sheet('<h2>Planejamento</h2><button class="btn full" data-a="copiaLim2">Copiar do mês anterior</button><button class="btn r full" data-a="limpaLim">Limpar este mês</button><button class="btn full" data-a="fechar">Fechar</button>'),
  copiaLim2:()=>{fechar();copiaLim()},limpaLim:()=>confirmar('Remover todos os limites deste mês?',()=>{delete D.orc[omes];feito()},'Limpar'),
  calModo:d=>{calModo=d.m;render(true)},calDia:d=>{calDia=d.d;if(calModo==='mes')calModo='dia';render(true)},calMes:d=>{calMes=mAdd(calMes,+d.d);calDia=calMes+'-01';render(true)},
  csv:()=>baixar('transacoes.csv',csv(),'text/csv;charset=utf-8'),pdf:()=>print(),
  iaSend:()=>iaEnviar(),iaSug:d=>iaEnviar(d.t),
  perfil:()=>form('Seu nome',[{k:'n',l:'Nome',v:D.cfg.nome||(ALL.user&&ALL.user.nome),r:1}],v=>{D.cfg.nome=v.n.trim();feito()}),
  senha:()=>{const u=ALL.user;if(!u){ALL.semLogin=false;authModo='novo';save();return render()}
    form('Alterar senha',[{k:'a',l:'Senha atual',t:'password',r:1},{k:'n',l:'Nova senha',t:'password',r:1}],async v=>{if(await hash(u.email+':'+v.a)!==u.h)return'Senha atual incorreta.';if(v.n.length<6)return'Mínimo de 6 caracteres.';u.h=await hash(u.email+':'+v.n);feito('Senha alterada')})},
  sair:()=>{logado=false;pinOk=false;authModo=null;ALL.semLogin=false;if(ALL.user)ALL.user.lembrar=false;try{sessionStorage.removeItem(KEY)}catch(e){}save();render()},
  semLogin:()=>{ALL.semLogin=true;save();render()},authModo:d=>{authModo=d.m;render()},
  verSenha:(d,b)=>{const i=b.previousElementSibling;i.type=i.type==='password'?'text':'password'},
  esqueci:()=>confirmar('A conta existe só neste aparelho e não há como enviar e-mail de recuperação. Para recomeçar é preciso apagar todos os dados.',apagarTudo,'Apagar tudo e recomeçar'),
  tema:d=>{ALL.cfg.tema=d.v;feito()},
  pin:()=>form('PIN de bloqueio',[{k:'p',l:'4 a 6 números (vazio remove)',t:'password'}],async v=>{if(v.p&&!/^\d{4,6}$/.test(v.p))return'Use de 4 a 6 números.';if(v.p)ALL.cfg.pin=await hash('pin:'+v.p);else delete ALL.cfg.pin;pinOk=true;feito(v.p?'PIN salvo':'PIN removido')}),
  notif:async()=>{if(!('Notification'in window))return toast('Este navegador não tem notificações');const p=await Notification.requestPermission();if(p!=='granted')return toast('Permissão não concedida');ALL.cfg.notif=true;save();toast('Alertas serão avisados ao abrir o app');notificar()},
  espacos:()=>sheet('<h2>Espaços</h2>'+ALL.sp.map(s=>'<button class="btn full'+(s.id===ALL.cur?' p':'')+'" data-a="trocaEsp" data-i="'+s.id+'">'+esc(s.nome)+'</button>').join('')+'<button class="btn full" data-a="novoEsp">+ Novo espaço</button>'),
  trocaEsp:d=>{ALL.cur=d.i;D=esp().d;iaChat=[];fechar();feito()},
  novoEsp:()=>form('Novo espaço',[{k:'n',l:'Nome (ex.: Casa, Trabalho)',r:1}],v=>{const id=uid();ALL.sp.push({id:id,nome:v.n.trim(),d:novoD()});ALL.cur=id;D=esp().d;iaChat=[];feito('Espaço criado')}),
  renEsp:d=>{const s=ALL.sp.find(x=>x.id===d.i);form('Renomear espaço',[{k:'n',l:'Nome',v:s.nome,r:1}],v=>{s.nome=v.n.trim();feito()})},
  cats:d=>{const l=d.t==='r'?D.cr:D.cd;sheet('<h2>Categorias de '+(d.t==='r'?'receita':'despesa')+'</h2>'+l.map((c,i)=>'<div class="row"><div class="t">'+esc(c)+'</div><button class="btn sm r" data-a="delCat" data-t="'+d.t+'" data-n="'+i+'">Excluir</button></div>').join('')+'<button class="btn p full" data-a="addCat" data-t="'+d.t+'">+ Categoria</button><button class="btn full" data-a="fechar">Fechar</button>')},
  addCat:d=>form('Nova categoria',[{k:'n',l:'Nome',r:1}],v=>{const l=d.t==='r'?D.cr:D.cd,n=v.n.trim();if(l.includes(n))return'Essa categoria já existe.';l.push(n);feito('Categoria criada')}),
  delCat:d=>{const l=d.t==='r'?D.cr:D.cd;if(l.length<2)return toast('Mantenha ao menos uma');l.splice(+d.n,1);save();A.cats(d)},
  backup:()=>baixar('backup-financas-'+hoje()+'.json',JSON.stringify({sp:ALL.sp,cur:ALL.cur}),'application/json'),
  restaurar:restaurar,demo:demo,reset:()=>confirmar('Apagar conta, espaços e todos os lançamentos deste aparelho?',apagarTudo,'Apagar tudo')
};
function notificar(){if(ALL.cfg.notif&&'Notification'in window&&Notification.permission==='granted'){const a=alertas();if(a[0])try{new Notification(a[0][1],{body:a[0][2]})}catch(e){}}}

document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b.dataset,b)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')fechar();if(e.key==='Enter'&&e.target.id==='iai')iaEnviar();
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button]')){e.preventDefault();e.target.click()}});
document.addEventListener('submit',async e=>{if(e.target.id==='auth'){e.preventDefault();auth(e.target)}if(e.target.id==='pinf'){e.preventDefault();if(await hash('pin:'+e.target.p.value)===ALL.cfg.pin){pinOk=true;render();notificar()}else $('#aerr').textContent='PIN incorreto.'}});
document.addEventListener('change',e=>{const k=e.target.dataset.faixa;if(!k||!e.target.value)return;const[a,b]=rng(),n={tipo:'livre',m:P.m,a:P.tipo==='tudo'?e.target.value:a,b:P.tipo==='tudo'?hoje():b};n[k]=e.target.value;if(n.a>n.b){if(k==='a')n.b=hoje()>n.a?hoje():n.a;else n.a=n.b}P=n;render(true)});
document.addEventListener('input',e=>{if(e.target.id==='q'){busca=e.target.value;const p=e.target.selectionStart;render(true);const q=$('#q');q.focus();q.setSelectionRange(p,p)}});
matchMedia('(prefers-color-scheme: light)').addEventListener('change',tema);
render();if(!ALL.cfg.pin)notificar();
if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').catch(()=>{});
