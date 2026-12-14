import { Link } from 'react-router-dom'
import Documento from '../components/Documento.jsx'

const secoes = [
  { id: 'aceite', titulo: 'Aceitação dos termos' },
  { id: 'servico', titulo: 'O serviço' },
  { id: 'conta', titulo: 'Cadastro e conta' },
  { id: 'reservas', titulo: 'Reservas e pagamento' },
  { id: 'cancelamento', titulo: 'Cancelamento e alterações' },
  { id: 'hospedagem', titulo: 'Regras de hospedagem' },
  { id: 'responsabilidade', titulo: 'Responsabilidades' },
  { id: 'propriedade', titulo: 'Propriedade intelectual' },
  { id: 'alteracoes', titulo: 'Mudanças nestes termos' },
  { id: 'foro', titulo: 'Lei aplicável e foro' },
]

export default function Termos() {
  return (
    <Documento titulo="Termos de Uso" atualizado="13 de dezembro de 2026" secoes={secoes}>
      <section id="aceite">
        <h2>1. Aceitação dos termos</h2>
        <p>Ao navegar neste site, criar uma conta ou fazer uma reserva, você declara que leu e concorda com estes Termos de Uso e com a <Link to="/privacidade">Política de Privacidade</Link>. Se não concordar, não utilize o site.</p>
      </section>
      <section id="servico">
        <h2>2. O serviço</h2>
        <p>O site permite consultar quartos, verificar disponibilidade, simular valores e reservar hospedagem no hostel. As fotos e descrições são ilustrativas e podem sofrer pequenas variações. Os valores são exibidos em reais (R$), por noite, e o total é calculado a partir do número de noites escolhido.</p>
      </section>
      <section id="conta">
        <h2>3. Cadastro e conta</h2>
        <ul>
          <li>Você pode navegar e consultar preços sem ter conta. O cadastro só é exigido para fechar uma reserva.</li>
          <li>Os dados informados (nome completo, CPF, e-mail e WhatsApp) devem ser verdadeiros e atualizados.</li>
          <li>Você é responsável por manter sua senha em sigilo e por toda atividade realizada na sua conta.</li>
          <li>Podemos suspender contas com indícios de fraude ou uso indevido.</li>
        </ul>
      </section>
      <section id="reservas">
        <h2>4. Reservas e pagamento</h2>
        <ul>
          <li>Ao iniciar o pagamento, o quarto fica reservado para você por um prazo curto (30 minutos para Pix e cartão; até 3 dias para boleto). Se o pagamento não for confirmado nesse prazo, as datas voltam a ficar livres.</li>
          <li>A reserva só é confirmada após a aprovação do pagamento.</li>
          <li>Aceitamos Pix, cartão de crédito, cartão de débito e boleto, processados pela plataforma Mercado Pago. Não armazenamos os dados do seu cartão.</li>
          <li>O horário de check-in é a partir das 14h e o de check-out é até as 11h, salvo combinação prévia.</li>
        </ul>
      </section>
      <section id="cancelamento">
        <h2>5. Cancelamento e alterações</h2>
        <p>Para cancelar ou alterar datas, entre em contato com o hostel o quanto antes pelo WhatsApp ou e-mail. As condições de reembolso dependem da antecedência do pedido e serão informadas no atendimento. Reservas não pagas dentro do prazo são canceladas automaticamente, sem custo. <em>(Defina aqui a política real do hostel: prazos e percentuais de reembolso.)</em></p>
      </section>
      <section id="hospedagem">
        <h2>6. Regras de hospedagem</h2>
        <ul>
          <li>Respeite o horário de silêncio (22h às 7h) e os demais hóspedes.</li>
          <li>É proibido fumar dentro dos quartos e áreas internas.</li>
          <li>O número de hóspedes não pode ultrapassar a capacidade do quarto reservado.</li>
          <li>Danos ao imóvel ou aos móveis poderão ser cobrados do responsável pela reserva.</li>
          <li>Animais de estimação somente com aviso e autorização prévios.</li>
        </ul>
      </section>
      <section id="responsabilidade">
        <h2>7. Responsabilidades</h2>
        <p>Nos esforçamos para manter o site disponível e as informações corretas, mas não garantimos funcionamento ininterrupto. Não nos responsabilizamos por pertences deixados sem guarda nas áreas comuns; os quartos possuem armários para uso dos hóspedes. Nada nestes termos limita direitos assegurados pelo Código de Defesa do Consumidor.</p>
      </section>
      <section id="propriedade">
        <h2>8. Propriedade intelectual</h2>
        <p>Marca, logotipo, textos, imagens e o código do site pertencem ao hostel ou são usados com autorização. É proibido copiar ou reproduzir esse conteúdo sem permissão.</p>
      </section>
      <section id="alteracoes">
        <h2>9. Mudanças nestes termos</h2>
        <p>Podemos atualizar estes termos a qualquer momento. A versão vigente é sempre a publicada nesta página, com a data da última atualização no topo.</p>
      </section>
      <section id="foro">
        <h2>10. Lei aplicável e foro</h2>
        <p>Estes termos são regidos pelas leis brasileiras. Fica eleito o foro do domicílio do consumidor para resolver eventuais conflitos.</p>
      </section>
    </Documento>
  )
}
