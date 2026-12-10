# LLSTORE JF — Loja Virtual + Painel Admin (Supabase)

Guia passo a passo para configurar o banco de dados, criar seu usuário administrador, cadastrar os primeiros produtos e colocar a loja no ar na Vercel.

---

## Passo 1: Criar o projeto no Supabase (gratuito)

1. Acesse [https://supabase.com](https://supabase.com) e clique em **Start your project** (entre com sua conta GitHub ou Google).
2. Clique em **New Project**.
3. Escolha a organização, dê um nome ao projeto (ex.: `llstore-jf`), crie uma **Database Password** (anote em algum lugar seguro) e escolha a região mais próxima (ex.: **South America (São Paulo)**).
4. Clique em **Create new project** e aguarde cerca de 1 minuto até o projeto ficar pronto.

---

## Passo 2: Criar a tabela, regras de segurança e pasta de fotos

1. No menu lateral esquerdo do Supabase, clique em **SQL Editor** (ícone de terminal `>_`).
2. Clique em **New query**.
3. Abra o arquivo `supabase/schema.sql` deste projeto, copie **todo o conteúdo** e cole no editor do Supabase.
4. Clique no botão **Run** (canto inferior direito).
5. Deve aparecer **Success. No rows returned**. Isso já cria:
   - A tabela `products`
   - As permissões de segurança (visitantes só leem; apenas o admin logado cria, edita e apaga)
   - O bucket público de imagens chamado `products`

---

## Passo 3: Criar o usuário Admin (seu login)

Como a loja não tem cadastro público por segurança, você cria seu usuário diretamente no painel do Supabase:

1. No menu lateral esquerdo do Supabase, clique em **Authentication**.
2. Clique em **Users** e depois no botão **Add user** → **Create new user**.
3. Preencha seu **Email** e uma **Password** forte.
4. Deixe marcada a opção **Auto Confirm User** e clique em **Create user**.

Esse será o e-mail e a senha que você usará para acessar `/admin` na sua loja.

---

## Passo 4: Copiar as chaves do Supabase para o `.env`

1. No Supabase, clique em **Project Settings** (ícone de engrenagem no final do menu esquerdo) → **API** (ou **Data API** / **API Keys**).
2. Copie dois valores:
   - **Project URL** (começa com `https://...supabase.co`)
   - **anon public** key (chave pública — **nunca** use a `service_role` key no front-end)
3. Na raiz deste projeto, duplique o arquivo `.env.example` com o nome `.env` e preencha:

```env
NEXT_PUBLIC_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="SUA-CHAVE-ANON-PUBLICA"
```

---

## Passo 5: Rodar o projeto localmente

```bash
npm install
npm run dev
```

Abra no navegador:
- **Loja:** `http://localhost:3000`
- **Painel Admin:** `http://localhost:3000/admin` (faça login com o e-mail e senha criados no Passo 3)

### Dicas de uso no Painel Admin (inclusive pelo celular)
- **Novo Produto:** envie várias fotos de uma vez, escolha qual é a capa, reordene, marque os tamanhos disponíveis (P, M, G, GG, XG ou 38–44) e clique em **Salvar Produto**.
- **Adicionar vários:** envie várias fotos da galeria de uma vez; cada foto vira um rascunho na mesma tela para você só digitar nome, preço e categoria e salvar tudo junto.
- **Destaque na home:** marque essa opção para a foto de capa do produto aparecer automaticamente no carrossel do topo da página inicial.
- **Em estoque:** use o interruptor rápido na lista para marcar um item como **ESGOTADO** sem precisar apagar o produto.

---

## Passo 6: Publicar na Vercel

1. Suba o código para um repositório no seu GitHub (lembre-se de **não** enviar o arquivo `.env` — ele já está no `.gitignore`).
2. Acesse [https://vercel.com](https://vercel.com), clique em **Add New... → Project** e selecione o repositório da loja.
3. Em **Environment Variables**, adicione exatamente as mesmas duas variáveis:
   - `NEXT_PUBLIC_SUPABASE_URL` → cole a URL do seu Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → cole a chave `anon public`
4. Clique em **Deploy** e aguarde a publicação concluir!
