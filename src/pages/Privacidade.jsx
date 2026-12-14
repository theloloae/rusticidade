import { Link } from 'react-router-dom'
import Documento from '../components/Documento.jsx'

const secoes = [
  { id: 'quem', titulo: 'Quem somos' },
  { id: 'dados', titulo: 'Quais dados coletamos' },
  { id: 'finalidade', titulo: 'Para que usamos' },
  { id: 'compartilhamento', titulo: 'Com quem compartilhamos' },
  { id: 'seguranca', titulo: 'Segurança e armazenamento' },
  { id: 'direitos', titulo: 'Seus direitos' },
  { id: 'cookies', titulo: 'Armazenamento no navegador' },
  { id: 'criancas', titulo: 'Crianças e adolescentes' },
  { id: 'contato', titulo: 'Fale com a gente' },
]

export default function Privacidade() {
  return (
    <Documento titulo="Política de Privacidade" atualizado="13 de dezembro de 2026" secoes={secoes}>
      <p>Esta política explica, em linguagem simples, como tratamos os seus dados pessoais, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). Ela complementa os <Link to="/termos">Termos de Uso</Link>.</p>
      <section id="quem">
        <h2>1. Quem somos</h2>
        <p>O responsável pelo tratamento dos dados (controlador) é o hostel Rusticidade, administrado por uma família. <em>(Preencha: razão social, CNPJ e endereço.)</em></p>
      </section>
      <section id="dados">
        <h2>2. Quais dados coletamos</h2>
        <ul>
          <li><strong>Cadastro:</strong> nome completo, CPF, e-mail, WhatsApp e senha (guardada de forma criptografada, nunca em texto aberto).</li>
          <li><strong>Reservas:</strong> quarto, datas, número de hóspedes, valor e forma de pagamento.</li>
          <li><strong>Pagamento:</strong> processado pelo Mercado Pago. Nós não vemos nem guardamos o número completo do cartão; guardamos apenas o identificador da transação e o status.</li>
          <li><strong>Técnicos:</strong> dados básicos de acesso (como endereço IP e tipo de navegador), gerados automaticamente pelos serviços de hospedagem do site.</li>
        </ul>
      </section>
      <section id="finalidade">
        <h2>3. Para que usamos</h2>
        <ul>
          <li>Criar sua conta e identificar você nas reservas (execução de contrato).</li>
          <li>Processar pagamentos e emitir comprovantes (execução de contrato).</li>
          <li>Entrar em contato sobre a sua reserva, por e-mail ou WhatsApp (execução de contrato).</li>
          <li>Prevenir fraudes e garantir a segurança do site (legítimo interesse).</li>
          <li>Cumprir obrigações legais e fiscais (obrigação legal).</li>
        </ul>
        <p>Não vendemos seus dados e não os usamos para publicidade de terceiros.</p>
      </section>
      <section id="compartilhamento">
        <h2>4. Com quem compartilhamos</h2>
        <p>Compartilhamos dados apenas com prestadores necessários ao funcionamento do serviço, que seguem regras de proteção de dados: <strong>Mercado Pago</strong> (pagamentos), <strong>Supabase</strong> (banco de dados e login) e <strong>Vercel</strong> (hospedagem do site). Também podemos compartilhar dados quando a lei ou uma autoridade exigir.</p>
      </section>
      <section id="seguranca">
        <h2>5. Segurança e armazenamento</h2>
        <p>Usamos conexão segura (HTTPS), controle de acesso por perfil e regras de segurança no banco de dados: cada hóspede enxerga apenas as próprias reservas. Guardamos os dados enquanto sua conta existir e pelo prazo necessário para cumprir obrigações legais e fiscais; depois, eles são excluídos ou anonimizados.</p>
      </section>
      <section id="direitos">
        <h2>6. Seus direitos</h2>
        <p>Você pode, a qualquer momento, pedir: confirmação de que tratamos seus dados; acesso; correção; anonimização, bloqueio ou eliminação de dados desnecessários; portabilidade; informação sobre compartilhamentos; e a revogação de consentimentos. Para exercer esses direitos, use o contato abaixo.</p>
      </section>
      <section id="cookies">
        <h2>7. Armazenamento no navegador</h2>
        <p>O site guarda no seu navegador apenas o necessário para funcionar: sua sessão de login e as suas preferências de acessibilidade (tamanho do texto e tema). Não usamos cookies de publicidade.</p>
      </section>
      <section id="criancas">
        <h2>8. Crianças e adolescentes</h2>
        <p>Reservas devem ser feitas por maiores de 18 anos. Dados de menores hospedados são tratados apenas para a estadia, com o consentimento de um responsável.</p>
      </section>
      <section id="contato">
        <h2>9. Fale com a gente</h2>
        <p>Para dúvidas ou pedidos sobre seus dados, escreva para <strong>contato@exemplo.com.br</strong> <em>(troque pelo e-mail real do hostel)</em> ou chame no WhatsApp do hostel.</p>
      </section>
    </Documento>
  )
}
