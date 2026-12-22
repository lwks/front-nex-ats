import type { Metadata } from 'next'
import Link from 'next/link'

const contactEmail = 'contato@clusterjobs.com.br'

export const metadata: Metadata = {
  title: 'ClusterJobs Vagas | Privacidade',
  description: 'Como o ClusterJobs Vagas trata os dados usados para consultar vagas públicas abertas.',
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
          do link oficial. A ferramenta é somente leitura. O envio de candidatura ocorre no site do ClusterJobs,
          em um fluxo separado.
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
            A ferramenta não precisa de currículo, documento, senha ou dados de candidatura para consultar vagas.
          </li>
        </ul>
      </section>

      <section aria-labelledby="participantes" className="space-y-3">
        <h2 id="participantes" className="text-xl font-semibold">Quem participa do tratamento</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li><strong>Supabase</strong>: autenticação da conta e armazenamento dos registros de autorização.</li>
          <li><strong>Amazon Web Services (AWS)</strong>: execução da API e do servidor MCP.</li>
          <li><strong>Hostinger</strong>: hospedagem do site, onde ocorrem o login e o consentimento.</li>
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
          na consulta e na autorização são processados fora do Brasil.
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
          <li>consentimento e token de renovação: 30 dias.</li>
        </ul>
        <p>
          Depois de vencidos, os registros deixam de valer e são apagados em lotes durante gravações posteriores.
          Por isso, a remoção pode não ser imediata.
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
