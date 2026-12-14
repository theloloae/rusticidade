-- =====================================================================
-- Rusticidade Hostel - conteúdo PROVISÓRIO de demonstração
-- Cria 4 quartos de exemplo e preenche a página inicial para você ver o site completo.
-- Só insere se ainda não existir nenhum quarto (pode rodar de novo sem duplicar).
-- Depois, troque tudo pelo painel (abas Quartos e Site).
-- =====================================================================

insert into public.quartos (nome, descricao, capacidade, diaria, fotos, comodidades)
select v.nome, v.descricao, v.capacidade, v.diaria, v.fotos, v.comodidades
from (values
  ('Quarto 1 · Suíte Família',
   'Suíte ampla com cama de casal e cama de solteiro, ideal para famílias. Janela grande com vista para o jardim, banheiro privativo e muita luz natural durante o dia.',
   3, 280.00,
   array['/img/quarto-1-a.svg','/img/quarto-1-b.svg'],
   array['Banheiro privativo','Ar-condicionado','Roupa de cama e toalhas','Vista para o jardim','Wi-Fi']),
  ('Quarto 2 · Casal Jardim',
   'Quarto aconchegante para duas pessoas, com cama de casal queen, escrivaninha e uma varanda pequena de frente para as árvores.',
   2, 220.00,
   array['/img/quarto-2-a.svg','/img/quarto-2-b.svg'],
   array['Banheiro privativo','Varanda','Roupa de cama e toalhas','Wi-Fi']),
  ('Quarto 3 · Duplo Solteiro',
   'Duas camas de solteiro bem espaçadas, perfeito para amigos ou colegas de viagem. Armário amplo e cantinho de leitura.',
   2, 190.00,
   array['/img/quarto-3-a.svg','/img/quarto-3-b.svg'],
   array['Banheiro compartilhado','Ventilador de teto','Armário com chave','Wi-Fi']),
  ('Quarto 4 · Compartilhado',
   'Quarto coletivo com quatro camas, tomada e luz de leitura individuais. A opção mais econômica para quem viaja em grupo.',
   4, 95.00,
   array['/img/quarto-4-a.svg','/img/quarto-4-b.svg'],
   array['Banheiro compartilhado','Armário com chave','Tomada individual','Wi-Fi'])
) as v(nome, descricao, capacidade, diaria, fotos, comodidades)
where not exists (select 1 from public.quartos);

update public.configuracoes_site
   set carrossel_fotos = array['/img/hero-1.svg','/img/hero-2.svg','/img/hero-3.svg'],
       frases_destaque = array[
         'Acolhimento de família, do jeito que você merece.',
         'Acorde com o cheiro de café fresco e o canto dos pássaros.',
         'Um cantinho simples e verde para descansar de verdade.'],
       comodidades = array['Café da manhã caseiro','Cozinha compartilhada','Jardim e varanda','Wi-Fi grátis','Bicicletas grátis','Recepção acolhedora']
 where id = 1 and carrossel_fotos = '{}';
