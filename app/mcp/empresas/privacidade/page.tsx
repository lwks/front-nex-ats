import type { Metadata } from 'next'

const contactEmail = 'contato@clusterjobs.com.br'

export const metadata: Metadata = {
  title: 'ClusterJobs Empresas | Privacidade',
  description: 'Como o ClusterJobs Empresas trata os dados de vagas e candidatos consultados por aplicativos de IA.',
}

function ContactLink() {
  return (
    <a className="text-primary underline underline-offset-4" href={`mailto:${contactEmail}`}>
      {contactEmail}
    </a>
  )
}

export default function McpEmpresasPrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Privacidade do ClusterJobs Empresas</h1>
        <p className="text-lg text-muted-foreground">
          O ClusterJobs Empresas permite que uma empresa consulte as próprias vagas e os candidatos dessas vagas
          em um aplicativo de IA compatível com MCP.
        </p>
      </header>

      <section aria-labelledby="papeis" className="space-y-3">
        <h2 id="papeis" className="text-xl font-semibold">Papéis no tratamento</h2>
        <p>
          A empresa contratante, representada pela conta de empresa que conecta o aplicativo de IA, é a controladora
          dos dados dos candidatos enviados a esse aplicativo. Ela decide conectar o serviço, escolhe o aplicativo e
          define o uso dos dados consultados. O ClusterJobs atua como operador e trata esses dados para atender às
          consultas solicitadas pela empresa.
        </p>
        <p>
          Envie dúvidas e solicitações sobre privacidade para <ContactLink />. Candidatos podem exercer seus direitos
          junto à empresa responsável pela vaga ou pelo mesmo contato.
        </p>
      </section>

      <section aria-labelledby="escopo" className="space-y-3">
        <h2 id="escopo" className="text-xl font-semibold">Escopo e acesso</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            O conector é somente leitura. Ele não cria, altera, move nem exclui vagas, candidaturas ou anotações.
          </li>
          <li>
            O acesso é restrito a contas de empresa cadastradas pelo ClusterJobs. Contas de candidato e contas não
            cadastradas não conseguem usar o conector.
          </li>
          <li>
            Cada consulta respeita o perfil da conta na empresa, como no site: a conta só vê as vagas que já pode
            acessar no ClusterJobs.
          </li>
        </ul>
      </section>

      <section aria-labelledby="ferramentas" className="space-y-3">
        <h2 id="ferramentas" className="text-xl font-semibold">Ferramentas e dados devolvidos</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            <strong>listar_minhas_vagas</strong>: lista as vagas da empresa, com dados da vaga e o número de
            candidaturas.
          </li>
          <li>
            <strong>resumo_pipeline</strong>: mostra a contagem de candidaturas por etapa de uma vaga, sem dados
            pessoais.
          </li>
          <li>
            <strong>candidatos_da_vaga</strong>: lista as candidaturas de uma vaga com id da candidatura, nome, etapa,
            data, e-mail, telefone, cidade/UF, senioridade, pretensão salarial e mensagem à empresa.
          </li>
        </ul>
        <p>
          As três ferramentas consideram apenas o ciclo atual de cada vaga ou, em vaga encerrada, o último ciclo:
          isso vale para o número de candidaturas em listar_minhas_vagas, para as contagens de resumo_pipeline e
          para a lista de candidatos_da_vaga.
        </p>
        <p>
          Nunca são enviados CPF ou outro documento, data de nascimento, endereço, salário atual, anotações internas
          nem currículo.
        </p>
      </section>

      <section aria-labelledby="dados" className="space-y-3">
        <h2 id="dados" className="text-xl font-semibold">Autorização e registros</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            O login usa a conta do ClusterJobs, autenticada pelo Supabase. O fluxo usa o identificador da conta
            para vincular o consentimento e emitir credenciais de acesso destinadas ao MCP. O backend valida a
            sessão do Supabase no servidor e não compartilha suas credenciais de sessão com o aplicativo conectado.
          </li>
          <li>
            O aplicativo envia às ferramentas os filtros da consulta e, quando necessário, um cursor de paginação.
            Os resultados são devolvidos ao aplicativo que solicitou a consulta.
          </li>
          <li>
            O emissor OAuth mantém os registros necessários à autorização e à renovação, como sessão,
            consentimento, código de autorização e tokens do MCP.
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
            <strong>Aplicativo de IA escolhido pela empresa</strong>: os dados retornados pelas ferramentas passam a
            ser tratados também por esse aplicativo, sob os termos e as políticas dele.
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
        <p>Os logs técnicos são guardados por 30 dias e não registram dados de candidatos.</p>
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

      <section aria-labelledby="revogar" className="space-y-3">
        <h2 id="revogar" className="text-xl font-semibold">Revogar o acesso</h2>
        <p>
          A empresa pode desconectar o ClusterJobs Empresas nas configurações do aplicativo de IA. Para revogar a
          autorização no servidor, remover uma conta do acesso ou pedir a exclusão dos registros de autorização,
          escreva para <ContactLink />. Dados já entregues ao aplicativo de IA seguem as regras desse aplicativo.
        </p>
      </section>
    </main>
  )
}
