/* ===== nuvem.js: cadastro e login com código por e-mail (Supabase Auth, sem biblioteca) =====
   Só a conta fica no servidor. Os lançamentos continuam no aparelho. */
'use strict';
(function(){
const url=String(NUVEM.url||'').trim().replace(/\/(rest|auth)\/v1\/?$/,'').replace(/\/+$/,''),chave=String(NUVEM.chave||'').trim();
if(!url||!chave)return;                       /* sem configuração: mantém o login local */
let secreta=chave.startsWith('sb_secret_');
try{secreta=secreta||JSON.parse(atob(chave.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='service_role'}catch(e){}
if(secreta){setTimeout(()=>toast('config.js tem uma chave secreta. Troque pela publishable e revogue a secreta.'),600);return}
window.NUVEM_ON=true;

const PEND=KEY+':pend';
let pend=null,token=null,espera=0,ocupado=false;
try{const p=JSON.parse(localStorage.getItem(PEND));if(p&&Date.now()-p.t<36e5)pend=p}catch(e){}
function guardar(p){pend=p;token=null;try{p?localStorage.setItem(PEND,JSON.stringify(p)):localStorage.removeItem(PEND)}catch(e){}}

const ERROS={invalid_credentials:'E-mail ou senha incorretos.',user_already_exists:'Este e-mail já tem conta. Toque em voltar e entre.',email_exists:'Este e-mail já tem conta. Toque em voltar e entre.',
  otp_expired:'Código errado ou vencido. Confira ou peça um novo.',over_email_send_rate_limit:'Muitos e-mails em pouco tempo. Espere alguns minutos.',over_request_rate_limit:'Muitas tentativas. Espere um pouco.',
  email_address_not_authorized:'O servidor ainda não pode enviar para esse e-mail. Falta configurar o SMTP no Supabase.',weak_password:'Senha fraca. Use uma maior, com letras e números.',
  same_password:'A nova senha precisa ser diferente da anterior.',signup_disabled:'O cadastro está desligado no Supabase.',email_address_invalid:'Esse e-mail não foi aceito.'};
async function api(rota,corpo,metodo,jwt){
  let r,j={};const h={apikey:chave,'Content-Type':'application/json'};if(jwt)h.Authorization='Bearer '+jwt;
  try{r=await fetch(url+'/auth/v1/'+rota,{method:metodo||'POST',headers:h,body:JSON.stringify(corpo)})}catch(e){throw{msg:'Sem conexão com o servidor. Confira a internet e o config.js.'}}
  try{j=await r.json()}catch(e){}
  if(!r.ok){const c=j.error_code||j.error||'',m=j.msg||j.message||j.error_description||'';
    throw{code:c,msg:ERROS[c]||(/sending .*email/i.test(m)?'O Supabase não conseguiu enviar o e-mail. Confira o SMTP.':m||'Erro '+r.status+'. Tente de novo.')}}
  return j}

/* cada e-mail tem seus próprios dados neste aparelho */
function entrar(email,nome,lembrar){
  const dono=ALL.dono||(ALL.user&&ALL.user.email);
  if(dono&&dono!==email){
    try{localStorage.setItem(KEY+':'+dono,JSON.stringify(ALL))}catch(e){return toast('Sem espaço para trocar de conta. Faça um backup antes.')}
    let o;try{o=JSON.parse(localStorage.getItem(KEY+':'+email))}catch(e){}
    ALL=o&&o.sp?o:novoALL();D=esp().d;iaChat=[]}
  ALL.dono=email;ALL.user={nome:nome||(ALL.user&&ALL.user.email===email&&ALL.user.nome)||email.split('@')[0],email:email,lembrar:lembrar,nuvem:true};
  guardar(null);logado=true;pinOk=true;authModo=null;try{sessionStorage.setItem(KEY,'1')}catch(e){}
  save();view='inicio';render();
  if(!D.tx.length&&!D.contas[0].s0)form('Quanto você tem hoje?',[{k:'s',l:'Saldo atual na conta (R$)',t:'number'}],v=>{D.contas[0].s0=cent(+v.s||0);feito('Tudo pronto')},'Começar')}
const nomeDe=r=>r.user&&r.user.user_metadata&&r.user.user_metadata.nome;
function pedirCodigo(p){guardar(Object.assign({t:Date.now()},p));espera=Date.now()+60000;render()}

function vCodigo(){const rec=pend.tipo==='recovery';
  return'<div class="auth"><button class="redondo" data-a="codVoltar" aria-label="Voltar">'+ico(IC.left)+'</button><h1>'+(rec?'Nova senha':'Confira seu e-mail')+'</h1><p class="mut">Enviamos um código para <b>'+esc(pend.email)+'</b>. Veja também a caixa de spam.</p>'+
  '<form id="cod" novalidate><label class="fld"><span>Código</span><div class="inp"><input class="codigo" name="c" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="000000"></div></label>'+
  (rec?'<label class="fld"><span>Nova senha</span><div class="inp"><input name="s" type="password" autocomplete="new-password" placeholder="Mínimo 6 caracteres"><button type="button" data-a="verSenha" aria-label="Mostrar senha">'+ico(IC.eye)+'</button></div></label>':'')+
  '<p class="err" id="aerr" role="alert"></p><button class="big-btn roxo" type="submit">'+(rec?'Salvar senha e entrar':'Confirmar')+'</button></form><p class="foot"><button class="lk" data-a="reenviar">Reenviar código</button></p></div>'}

const localAuth=vAuth;
vAuth=function(){return pend?vCodigo():localAuth()};
auth=async function(f){
  const v=Object.fromEntries(new FormData(f)),novo=f.dataset.novo==='1',email=(v.email||'').trim().toLowerCase(),er=m=>{const e=$('#aerr');if(e)e.textContent=m},lembrar=!!v.lembrar;
  if(ocupado)return;
  if(!/^\S+@\S+\.\S+$/.test(email))return er('Informe um e-mail válido.');
  if(novo){if(!v.nome.trim())return er('Informe seu nome.');if(v.s1.length<6)return er('A senha precisa de ao menos 6 caracteres.');if(v.s1!==v.s2)return er('As senhas não são iguais.')}
  else if(!v.s1)return er('Informe sua senha.');
  ocupado=true;er('Aguarde…');
  try{
    if(novo){const r=await api('signup',{email:email,password:v.s1,data:{nome:v.nome.trim()}}),u=r.user||r;
      if(r.access_token)entrar(email,v.nome.trim(),lembrar);
      else if(u.identities&&!u.identities.length)er(ERROS.user_already_exists);
      else pedirCodigo({tipo:'email',email:email,nome:v.nome.trim(),lembrar:lembrar})}
    else{try{const r=await api('token?grant_type=password',{email:email,password:v.s1});entrar(email,nomeDe(r),lembrar)}
      catch(e){if(e.code!=='email_not_confirmed')throw e;await api('resend',{type:'signup',email:email});pedirCodigo({tipo:'email',email:email,lembrar:lembrar})}}
  }catch(e){er(e.msg||'Algo deu errado.')}
  ocupado=false};

document.addEventListener('submit',async e=>{if(e.target.id!=='cod')return;e.preventDefault();if(ocupado||!pend)return;
  const f=e.target,cod=f.c.value.replace(/\D/g,''),rec=pend.tipo==='recovery',er=m=>{const x=$('#aerr');if(x)x.textContent=m},p=pend;
  if(!token&&cod.length<6)return er('Digite o código completo.');
  if(rec&&f.s.value.length<6)return er('A senha precisa de ao menos 6 caracteres.');
  ocupado=true;er('Aguarde…');
  try{const r=token||await api('verify',{type:p.tipo,email:p.email,token:cod});
    if(rec){token=r;await api('user',{password:f.s.value},'PUT',r.access_token)}
    entrar(p.email,p.nome||nomeDe(r),p.lembrar!==false)}
  catch(x){er(x.msg||'Algo deu errado.')}
  ocupado=false});

async function recuperar(email){await api('recover',{email:email});pedirCodigo({tipo:'recovery',email:email,lembrar:true})}
Object.assign(A,{
  codVoltar:()=>{guardar(null);render()},
  reenviar:async()=>{const s=Math.ceil((espera-Date.now())/1000);if(s>0)return toast('Espere '+s+' s para reenviar');if(!pend)return;espera=Date.now()+60000;
    try{await(pend.tipo==='recovery'?api('recover',{email:pend.email}):api('resend',{type:'signup',email:pend.email}));toast('Código reenviado')}catch(e){toast(e.msg)}},
  esqueci:()=>{const i=$('#auth [name=email]'),ja=i?i.value.trim():'';
    form('Recuperar senha',[{k:'email',l:'Seu e-mail',t:'email',v:ja,r:1}],async v=>{const m=v.email.trim().toLowerCase();if(!/^\S+@\S+\.\S+$/.test(m))return'Informe um e-mail válido.';try{fechar();await recuperar(m)}catch(e){toast(e.msg)}},'Enviar código')},
  senha:()=>{const u=ALL.user;if(!u||!u.nuvem){ALL.semLogin=false;authModo='novo';return render()}
    confirmar('Vamos enviar um código para '+u.email+' para criar a nova senha.',async()=>{try{await api('recover',{email:u.email});A.sair();pedirCodigo({tipo:'recovery',email:u.email,lembrar:true})}catch(e){toast(e.msg)}},'Enviar código')},
  termos:()=>sheet('<h2>Termos e Privacidade</h2><p>Este app é uma ferramenta de organização pessoal. Não é um banco, não movimenta dinheiro e não dá consultoria financeira.</p><p>Nome, e-mail e senha são tratados pelo serviço de login (Supabase). Seus lançamentos ficam somente neste aparelho. Sem backup, eles se perdem se o navegador for limpo.</p><button class="btn full" data-a="fechar">Fechar</button>')
});

/* conta antiga, só local, precisa ser criada no servidor */
if(ALL.user&&!ALL.user.nuvem){ALL.dono=ALL.user.email;logado=false}
render();
})();
