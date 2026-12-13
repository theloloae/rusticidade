# Rusticidade

Plataforma online do hostel da família: site público com busca de quartos por data, reserva com pagamento (Pix, cartão, boleto) e painel administrativo.

**Stack:** React + Vite (Vercel) · Supabase (banco, login, fotos, Edge Functions) · Mercado Pago (pagamentos)

## Como colocar no ar (nesta ordem)

### 1. Banco de dados
No Supabase, abra **SQL Editor**, cole o conteúdo de `supabase/schema.sql` e execute.
Depois cadastre quem da família será administrador (um comando por pessoa, no mesmo SQL Editor):

```sql
insert into public.admin_autorizacoes (cpf, nome, codigo_hash)
values ('00000000000', 'Nome da pessoa', crypt('UM-CODIGO-SECRETO', gen_salt('bf')));
```

Em **Authentication > Providers > Email**, decida se quer exigir confirmação de e-mail (mais seguro) ou não (mais simples).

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
Abra `/admin/entrar`, escolha **Criar conta de administrador** e informe e-mail, senha, o CPF cadastrado no passo 1 e o código secreto.
No painel: cadastre os quartos (aba **Quartos**) e edite fotos, frases e WhatsApp (aba **Site**).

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
