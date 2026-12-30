import type { Metadata } from 'next'
import Link from 'next/link'

const serverUrl = 'https://qqkukhkx3ee4of2muxjlb7f3l40qeari.lambda-url.us-east-1.on.aws/mcp'

export const metadata: Metadata = {
  title: 'ClusterJobs Vagas | Como conectar e buscar vagas',
  description: 'Conecte sua conta do ClusterJobs, consulte vagas públicas abertas e envie candidaturas no Claude ou no Codex.',
}

export default function McpPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">ClusterJobs Vagas</h1>
        <p className="text-lg text-muted-foreground">
          Consulte vagas públicas abertas do ClusterJobs no Claude, no Codex ou em outro aplicativo de IA compatível
          com MCP e abra a página oficial de candidatura.
        </p>
        <p>
          Com uma conta de candidato, você também pode se candidatar pelo próprio chat, usando o perfil e o currículo
          salvos no site. Cada candidatura só é enviada depois que você vê o resumo e responde &quot;sim&quot; para
          aquela vaga. Se preferir, continue se candidatando no site do ClusterJobs, pelo link oficial da vaga.
        </p>
      </header>

      <section aria-labelledby="requisitos" className="space-y-4">
        <h2 id="requisitos" className="text-xl font-semibold">O que você precisa</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>Uma conta no ClusterJobs. Qualquer conta consegue conectar e buscar vagas.</li>
          <li>
            Para se candidatar pelo assistente, uma conta de candidato com o perfil e o currículo salvos em{' '}
            <Link className="text-primary underline underline-offset-4" href="/meu-perfil">Meu perfil</Link>{' '}
            e o termo de privacidade em dia.
          </li>
          <li>
            Um aplicativo de IA compatível com MCP, como o Claude ou o Codex. Na configuração manual, o aplicativo
            precisa de um cliente OAuth registrado no ClusterJobs.
          </li>
        </ul>
      </section>

      <section aria-labelledby="conectar" className="space-y-4">
        <h2 id="conectar" className="text-xl font-semibold">Como conectar</h2>
        <ol className="ml-5 list-decimal space-y-3">
          <li>
            Se o ClusterJobs Vagas aparecer no diretório de conectores do seu aplicativo, conecte por lá:
            não é preciso informar endereço nem cliente OAuth.
          </li>
          <li>
            Se não aparecer, abra a configuração de conectores ou servidores MCP e use o endereço abaixo.
            Sem um cliente OAuth registrado, a conexão não é concluída. Em caso de dúvida, fale com o suporte.
          </li>
          <li>Entre com sua conta no site oficial do ClusterJobs.</li>
          <li>
            Revise e confirme as autorizações pedidas para o aplicativo. Contas de candidato também autorizam o envio
            de candidaturas.
          </li>
          <li>Volte ao Claude ou ao Codex e faça a primeira busca.</li>
        </ol>
        <code className="block break-all rounded-md border bg-muted px-4 py-3 text-sm">{serverUrl}</code>
        <p>Se a autorização expirar ou for negada, inicie a conexão novamente pelo aplicativo.</p>
      </section>

      <section aria-labelledby="ferramentas" className="space-y-4">
        <h2 id="ferramentas" className="text-xl font-semibold">O que dá para consultar</h2>
        <p>
          <strong>buscar_vagas</strong>: busca vagas abertas e públicas. Os filtros podem ser combinados:
        </p>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            <strong>palavra_chave</strong>: procura no título, na empresa, no cargo, na descrição e nas habilidades
            da vaga.
          </li>
          <li>
            <strong>cidade</strong>: nome exato da cidade. Acentos e letras maiúsculas ou minúsculas não fazem
            diferença.
          </li>
          <li>
            <strong>uf</strong>: sigla do estado com 2 letras, como SP ou RJ.
          </li>
          <li>
            <strong>modalidade</strong>: remoto, híbrido ou presencial.
          </li>
        </ul>
        <p>
          Cada vaga traz o título e o link oficial para a candidatura. Empresa, cidade, UF e modalidade aparecem
          quando estão cadastradas na vaga.
        </p>
      </section>

      <section aria-labelledby="exemplos" className="space-y-4">
        <h2 id="exemplos" className="text-xl font-semibold">Exemplos de perguntas</h2>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Busque vagas de Analista de Dados em São Paulo, SP, com modalidade presencial.
        </blockquote>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Liste as vagas abertas com modalidade remoto.
        </blockquote>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Mostre a próxima página com os mesmos filtros.
        </blockquote>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Quero me candidatar à segunda vaga da lista.
        </blockquote>
      </section>

      <section aria-labelledby="candidatura-assistente" className="space-y-4">
        <h2 id="candidatura-assistente" className="text-xl font-semibold">Como se candidatar pelo assistente</h2>
        <ol className="ml-5 list-decimal space-y-3">
          <li>Busque as vagas e diga ao assistente em qual delas quer se candidatar.</li>
          <li>
            Informe a pretensão salarial quando o assistente pedir. Ela é obrigatória em cada vaga e o ClusterJobs não
            sugere valores de pretensão. Se quiser, escreva também uma mensagem para a empresa.
          </li>
          <li>
            O assistente prepara a candidatura com <strong>preparar_candidatura</strong> e mostra um resumo: a vaga, a
            empresa, o local, o nome do arquivo do currículo, a pretensão, a mensagem e as categorias de dados que
            serão enviadas à empresa.
          </li>
          <li>
            Responda &quot;sim&quot; no chat para enviar aquela candidatura. Só então o assistente usa{' '}
            <strong>confirmar_candidatura</strong>. Cada &quot;sim&quot; vale para uma única vaga, e o resumo vale por
            10 minutos: depois disso, peça um novo preparo.
          </li>
          <li>
            Acompanhe a candidatura em{' '}
            <Link className="text-primary underline underline-offset-4" href="/minhas-candidaturas">
              Minhas candidaturas
            </Link>
            , no site do ClusterJobs.
          </li>
        </ol>
        <p>
          Se faltar o perfil ou o currículo, ou se o termo de privacidade estiver vencido, o assistente devolve o link
          do site para você resolver e tentar de novo. Contas de empresa não se candidatam.
        </p>
      </section>

      <section aria-labelledby="limites" className="space-y-4">
        <h2 id="limites" className="text-xl font-semibold">Limites</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            Cada resposta traz até 10 vagas. Uma página pode vir vazia mesmo com mais resultados disponíveis: peça
            a próxima página mantendo os mesmos filtros.
          </li>
          <li>
            Na modalidade, use uma destas palavras: remoto, híbrido ou presencial.
          </li>
          <li>
            Cidade e UF correspondem à localização cadastrada na vaga, inclusive nas vagas com modalidade remoto.
          </li>
          <li>Só aparecem vagas abertas e públicas. A resposta não traz descrição, salário nem data da vaga.</li>
          <li>
            A busca não dá acesso a currículos nem a perfis privados. Na candidatura, o resumo mostra o nome do
            arquivo do currículo, mas não traz seu nome, seu contato nem sua cidade. O nome do arquivo pode conter o
            seu nome.
          </li>
          <li>A pretensão salarial é obrigatória em cada candidatura pelo assistente.</li>
          <li>
            Cada conta pode enviar até 5 candidaturas por dia pelo assistente, contadas pelo horário de Brasília.
            Depois disso, continue pelo site.
          </li>
          <li>
            Se você já usava o ClusterJobs Vagas antes da candidatura pelo assistente, desconecte e conecte de novo
            para conceder a nova permissão.
          </li>
        </ul>
      </section>

      <section aria-labelledby="candidatura" className="space-y-4">
        <h2 id="candidatura" className="text-xl font-semibold">Como se candidatar pelo site</h2>
        <ol className="ml-5 list-decimal space-y-3">
          <li>Abra o link oficial da vaga mostrado na resposta. A candidatura é concluída no site do ClusterJobs.</li>
          <li>
            Entre com uma conta de candidato. Se ainda não tiver, crie a conta na hora: depois do login, você volta
            para a mesma vaga. Contas de empresa não se candidatam.
          </li>
          <li>
            Preencha seus dados e a pretensão salarial e aceite o compartilhamento dos dados com a empresa. Quando o
            site solicitar, aceite também os termos de privacidade.
          </li>
          <li>
            Se quiser, anexe um currículo PDF, DOC ou DOCX de até 5 MB ou use o do perfil salvo. Também é possível
            enviar sem currículo.
          </li>
        </ol>
        <p>Se a vaga tiver sido encerrada ou você já tiver se candidatado, o site avisa.</p>
      </section>

      <section aria-labelledby="suporte" className="space-y-3">
        <h2 id="suporte" className="text-xl font-semibold">Suporte</h2>
        <p>
          Precisa de ajuda com o acesso, com uma busca ou com a candidatura? Escreva para{' '}
          <a className="text-primary underline underline-offset-4" href="mailto:contato@clusterjobs.com.br">
            contato@clusterjobs.com.br
          </a>.
        </p>
        <p>
          <Link className="text-primary underline underline-offset-4" href="/mcp/privacidade">
            Política de privacidade do ClusterJobs Vagas
          </Link>
        </p>
      </section>
    </main>
  )
}
