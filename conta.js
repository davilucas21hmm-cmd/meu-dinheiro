/* Contas (usuário + senha) e dados na nuvem com Firebase.
   COLE AQUI a configuração do SEU projeto (Console do Firebase > Configurações do projeto > Seus apps). */
const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  appId: ""
};

const Conta = (function () {
  const ATIVO = !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
  const SESSAO = 'estoque_sessao';
  const V = '12.15.0';
  let sessao = null;
  try { sessao = JSON.parse(localStorage.getItem(SESSAO) || 'null'); } catch (e) {}

  /* Cada conta tem suas próprias chaves no aparelho */
  const chave = k => ATIVO && sessao ? sessao.uid + ':' + k : k;
  const store = {
    getItem: k => localStorage.getItem(chave(k)),
    setItem: (k, v) => localStorage.setItem(chave(k), v),
    removeItem: k => localStorage.removeItem(chave(k))
  };

  let carregando = null;
  function script(src) {
    return new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = src; s.crossOrigin = 'anonymous'; s.onload = ok;
      s.onerror = () => { s.remove(); erro(new Error('sem-rede')); };
      document.head.appendChild(s);
    });
  }
  function firebasePronto() {
    if (!carregando) {
      const base = 'https://www.gstatic.com/firebasejs/' + V + '/firebase-';
      carregando = script(base + 'app-compat.js')
        .then(() => Promise.all([script(base + 'auth-compat.js'), script(base + 'firestore-compat.js')]))
        .then(() => { if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG); return firebase; })
        .catch(e => { carregando = null; throw e; });
    }
    return carregando;
  }

  const usuarioAtual = () => new Promise(ok => {
    const parar = firebase.auth().onAuthStateChanged(u => { parar(); ok(u); });
  });
  /* O Firebase pede um e-mail; criamos um interno a partir do usuário. Nada é enviado. */
  const emailDe = u => u + '@' + FIREBASE_CONFIG.projectId + '.firebaseapp.com';
  function guardar(u, usuario) {
    sessao = { uid: u.uid, usuario: usuario };
    localStorage.setItem(SESSAO, JSON.stringify(sessao));
  }
  async function entrar(usuario, senha, criar) {
    await firebasePronto();
    const a = firebase.auth();
    const r = await a[criar ? 'createUserWithEmailAndPassword' : 'signInWithEmailAndPassword'](emailDe(usuario), senha);
    guardar(r.user, usuario);
  }
  const irLogin = () => { localStorage.removeItem(SESSAO); location.replace('login.html'); };

  /* ---------- sincronização ---------- */
  let app = null, fila = Promise.resolve(), timer = null, mudancas = 0;
  const pend = () => !!store.getItem('nuvem_pend');
  const rev = () => store.getItem('nuvem_rev') || '';
  const naFila = fn => (fila = fila.then(fn).catch(e => {
    console.warn(e);
    app.status(e && e.code === 'permission-denied'
      ? 'Sem permissão na nuvem: confira as regras do Firestore.'
      : 'Sem conexão com a nuvem: os dados ficam no aparelho e sobem depois.');
  }));
  const ref = id => firebase.firestore().collection('users').doc(sessao.uid).collection('dados').doc(id);

  /* Texto só em ASCII, para dividir em partes de tamanho seguro (limite de 1 MB por documento) */
  const ascii = s => s.replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  const partes = s => s.match(/[\s\S]{1,800000}/g) || [];

  async function enviar() {
    if (!pend()) return;
    const antes = mudancas, lista = partes(ascii(app.pegar())), base = rev();
    const nova = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try {
      await firebase.firestore().runTransaction(async t => {
        const m = await t.get(ref('meta'));
        if (m.exists && m.data().rev !== base) throw new Error('conflito');
        lista.forEach((p, i) => t.set(ref('p' + i), { t: p }));
        for (let i = lista.length; m.exists && i < m.data().n; i++) t.delete(ref('p' + i));
        t.set(ref('meta'), { rev: nova, n: lista.length, usuario: sessao.usuario });
      });
    } catch (e) {
      if (e.message === 'conflito') { sincronizar(); return; }
      throw e;
    }
    store.setItem('nuvem_rev', nova);
    if (antes === mudancas) { store.removeItem('nuvem_pend'); app.status('Salvo na sua conta.'); }
    else agendar();
  }

  async function baixar() {
    let texto = '', r = '';
    await firebase.firestore().runTransaction(async t => {
      const m = await t.get(ref('meta'));
      const docs = [];
      for (let i = 0; i < m.data().n; i++) docs.push(await t.get(ref('p' + i)));
      texto = docs.map(d => d.data().t).join(''); r = m.data().rev;
    });
    return { dados: JSON.parse(texto), rev: r };
  }

  async function puxar() {
    const m = await ref('meta').get({ source: 'server' });
    if (!m.exists) {
      if (!app.vazio()) { store.setItem('nuvem_pend', '1'); await enviar(); }
      else app.contaNova();
      return;
    }
    if (m.data().rev === rev()) { await enviar(); return; }
    if (app.ocupado()) return; /* não troca os dados com um formulário aberto */
    const mudouAqui = mudancas, c = await baixar();
    const usarNuvem = () => {
      app.aplicar(c.dados);
      store.setItem('nuvem_rev', c.rev); store.removeItem('nuvem_pend');
      app.status('Dados da sua conta carregados.');
    };
    if (!pend() && mudouAqui === mudancas) { usarNuvem(); return; }
    app.perguntar(usarNuvem, () => { store.setItem('nuvem_rev', c.rev); agendar(); });
  }

  const sincronizar = () => naFila(puxar);
  function agendar() {
    clearTimeout(timer);
    timer = setTimeout(() => naFila(enviar), 1500);
  }
  function mudou() {
    if (!app) return;
    mudancas++; store.setItem('nuvem_pend', '1'); agendar();
  }

  let ligado = false;
  async function conectar() {
    try { await firebasePronto(); }
    catch (e) { app.status('Sem internet: usando os dados salvos no aparelho.'); return; }
    const u = await usuarioAtual();
    if (!u || u.uid !== sessao.uid) { irLogin(); return; }
    ligado = true; sincronizar();
  }
  function iniciar(opcoes) {
    if (!ATIVO || !sessao) return;
    app = opcoes;
    const voltar = () => ligado ? sincronizar() : conectar();
    addEventListener('online', voltar);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') voltar(); });
    conectar();
  }

  async function sair(confirmar) {
    try { await firebasePronto(); }
    catch (e) { confirmar('Para sair da conta é preciso estar com internet.', null, true); return; }
    const fim = async () => { await firebase.auth().signOut(); irLogin(); };
    clearTimeout(timer);
    await Promise.race([naFila(enviar), new Promise(ok => setTimeout(ok, 5000))]);
    if (pend()) confirmar('Há alterações que ainda não subiram para a nuvem. Elas ficam guardadas neste aparelho e sobem no próximo login. Sair mesmo assim?', fim);
    else await fim();
  }

  if (ATIVO && !sessao && !/login\.html$/.test(location.pathname)) location.replace('login.html');

  return { ATIVO, store, iniciar, mudou, entrar, sair, firebasePronto, usuarioAtual, guardar, irLogin,
           usuario: ATIVO && sessao ? sessao.usuario : '' };
})();
