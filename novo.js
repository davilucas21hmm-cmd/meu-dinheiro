/* ===== novo.js: entrada, pagar, saúde financeira, simulador e ajuda ===== */
'use strict';
Object.assign(IC,{user:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c1-4 4-6 8-6s7 2 8 6',help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9.5 9.5a2.5 2.5 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 17h.01',menu:'M4 7h16M4 12h16M4 17h16',bill:'M5 7v10M8 7v10M12 7v10M15 7v10M19 7v10',calc:'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',heart:'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',updown:'M8 19V5M4 9l4-4 4 4M16 5v14M12 15l4 4 4-4',mail:'M4 6h16v12H4zM4 7l8 6 8-6'});
const LOGO='<div class="logo"><svg viewBox="0 0 48 48"><path d="M10 33l9-10 7 6 12-14M29 15h9v9" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
function vEntrada(){const tem=!!ALL.user&&!window.NUVEM_ON;
  return'<div class="welcome"><div class="hero">'+LOGO+'<h1>Seu dinheiro,<br>no seu controle</h1><p>Organize contas, cartões e sonhos em um só lugar.</p></div>'+
  '<button class="big-btn white" data-a="emBreve" data-n="Apple"><img class="marca" src="apple.png" alt="" onerror="this.remove()">Continuar com Apple</button><button class="big-btn white" data-a="emBreve" data-n="Google"><img class="marca" src="google.png" alt="" onerror="this.remove()">Continuar com Google</button>'+
  '<button class="big-btn roxo" data-a="authModo" data-m="'+(tem?'entrar':'novo')+'">'+ico(IC.mail)+'Continuar com E-mail</button>'+
  (tem?'':'<button class="lk entrar" data-a="authModo" data-m="entrar">Entrar</button>')+(ALL.user?'':'<button class="lk sem" data-a="semLogin">Usar sem conta</button>')+
  '<p class="termos">Ao continuar você concorda com os <button class="lk" data-a="termos">Termos de Uso e Privacidade</button>.</p></div>'}

const acao=(a,icone,nome,extra,badge)=>'<button data-a="'+a+'" '+(extra||'')+'><i>'+ico(IC[icone])+(badge?'<em>'+badge+'</em>':'')+'</i><span>'+nome+'</span></button>';
function pendentes(){const L=D.tx.filter(x=>x.t==='d'&&!x.pg).map(x=>({d:x.d,n:x.desc,v:x.v,attr:'data-a="pagarTx" data-i="'+x.id+'"'}));
  D.cards.forEach(c=>fatList(c).forEach(f=>{if(!f.pago&&dif(f.dt.venc,hoje())<=30)L.push({d:f.dt.venc,n:'Fatura '+c.nome,v:cent(f.it.filter(x=>!x.pg).reduce((s,x)=>s+x.v,0)),attr:'data-a="pagarFat" data-i="'+c.id+'" data-k="'+f.k+'"'})}));
  return L.sort((a,b)=>a.d.localeCompare(b.d))}
const voltarIni='<button class="redondo" data-a="nav" data-v="inicio" aria-label="Voltar">'+ico(IC.left)+'</button>';
function vPagar(){const L=pendentes(),tot=L.reduce((s,x)=>s+x.v,0);
  return voltarIni+'<h1 class="titulo">Pagar</h1><p class="mut">A pagar: <b class="num">'+brl(tot)+'</b></p><div class="cd">'+(L.length?L.map(x=>{const n=dif(x.d,hoje());return'<div class="row"><div class="t"><b>'+esc(x.n)+'</b><small class="'+(n<0?'r':'')+'">'+(n<0?'Venceu em ':'Vence em ')+dbr(x.d)+'</small></div><b class="num">'+brl(x.v)+'</b><button class="btn sm p" '+x.attr+'>Pagar</button></div>'}).join(''):esvazio(ico(IC.bill),'Nada a pagar. Tudo em dia.'))+'</div><p class="mut">O pagamento aqui só registra no app. Ele não movimenta dinheiro no seu banco.</p>'}

/* nota de 0 a 100 calculada com regras fixas; não é score de crédito */
function saude(){if(!D.tx.length)return null;const k=hoje().slice(0,7);let rec=0,gas=0;
  for(let i=0;i<3;i++){const x=mCalc(mAdd(k,-i));rec+=x.rec+x.recP;gas+=x.dsp+x.dspP}
  const sobra=rec?Math.max(0,(rec-gas)/rec):0,atras=pendentes().filter(x=>x.d<hoje()).length,meses=gas?reserv()/(gas/3):0;
  const itens=[['Sobra no fim do mês',Math.round(Math.min(1,sobra/.2)*40),40,'Meta: guardar 20% da renda. Hoje: '+Math.round(sobra*100)+'%.'],
    ['Contas em dia',Math.max(0,30-atras*10),30,atras?atras+' conta(s) atrasada(s).':'Nenhuma conta atrasada.'],
    ['Dinheiro guardado',Math.round(Math.min(1,meses/6)*20),20,'Cobre '+meses.toFixed(1).replace('.',',')+' mês(es) de gastos. Meta: 6.'],
    ['Planejamento do mês',Object.keys(D.orc[k]||{}).length?10:0,10,'Defina limites por categoria.']];
  return{n:itens.reduce((s,x)=>s+x[1],0),itens:itens}}
function vSaude(){const s=saude();if(!s)return voltarIni+'<h1 class="titulo">Saúde financeira</h1><div class="cd">'+esvazio(ico(IC.heart),'Registre lançamentos para calcular sua nota.')+'</div>';
  return voltarIni+'<h1 class="titulo">Saúde financeira</h1><div class="cd nota"><b>'+s.n+'</b><span>de 100 · '+(s.n>=75?'Ótima':s.n>=50?'Boa, dá para melhorar':'Precisa de atenção')+'</span></div><div class="cd">'+s.itens.map(x=>'<div class="row" style="display:block"><div style="display:flex;justify-content:space-between"><b>'+x[0]+'</b><span>'+x[1]+'/'+x[2]+'</span></div><small class="mut">'+x[3]+'</small><div class="bar"><i data-w="'+x[1]/x[2]*100+'"></i></div></div>').join('')+'</div><p class="mut">Calculada só com seus registros. Não é um score de crédito.</p>'}

let sim={v:10000,j:2,n:24};
function parcela(v,j,n){const i=j/100;return i?v*i/(1-Math.pow(1+i,-n)):v/n}
function simRes(){const p=parcela(sim.v,sim.j,sim.n);if(!(sim.v>0&&sim.j>=0&&sim.n>=1&&isFinite(p)))return'<p class="mut">Preencha os três campos.</p>';
  const renda=mCalc(hoje().slice(0,7)),r=renda.rec+renda.recP;
  return'<small class="mut">Parcela estimada</small><div class="grande num">'+brl(p)+'</div><div class="kp"><div><span>Total pago</span><b class="num">'+brl(p*sim.n)+'</b></div><div><span>Só de juros</span><b class="num w">'+brl(p*sim.n-sim.v)+'</b></div></div>'+(r?'<p class="mut">A parcela leva '+Math.round(p/r*100)+'% das receitas deste mês.</p>':'')}
function vSimular(){const c=(k,l)=>'<label class="fld"><span>'+l+'</span><input type="number" inputmode="decimal" data-sim="'+k+'" value="'+sim[k]+'"></label>';
  return voltarIni+'<h1 class="titulo">Simular empréstimo</h1><div class="cd">'+c('v','Valor (R$)')+c('j','Juros ao mês (%)')+c('n','Número de parcelas')+'</div><div class="cd" id="simres">'+simRes()+'</div><p class="mut">Tabela Price, sem tarifas, seguro ou IOF. Compare com o CET que o banco informar.</p>'}
document.addEventListener('input',e=>{const k=e.target.dataset.sim;if(k){sim[k]=+e.target.value;$('#simres').innerHTML=simRes()}});

function vAjuda(){const q=[['Como registro um gasto?','Toque no + da barra de baixo e escolha Despesa.'],['Como funciona a fatura?','Compras no dia do fechamento ou depois vão para a fatura seguinte.'],['O app acessa meu banco?','Não. Tudo é registrado por você.'],['Onde ficam meus dados?','Neste aparelho. Faça backup em Perfil.'],['Como troco de celular?','Gere o backup, envie o arquivo para o outro aparelho e toque em Restaurar.']];
  return voltarIni+'<h1 class="titulo">Ajuda</h1><div class="cd">'+q.map(x=>'<details><summary>'+x[0]+'</summary><p class="mut">'+x[1]+'</p></details>').join('')+'</div>'}
