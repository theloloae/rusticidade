// Conteúdo PROVISÓRIO. Aparece enquanto o banco não tem dados; depois tudo é editado pelo painel.

export const SITE_PADRAO = {
  nome_hostel: 'Rusticidade Hostel',
  carrossel_fotos: ['/img/hero-1.svg', '/img/hero-2.svg', '/img/hero-3.svg'],
  frases_destaque: [
    'Acolhimento de família, do jeito que você merece.',
    'Acorde com o cheiro de café fresco e o canto dos pássaros.',
    'Um cantinho simples e verde para descansar de verdade.',
  ],
  comodidades: ['Café da manhã caseiro', 'Cozinha compartilhada', 'Jardim e varanda', 'Wi-Fi grátis', 'Bicicletas grátis', 'Recepção acolhedora'],
  whatsapp: '',
}

export const DEMO_QUARTOS = [
  {
    id: 'demo-1', nome: 'Quarto 1 · Suíte Família', capacidade: 3, diaria: 280, ativo: true,
    descricao: 'Suíte ampla com cama de casal e cama de solteiro, ideal para famílias. Janela grande com vista para o jardim, banheiro privativo e muita luz natural durante o dia.',
    fotos: ['/img/quarto-1-a.svg', '/img/quarto-1-b.svg'],
    comodidades: ['Banheiro privativo', 'Ar-condicionado', 'Roupa de cama e toalhas', 'Vista para o jardim', 'Wi-Fi'],
  },
  {
    id: 'demo-2', nome: 'Quarto 2 · Casal Jardim', capacidade: 2, diaria: 220, ativo: true,
    descricao: 'Quarto aconchegante para duas pessoas, com cama de casal queen, escrivaninha e uma varanda pequena de frente para as árvores.',
    fotos: ['/img/quarto-2-a.svg', '/img/quarto-2-b.svg'],
    comodidades: ['Banheiro privativo', 'Varanda', 'Roupa de cama e toalhas', 'Wi-Fi'],
  },
  {
    id: 'demo-3', nome: 'Quarto 3 · Duplo Solteiro', capacidade: 2, diaria: 190, ativo: true,
    descricao: 'Duas camas de solteiro bem espaçadas, perfeito para amigos ou colegas de viagem. Armário amplo e cantinho de leitura.',
    fotos: ['/img/quarto-3-a.svg', '/img/quarto-3-b.svg'],
    comodidades: ['Banheiro compartilhado', 'Ventilador de teto', 'Armário com chave', 'Wi-Fi'],
  },
  {
    id: 'demo-4', nome: 'Quarto 4 · Compartilhado', capacidade: 4, diaria: 95, ativo: true,
    descricao: 'Quarto coletivo com quatro camas, tomada e luz de leitura individuais. A opção mais econômica para quem viaja em grupo.',
    fotos: ['/img/quarto-4-a.svg', '/img/quarto-4-b.svg'],
    comodidades: ['Banheiro compartilhado', 'Armário com chave', 'Tomada individual', 'Wi-Fi'],
  },
]

export const DIFERENCIAIS = [
  { icone: 'leaf', titulo: 'Natureza ao redor', texto: 'Jardim, árvores e silêncio a poucos passos do quarto. Ideal para desacelerar.' },
  { icone: 'coffee', titulo: 'Café da manhã caseiro', texto: 'Pães, bolos e frutas da estação, preparados todo dia pela nossa família.' },
  { icone: 'heart', titulo: 'Atendimento de casa', texto: 'Você é recebido pelos donos, com dicas sinceras do que fazer na região.' },
  { icone: 'wifi', titulo: 'Wi-Fi em todo o espaço', texto: 'Internet estável nos quartos e nas áreas comuns, para trabalhar com calma.' },
  { icone: 'bike', titulo: 'Bicicletas grátis', texto: 'Empréstimo de bicicletas para explorar trilhas e o centro da cidade.' },
  { icone: 'shield', titulo: 'Seguro e tranquilo', texto: 'Armários com chave, recepção atenta e regras de silêncio respeitadas.' },
]

export const AREAS = [
  { img: '/img/area-cozinha.svg', titulo: 'Cozinha compartilhada', texto: 'Equipada para você cozinhar, com mesa grande para dividir uma refeição.' },
  { img: '/img/area-jardim.svg', titulo: 'Jardim e rede', texto: 'Um espaço verde com redes, flores e sombra para ler ou conversar.' },
  { img: '/img/area-varanda.svg', titulo: 'Varanda ao pôr do sol', texto: 'O melhor lugar da casa para fechar o dia com um café ou uma conversa.' },
]

export const ARREDORES = [
  { icone: 'map', titulo: 'Centro histórico', texto: 'A 5 minutos de bicicleta: cafés, feira e artesanato.' },
  { icone: 'sun', titulo: 'Trilha do mirante', texto: 'Caminhada leve de 40 minutos com vista panorâmica.' },
  { icone: 'leaf', titulo: 'Cachoeira da Mata', texto: 'A 20 minutos de carro, com poços para banho.' },
  { icone: 'coffee', titulo: 'Mercado e padaria', texto: 'A duas quadras, para as compras do dia.' },
]

export const DEPOIMENTOS = [
  { nome: 'Mariana S.', origem: 'São Paulo', nota: 5, texto: 'Parece que a gente foi visitar a casa de parentes. O café da manhã é um show e o quarto estava impecável.' },
  { nome: 'Rafael e Luísa', origem: 'Belo Horizonte', nota: 5, texto: 'Silêncio, jardim lindo e uma família que faz questão de nos receber bem. Voltaremos com certeza.' },
  { nome: 'Camila T.', origem: 'Curitiba', nota: 5, texto: 'Viajei sozinha e me senti muito segura. A varanda no fim da tarde é inesquecível.' },
]

export const FAQ = [
  { p: 'Qual o horário de check-in e check-out?', r: 'O check-in é a partir das 14h e o check-out vai até as 11h. Se precisar de outro horário, fale com a gente pelo WhatsApp.' },
  { p: 'O café da manhã está incluso?', r: 'Sim. Servimos café da manhã caseiro todos os dias, das 7h às 10h, para todos os hóspedes.' },
  { p: 'Como posso pagar a reserva?', r: 'Pelo site, com Pix, cartão de crédito, cartão de débito ou boleto. O Pix confirma a reserva na hora.' },
  { p: 'Posso cancelar ou alterar as datas?', r: 'Sim, entrando em contato com antecedência. As condições estão nos Termos de Uso.' },
  { p: 'Aceitam animais de estimação?', r: 'Aceitamos pets de pequeno porte, mediante aviso prévio. Consulte-nos antes de reservar.' },
]

export const REGRAS = [
  'Check-in a partir das 14h e check-out até as 11h.',
  'Silêncio das 22h às 7h, para o descanso de todos.',
  'Não é permitido fumar dentro dos quartos e áreas internas.',
  'Visitas externas apenas com autorização da recepção.',
  'Cuide das áreas comuns: deixe a cozinha limpa depois de usar.',
]
