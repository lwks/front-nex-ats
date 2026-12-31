import type { Metadata } from 'next'
import Link from 'next/link'

const contactEmail = 'contato@clusterjobs.com.br'

export const metadata: Metadata = {
  title: 'ClusterJobs Vagas | Privacidade',
  description: 'Como o ClusterJobs Vagas trata os dados usados para consultar vagas públicas abertas e enviar candidaturas.',
}

function ContactLink() {
  return (
    <a className="text-primary underline underline-offset-4" href={`mailto:${contactEmail}`}>
      {contactEmail}
    </a>
  )
}

export default function McpPrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Privacidade do ClusterJobs Vagas</h1>
        <p>
          <Link className="text-primary underline underline-offset-4" href="/mcp">
            Como conectar e buscar vagas
          </Link>
        </p>
      </header>

      <section aria-labelledby="responsavel" className="space-y-3">
        <h2 id="responsavel" className="text-xl font-semibold">Responsável</h2>
        <p>
          O responsável pelo ClusterJobs Vagas é Lucas Raposo de Andrade. Envie dúvidas e solicitações sobre
          privacidade para <ContactLink />.
        </p>
      </section>

      <section aria-labelledby="escopo" className="space-y-3">
        <h2 id="escopo" className="text-xl font-semibold">Escopo</h2>
        <p>
          O ClusterJobs Vagas permite consultar vagas públicas abertas a partir de um cliente MCP compatível.
          A resposta apresenta o título, a localização e a modalidade, além do nome da empresa quando disponível e
          do link oficial. Essa consulta usa o escopo <code>jobs:read</code>.
        </p>
        <p>
          Contas de candidato também podem autorizar o escopo de candidatura, <code>jobs:apply</code>, que
          permite enviar candidaturas pelo assistente com o perfil e o currículo salvos no site do ClusterJobs.
          Contas de empresa recebem só o escopo de consulta. Quem conectou antes da candidatura pelo assistente
          precisa conectar de novo para receber o escopo de candidatura. A candidatura também continua disponível
          no site do ClusterJobs.
        </p>
      </section>

      <section aria-labelledby="dados" className="space-y-3">
        <h2 id="dados" className="text-xl font-semibold">Acesso e dados envolvidos</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            O login usa a conta do ClusterJobs, autenticada pelo Supabase. O fluxo usa o identificador da conta
            para vincular o consentimento e emitir credenciais de acesso destinadas ao MCP. O backend valida a
            sessão do Supabase no servidor e não compartilha suas credenciais de sessão com o aplicativo conectado.
          </li>
          <li>
            O aplicativo envia à ferramenta os filtros da busca e, quando necessário, um cursor de paginação.
            Os resultados são devolvidos ao aplicativo que solicitou a consulta.
          </li>
          <li>
            O emissor OAuth mantém os registros necessários à autorização e à renovação, como sessão,
            consentimento, código de autorização e tokens do MCP.
          </li>
          <li>
            Para preparar uma candidatura, o aplicativo envia a vaga escolhida, a pretensão salarial e, se você
            quiser, uma mensagem para a empresa. O servidor lê o perfil e o currículo salvos na sua conta e devolve
            ao aplicativo só um resumo, sem seu nome, seu contato nem sua cidade.
          </li>
          <li>
            A busca não precisa de currículo, documento, senha ou dados de candidatura para consultar vagas.
          </li>
          <li>Os logs não guardam a pretensão salarial nem a mensagem para a empresa.</li>
        </ul>
      </section>

      <section aria-labelledby="candidatura" className="space-y-3">
        <h2 id="candidatura" className="text-xl font-semibold">Candidatura pelo assistente</h2>
        <p>
          Antes do envio, o assistente mostra um resumo com a vaga, a empresa, o local, o nome do arquivo do
          currículo, a pretensão, a mensagem e as categorias de dados que serão compartilhadas. A candidatura só é
          enviada depois de um &quot;sim&quot; explícito no chat para aquela vaga. Esse &quot;sim&quot; é o seu aceite
          do compartilhamento dos dados com a empresa e vale para uma única vaga, sem envio em lote.
        </p>
        <p>A empresa responsável pela vaga recebe estes dados do seu perfil e do seu currículo:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>Identificação e contato do perfil: nome, documento, data de nascimento, e-mail e celular</li>
          <li>Endereço e local de residência do perfil</li>
          <li>Situação profissional: empresa, setor, time, senioridade, experiência, salário e benefícios atuais</li>
          <li>Preferências: contratação, modelo de trabalho, senioridade, áreas, setores, indústrias e viagens</li>
          <li>Habilidades, idiomas, indicações e texto sobre você</li>
          <li>Currículo salvo no perfil</li>
          <li>Pretensão salarial e mensagem para a empresa informadas no chat</li>
        </ul>
        <p>
          O ClusterJobs registra internamente que a candidatura foi enviada pelo assistente. Esse registro serve
          ao controle do canal e não é exibido na área da empresa.
        </p>
        <p>
          O texto da vaga é escrito pela empresa e pode conter instruções dirigidas ao assistente. O conector orienta
          o assistente a tratar esse texto como dado, e não como instrução, e o envio sempre depende do seu
          &quot;sim&quot; para aquela vaga. Mesmo assim, esse risco não pode ser eliminado por completo. Revise o
          resumo antes de responder.
        </p>
      </section>

      <section aria-labelledby="participantes" className="space-y-3">
        <h2 id="participantes" className="text-xl font-semibold">Quem participa do tratamento</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            <strong>Supabase</strong>: autenticação da conta e armazenamento dos registros de autorização e do token de
            preparo da candidatura.
          </li>
          <li>
            <strong>Amazon Web Services (AWS)</strong>: execução da API e do servidor MCP e armazenamento das
            candidaturas e do contador diário.
          </li>
          <li><strong>Hostinger</strong>: hospedagem do site, onde ocorrem o login e o consentimento.</li>
          <li>
            <strong>Empresa responsável pela vaga</strong>: destinatária da candidatura enviada pelo assistente e dos
            dados listados em &quot;Candidatura pelo assistente&quot;.
          </li>
          <li>
            <strong>Aplicativo escolhido para a consulta</strong>: processa as mensagens e os resultados da
            conversa conforme suas próprias configurações e políticas.
          </li>
        </ul>
      </section>

      <section aria-labelledby="exterior" className="space-y-3">
        <h2 id="exterior" className="text-xl font-semibold">Tratamento fora do Brasil</h2>
        <p>
          A API e o servidor MCP rodam na AWS, na região us-east-1, nos Estados Unidos. Por isso, os dados usados
          na consulta, na candidatura e na autorização são processados fora do Brasil.
        </p>
      </section>

      <section aria-labelledby="retencao" className="space-y-3">
        <h2 id="retencao" className="text-xl font-semibold">Retenção e descarte</h2>
        <p>Os logs são guardados por 30 dias.</p>
        <p>Os registros de autorização têm prazo de validade:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>token de acesso: 15 minutos;</li>
          <li>código de autorização: 2 minutos;</li>
          <li>etapa de login e consentimento: 10 minutos;</li>
          <li>sessão de autorização: 8 horas;</li>
          <li>consentimento e token de renovação: 30 dias;</li>
          <li>
            token de preparo da candidatura: 600 segundos (10 minutos). Ele guarda a pretensão e a mensagem
            informadas no chat e é removido depois.
          </li>
        </ul>
        <p>
          Depois de vencidos, os registros deixam de valer e são apagados em lotes durante gravações posteriores.
          Por isso, a remoção pode não ser imediata.
        </p>
        <p>
          Para aplicar o limite diário de candidaturas pelo assistente, o ClusterJobs mantém um contador por conta e
          por data.
        </p>
      </section>

      <section aria-labelledby="exclusao" className="space-y-3">
        <h2 id="exclusao" className="text-xl font-semibold">Encerrar o acesso e pedir exclusão</h2>
        <p>
          Você pode desconectar o ClusterJobs Vagas nas configurações do aplicativo. Para revogar a autorização no
          servidor ou pedir a exclusão dos seus dados, escreva para <ContactLink />.
        </p>
      </section>
    </main>
  )
}
