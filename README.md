# Rusticidade

Plataforma online do hostel da família: site público com busca de quartos por data, reserva com pagamento (Pix, cartão, boleto) e painel administrativo.

**Stack:** React + Vite (Vercel) · Supabase (banco, login, fotos, Edge Functions) · Mercado Pago (pagamentos)

## Como colocar no ar (nesta ordem)

### 1. Banco de dados
No Supabase, abra **SQL Editor**, cole o conteúdo de `supabase/schema.sql` e execute.
Depois cadastre o primeiro administrador (e-mail autorizado + código de acesso). **Não salve o código nem a senha em arquivos do repositório** (ele é público):

```sql
insert into public.admin_autorizacoes (email, nome) values ('seu-email@exemplo.com', 'Seu nome');
insert into public.admin_config (id, codigo_hash) values (1, crypt('SEU-CODIGO', gen_salt('bf')))
  on conflict (id) do update set codigo_hash = excluded.codigo_hash;
```

Opcional, para ver o site com quartos de exemplo: rode também `supabase/seed-demo.sql`.

Em **Authentication > URL Configuration**, coloque o endereço do site em *Site URL* e adicione `/redefinir-senha` e `/admin/entrar` em *Redirect URLs* (usados na recuperação de senha e confirmação de e-mail).
Em **Authentication > Providers > Email**, decida se quer exigir confirmação de e-mail (mais seguro) ou não (mais simples). Mantenha ligada.

### 2. Pagamentos (Mercado Pago)
1. Crie uma aplicação em mercadopago.com.br/developers e copie a **Public Key** e o **Access Token**.
2. Em **Webhooks** da aplicação, cadastre a URL `https://SEU-PROJETO.supabase.co/functions/v1/webhook-pagamento` com o evento **Pagamentos**, e copie a **assinatura secreta**.
3. Com o [Supabase CLI](https://supabase.com/docs/guides/cli) logado e ligado ao projeto:
   ```bash
   supabase secrets set MP_ACCESS_TOKEN=... MP_WEBHOOK_SECRET=...
   supabase functions deploy criar-pagamento
   supabase functions deploy webhook-pagamento
   ```
   Comece com as credenciais de **teste** do Mercado Pago e só troque pelas de produção quando tudo funcionar.

### 3. Site (Vercel)
Em **Settings > Environment Variables** do projeto na Vercel, cadastre (são chaves públicas):

| Variável | Onde achar |
|---|---|
| `VITE_SUPABASE_URL` | Supabase > Project Settings > API |
| `VITE_SUPABASE_ANON_KEY` | Supabase > Project Settings > API (anon / publishable) |
| `VITE_MP_PUBLIC_KEY` | Mercado Pago > Credenciais (Public Key) |

Faça um novo deploy depois de salvar as variáveis.

### 4. Primeiro acesso do administrador
1. Abra `/admin/entrar` > **Criar conta** com o e-mail autorizado no passo 1 (confirme o e-mail, se pedido).
2. Entre com e-mail e senha e digite o **código de acesso**.
3. No painel: **Quartos e preços** (cadastrar, fotos, subir/baixar preços), **Calendário**, **Hospedagens**, **Site** e **Contas e código** (trocar o código quando quiser, autorizar outros administradores, trocar a própria senha).

## Rodar no computador
```bash
cp .env.example .env.local   # preencha as 3 variáveis
npm install
npm run dev
```

## Estrutura
- `supabase/schema.sql` tabelas, regras de segurança (RLS), funções e storage
- `supabase/functions/` criação do pagamento e webhook do Mercado Pago
- `src/` telas React (público, hóspede, painel da família) e acessibilidade
