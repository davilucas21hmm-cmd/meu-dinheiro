# Meu Dinheiro

## 1. Colocar no ar (GitHub Pages)
1. Extraia o zip. Em github.com crie um repositório **público** chamado `meu-dinheiro`.
2. Add file > Upload files: envie os arquivos de dentro da pasta (o `index.html` precisa ficar na raiz). Commit changes.
3. Settings > Pages > Source: Deploy from a branch > `main` / `(root)` > Save.
4. Aguarde até 10 minutos e abra `https://SEU-USUARIO.github.io/meu-dinheiro/`.

## 2. Login com código por e-mail
1. supabase.com > New project (plano Free).
2. brevo.com > conta grátis > Senders: adicione e verifique seu e-mail; SMTP & API > SMTP: gere uma SMTP key.
3. Supabase > Authentication > Emails > SMTP Settings: ligue Custom SMTP.
   Host `smtp-relay.brevo.com`, porta `587`, usuário = SMTP login da Brevo, senha = SMTP key, remetente = o e-mail verificado, nome = Meu Dinheiro.
4. Authentication > Emails > Templates: em **Confirm sign up** e **Reset password**, troque o corpo por:
   `<h2>Seu código: {{ .Token }}</h2><p>Digite no app Meu Dinheiro.</p>`
5. Authentication > Sign In / Providers > Email: deixe **Confirm email** ligado.
6. Copie a Project URL e a publishable key (botão Connect ou Settings > API Keys) para `config.js`
   (dá para editar no próprio GitHub, no ícone de lápis).

Nunca coloque no código a secret/service_role key nem a SMTP key.

## 3. Instalar no celular
- iPhone (Safari): Compartilhar > Adicionar à Tela de Início.
- Android (Chrome): menu ⋮ > Adicionar à tela inicial / Instalar app.
Crie a conta já pelo ícone instalado (no iPhone ele guarda os dados separado do Safari).

## Ícones do Google e da Apple
Baixe os oficiais nas páginas de marca (Google Identity: "Sign in with Google branding guidelines"; Apple: "Sign in with Apple" em Design Resources), salve como `google.png` e `apple.png` nesta pasta e eles aparecem nos botões.

## Arquivos
config.js (chaves públicas) · nuvem.js (login online) · core.js (dados e cálculos) · views.js e modules.js (telas) · app.js (ações e login) · style.css · index.html · sw.js e manifest (PWA)

## Limites
- Os lançamentos ficam só no aparelho, sem sincronização. Faça backup em Configurações.
- O login e o PIN bloqueiam a tela, mas não criptografam os dados.
- Login com Google/Apple ainda não está ativo. O código por e-mail e a recuperação de senha funcionam com o Supabase configurado.
- Notificações aparecem apenas ao abrir o app (e não em todos os celulares).
