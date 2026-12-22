import type { Metadata } from 'next'
import Link from 'next/link'

const serverUrl = 'https://qqkukhkx3ee4of2muxjlb7f3l40qeari.lambda-url.us-east-1.on.aws/mcp'

export const metadata: Metadata = {
  title: 'ClusterJobs Vagas | Como conectar e buscar vagas',
  description: 'Conecte sua conta do ClusterJobs e consulte vagas públicas abertas no Claude ou no Codex.',
}

export default function McpPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">ClusterJobs Vagas</h1>
        <p className="text-lg text-muted-foreground">
          Consulte vagas públicas abertas do ClusterJobs no Claude ou no Codex e abra a página oficial de candidatura.
        </p>
      </header>

      <section aria-labelledby="conectar" className="space-y-4">
        <h2 id="conectar" className="text-xl font-semibold">Como conectar</h2>
        <ol className="ml-5 list-decimal space-y-3">
          <li>
            Abra a configuração de conectores ou servidores MCP no seu aplicativo.
            Para configuração manual, use este endereço. O aplicativo pode solicitar um cliente OAuth registrado.
          </li>
          <li>Entre com sua conta no site oficial do ClusterJobs e revise o pedido de acesso.</li>
          <li>Confirme a permissão de consulta para o aplicativo indicado e volte ao Claude ou ao Codex.</li>
        </ol>
        <code className="block break-all rounded-md border bg-muted px-4 py-3 text-sm">{serverUrl}</code>
        <p>Se a autorização expirar ou for negada, inicie a conexão novamente pelo aplicativo.</p>
      </section>

      <section aria-labelledby="buscar" className="space-y-4">
        <h2 id="buscar" className="text-xl font-semibold">Como buscar</h2>
        <p>Combine palavra-chave de cargo, cidade, UF e modalidade presencial, híbrida ou remota.</p>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Busque vagas abertas de Diretor Financeiro em São Paulo, SP, na modalidade híbrida.
        </blockquote>
        <p>
          Cidade e UF correspondem à localização cadastrada na vaga, inclusive quando a modalidade é remota.
          Quando houver mais resultados, peça a próxima página mantendo os mesmos filtros.
        </p>
        <p>
          A consulta é somente leitura. Para se candidatar, abra o link da vaga e conclua o processo no ClusterJobs.
          A conexão não dá acesso a currículos, perfis privados nem candidaturas.
        </p>
      </section>

      <section aria-labelledby="suporte" className="space-y-3">
        <h2 id="suporte" className="text-xl font-semibold">Suporte</h2>
        <p>
          Precisa de ajuda com o acesso ou com uma busca? Escreva para{' '}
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
