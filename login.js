/* ===== login.js: usuário e senha, com os dados de cada pessoa guardados na conta dela ===== */
'use strict';
(function(){
/* PREENCHA com os dados do projeto Supabase. Use só a chave "publishable" (ou "anon"), NUNCA a "secret". */
const URL_SB='';   // ex.: https://abcdefgh.supabase.co
const CHAVE='';    // ex.: sb_publishable_...

const url=URL_SB.trim().replace(/\/(rest|auth)\/v1\/?$/,'').replace(/\/+$/,''),chave=CHAVE.trim();
if(!url||!chave||chave.startsWith('sb_secret_'))return;   /* sem configuração: o site funciona como antes */

const S='login_estoque',DONO=S+'_dono',VER=S+'_v',PEND=S+'_pend';
const DADOS={v1:'estoque_v1',fin:'estoque_fin',cfg:'estoque_cfg',pix:'estoque_pix'};
const le=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const poe=(k,v)=>localStorage.setItem(k,v),tira=k=>localStorage.removeItem(k);
let sess=null;try{sess=JSON.parse(le(S))}catch(e){}

async function chamar(caminho,opt){
  let r;try{r=await fetch(url+caminho,Object.assign({cache:'no-store'},opt))}catch(e){throw{msg:'Sem conexão. Confira a internet.',rede:true}}
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok){const c=(j&&(j.error_code||j.code))||'';throw{status:r.status,code:c,msg:{invalid_credentials:'Usuário ou senha incorretos.',user_already_exists:'Esse usuário já existe.',weak_password:'Senha fraca. Use pelo menos 6 caracteres.',over_request_rate_limit:'Muitas tentativas. Espere um pouco.',over_email_send_rate_limit:'Desligue "Confirm email" no Supabase.',email_address_invalid:'Usuário não aceito. Tente outro.'}[c]||(j&&(j.msg||j.message))||'Erro '+r.status}}
  return j}
const auth=(rota,corpo)=>chamar('/auth/v1/'+rota,{method:'POST',headers:{apikey:chave,'Content-Type':'application/json'},body:JSON.stringify(corpo)});
const sessaoDe=(r,user)=>({at:r.access_token,rt:r.refresh_token,exp:Date.now()+(r.expires_in||3600)*1000,uid:r.user.id,user:user});
async function token(){
  if(sess.exp>Date.now()+60000)return sess.at;
  try{const r=await auth('token?grant_type=refresh_token',{refresh_token:sess.rt});sess=sessaoDe(r,sess.user);poe(S,JSON.stringify(sess));return sess.at}
  catch(e){if(!e.rede&&e.status>=400&&e.status<500){tira(S);location.reload()}throw e}}
async function banco(metodo,filtro,corpo){
  const t=await token();
  return chamar('/rest/v1/estoque'+filtro,{method:metodo,headers:{apikey:chave,Authorization:'Bearer '+t,'Content-Type':'application/json',Prefer:'return=representation'},body:corpo?JSON.stringify(corpo):undefined})}

const foto=()=>{const o={};for(const k in DADOS){const v=le(DADOS[k]);if(v!==null)o[k]=v}return o};
const igual=(a,b)=>Object.keys(DADOS).every(k=>(a[k]||'')===(b[k]||''));
const temAlgo=o=>['v1','fin'].some(k=>o[k]&&o[k]!=='[]');
function aplicar(o){for(const k in DADOS){o[k]!=null?poe(DADOS[k],o[k]):tira(DADOS[k])}}
function limpar(){Object.keys(localStorage).filter(k=>k.startsWith('estoque_')).forEach(tira);tira(VER);tira(PEND)}

/* ---- sincronização ---- */
let rodando=null,espera;
function status(t){const e=document.getElementById('lg-st');if(e)e.textContent=t}
function sync(){return rodando||(rodando=passo().catch(e=>status(e.rede?'Sem internet: envio depois.':'Falha ao salvar: '+e.msg)).finally(()=>rodando=null))}
async function passo(){
  if(!sess)return;
  const linha=(await banco('GET','?select=dados,versao'))[0],marca=le(PEND),meu=foto();
  const enviado=v=>{poe(VER,v);if(le(PEND)===marca)tira(PEND);else agenda();status('Salvo na sua conta.')};
  if(!linha){if(marca||temAlgo(meu)){await banco('POST','',{dados:meu,versao:1});enviado(1)}return}
  let base=+le(VER);
  if(linha.versao!==base){
    if(igual(linha.dados,meu)){enviado(linha.versao);return}
    const usarNuvem=!marca||confirm('Há dados mais novos na sua conta (de outro aparelho).\n\nOK: usar os da conta.\nCancelar: manter os deste aparelho.');
    if(usarNuvem){if(document.querySelector('.ov.on'))return;aplicar(linha.dados);poe(VER,linha.versao);tira(PEND);location.reload();return}
    base=linha.versao}
  else if(!marca)return;
  const r=await banco('PATCH','?user_id=eq.'+sess.uid+'&versao=eq.'+base,{dados:meu,versao:base+1,atualizado:new Date().toISOString()});
  if(r.length)enviado(base+1);else agenda()}
function agenda(){clearTimeout(espera);espera=setTimeout(sync,1500)}
window.nuvemSalvar=()=>{if(!sess)return;poe(PEND,Date.now()+'-'+Math.random());status('Salvando…');agenda()};

async function sair(){
  if(rodando)await rodando;await sync();
  if(le(PEND)&&!confirm('Ainda há alterações que não foram salvas na conta. Sair mesmo assim apaga essas alterações.'))return;
  tira(S);tira(DONO);limpar();location.reload()}

/* ---- depois de criar a conta ou entrar ---- */
async function entrar(nova){
  const dono=le(DONO);
  if(dono&&dono!==nova.uid){
    if(le(PEND)&&!confirm('Há alterações de outra conta que não foram salvas. Continuar apaga essas alterações.'))throw{msg:'Entre na conta anterior para salvar os dados.'};
    limpar();tira(DONO)}
  sess=nova;
  if(dono!==nova.uid){
    const linha=(await banco('GET','?select=dados,versao'))[0];
    let solto=foto();
    if(!temAlgo(solto)){try{solto=JSON.parse(le('guardado_estoque'))||{}}catch(e){solto={}}}
    let levar=false;
    if(temAlgo(solto)){
      if(!linha)levar=confirm('Este aparelho já tem dados de estoque.\n\nOK: levar para a conta "'+nova.user+'".\nCancelar: começar vazio (os dados ficam guardados).');
      if(!levar)poe('guardado_estoque',JSON.stringify(solto))}
    limpar();
    if(linha){aplicar(linha.dados);poe(VER,linha.versao)}
    else if(levar){aplicar(solto);tira('guardado_estoque');poe(PEND,'1')}
    poe(DONO,nova.uid)}
  poe(S,JSON.stringify(sess));location.reload()}

/* ---- tela inicial de login ---- */
const CSS=`#lg{position:fixed;inset:0;z-index:9999;overflow:auto;display:flex;padding:calc(24px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom));background:radial-gradient(90% 45% at 0 0,rgba(56,130,255,.4),transparent),radial-gradient(80% 40% at 100% 8%,rgba(139,92,246,.38),transparent),#050818;color:#f3f6ff;font:16px/1.45 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif}
#lg *{box-sizing:border-box}#lg .lg-box{width:100%;max-width:380px;margin:auto;animation:lgsobe .55s cubic-bezier(.2,.8,.2,1)}
#lg .lg-mk{width:76px;height:76px;margin:0 auto 14px;border-radius:24px;display:grid;place-items:center;background:linear-gradient(135deg,#38bdf8,#6d8dff 50%,#8b5cf6);box-shadow:0 0 34px rgba(90,130,255,.6)}
#lg h1{text-align:center;margin:0;font-size:1.9rem}#lg p{text-align:center;color:#98a3c7;margin:4px 0 22px}
#lg .lg-abas{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:5px;border-radius:99px;border:1px solid rgba(140,170,255,.18);background:rgba(130,160,255,.07);margin-bottom:14px}
#lg .lg-abas i{position:absolute;top:5px;bottom:5px;left:5px;width:calc(50% - 5px);border-radius:99px;background:linear-gradient(135deg,#4f7cff,#8657ff);transition:transform .35s cubic-bezier(.3,1.3,.5,1)}
#lg.novo .lg-abas i{transform:translateX(100%)}
#lg button{font:inherit;cursor:pointer;border:0;color:inherit;background:none;transition:transform .15s,color .25s}#lg button:active{transform:scale(.95)}
#lg .lg-abas button{position:relative;padding:11px;font-weight:700;color:#98a3c7}#lg .lg-abas button.on{color:#fff}
#lg label{display:block;font-size:.85rem;color:#98a3c7;margin-top:12px}
#lg input{width:100%;margin-top:6px;padding:15px 18px;font:inherit;color:#f3f6ff;border-radius:18px;border:1px solid rgba(140,170,255,.2);background:rgba(130,160,255,.08);outline:none;transition:border-color .25s,box-shadow .25s}
#lg input:focus{border-color:#6c9bff;box-shadow:0 0 0 4px rgba(108,155,255,.2)}
#lg .so{display:none}#lg.novo .so{display:block;animation:lgsobe .35s}
#lg .ver{display:block;margin:10px 0 0 auto;color:#6c9bff;font-size:.85rem}
#lg .ok{width:100%;margin-top:18px;padding:16px;border-radius:99px;font-weight:800;color:#fff;background:linear-gradient(135deg,#4f7cff,#8657ff);box-shadow:0 10px 28px rgba(100,100,255,.45)}#lg .ok:disabled{opacity:.6}
#lg .er{min-height:22px;color:#fb7185;text-align:center;margin:12px 0 0}#lg .nota{font-size:.78rem;margin-top:8px}
@keyframes lgsobe{from{opacity:0;transform:translateY(18px)}}@media(prefers-reduced-motion:reduce){#lg *{animation:none!important;transition:none!important}}`;
function tela(){
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const d=document.createElement('div');d.id='lg';
  d.innerHTML='<div class="lg-box"><div class="lg-mk"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg></div><h1>Meu Estoque</h1><p>Seu negócio, organizado em um só lugar.</p>'+
   '<div class="lg-abas"><i></i><button type="button" data-m="0" class="on">Entrar</button><button type="button" data-m="1">Criar conta</button></div>'+
   '<form novalidate><label>Usuário<input name="u" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="ex.: davi_lucas"></label><label>Senha<input name="s" type="password" autocomplete="current-password" placeholder="Mínimo 6 caracteres"></label><label class="so">Repita a senha<input name="s2" type="password" autocomplete="new-password"></label><button type="button" class="ver">Mostrar senha</button><button class="ok">Entrar</button><p class="er" role="alert"></p><p class="nota">Guarde sua senha: como não há e-mail, ela não pode ser recuperada por aqui.</p></form></div>';
  document.body.appendChild(d);
  const f=d.querySelector('form'),er=d.querySelector('.er'),ok=d.querySelector('.ok');let novo=false;
  d.querySelectorAll('.lg-abas button').forEach(b=>b.onclick=()=>{novo=b.dataset.m==='1';d.classList.toggle('novo',novo);d.querySelectorAll('.lg-abas button').forEach(x=>x.classList.toggle('on',x===b));ok.textContent=novo?'Criar conta':'Entrar';f.s.autocomplete=novo?'new-password':'current-password';er.textContent=''});
  d.querySelector('.ver').onclick=e=>{const v=f.s.type==='password';f.s.type=f.s2.type=v?'text':'password';e.target.textContent=v?'Ocultar senha':'Mostrar senha'};
  f.onsubmit=async e=>{e.preventDefault();
    const u=f.u.value.trim().toLowerCase(),s=f.s.value;
    if(!/^[a-z0-9][a-z0-9_-]{2,19}$/.test(u))return er.textContent='Usuário: 3 a 20 letras ou números, sem espaço nem acento.';
    if(s.length<6)return er.textContent='A senha precisa de ao menos 6 caracteres.';
    if(novo&&s!==f.s2.value)return er.textContent='As senhas não são iguais.';
    ok.disabled=true;er.textContent='';ok.textContent='Aguarde…';
    try{const email=u+'@usuarios.meuestoque.app';   /* o Supabase exige um e-mail; este é interno e nada é enviado */
      const r=await auth(novo?'signup':'token?grant_type=password',{email:email,password:s,data:{usuario:u}});
      if(!r.access_token)throw{msg:'Desligue "Confirm email" no Supabase (veja o LEIA-ME).'};
      await entrar(sessaoDe(r,u))}
    catch(x){sess=null;er.textContent=x.msg||'Algo deu errado.';ok.disabled=false;ok.textContent=novo?'Criar conta':'Entrar'}}}

if(sess){
  window.LOGIN_NOME=sess.user;
  addEventListener('DOMContentLoaded',()=>{
    const f=document.getElementById('cgf');
    if(f){const b=document.createElement('button');b.type='button';b.className='link';b.textContent='Sair da conta ('+sess.user+')';b.onclick=sair;
      const p=document.createElement('p');p.id='lg-st';f.append(p,b)}
    sync()});
  addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});
}else tela();
})();
