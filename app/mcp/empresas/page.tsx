import type { Metadata } from 'next'
import Link from 'next/link'

const serverUrl = 'https://qqkukhkx3ee4of2muxjlb7f3l40qeari.lambda-url.us-east-1.on.aws/mcp-empresas'

export const metadata: Metadata = {
  title: 'ClusterJobs Empresas | Como conectar e consultar suas vagas',
  description: 'Conecte a conta da sua empresa no ClusterJobs e consulte as próprias vagas e candidaturas em um aplicativo de IA.',
}

export default function McpEmpresasPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">ClusterJobs Empresas</h1>
        <p className="text-lg text-muted-foreground">
          Consulte as vagas da sua empresa e as candidaturas recebidas em um aplicativo de IA compatível com MCP.
        </p>
        <p>
          A consulta é somente leitura: o conector não cria, altera, move nem exclui vagas, candidaturas ou anotações.
        </p>
      </header>

      <section aria-labelledby="requisitos" className="space-y-4">
        <h2 id="requisitos" className="text-xl font-semibold">O que você precisa</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>Uma conta de empresa cadastrada no ClusterJobs. Contas de candidato não conseguem conectar.</li>
          <li>Um aplicativo de IA compatível com MCP que tenha um cliente OAuth registrado no ClusterJobs.</li>
        </ul>
      </section>

      <section aria-labelledby="conectar" className="space-y-4">
        <h2 id="conectar" className="text-xl font-semibold">Como conectar</h2>
        <ol className="ml-5 list-decimal space-y-3">
          <li>
            Se o ClusterJobs Empresas aparecer no diretório de conectores do seu aplicativo, conecte por lá:
            não é preciso informar endereço nem cliente OAuth.
          </li>
          <li>
            Se não aparecer, abra a configuração de conectores ou servidores MCP e use o endereço abaixo.
            Sem um cliente OAuth registrado, a conexão não é concluída. Em caso de dúvida, fale com o suporte.
          </li>
          <li>Entre com a conta da empresa no site oficial do ClusterJobs.</li>
          <li>
            Revise e confirme as duas autorizações: primeiro a do site ClusterJobs e depois a do conector
            ClusterJobs Empresas.
          </li>
          <li>Volte ao aplicativo e faça a primeira consulta.</li>
        </ol>
        <code className="block break-all rounded-md border bg-muted px-4 py-3 text-sm">{serverUrl}</code>
        <p>Se a autorização expirar ou for negada, inicie a conexão novamente pelo aplicativo.</p>
      </section>

      <section aria-labelledby="ferramentas" className="space-y-4">
        <h2 id="ferramentas" className="text-xl font-semibold">O que dá para consultar</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            <strong>listar_minhas_vagas</strong>: mostra as vagas da empresa e quantas candidaturas cada uma tem.
            Você pode pedir as abertas, as encerradas ou todas.
          </li>
          <li>
            <strong>resumo_pipeline</strong>: mostra quantas candidaturas de uma vaga estão em cada etapa do funil,
            sem dados pessoais.
          </li>
          <li>
            <strong>candidatos_da_vaga</strong>: lista os candidatos de uma vaga, com filtro opcional por etapa.
            Traz id da candidatura, nome, etapa, data, e-mail, telefone, cidade/UF, senioridade, pretensão salarial
            e mensagem à empresa.
          </li>
        </ul>
      </section>

      <section aria-labelledby="exemplos" className="space-y-4">
        <h2 id="exemplos" className="text-xl font-semibold">Exemplos de perguntas</h2>
        <p>Troque “vaga X” pelo título da vaga.</p>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Quais vagas da minha empresa estão abertas e quantas candidaturas cada uma tem?
        </blockquote>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Mostre o funil da vaga X por etapa.
        </blockquote>
        <blockquote className="rounded-md border-l-4 border-primary bg-muted px-4 py-3">
          Liste os candidatos em Entrevista RH da vaga X com cidade e pretensão salarial.
        </blockquote>
      </section>

      <section aria-labelledby="limites" className="space-y-4">
        <h2 id="limites" className="text-xl font-semibold">Limites</h2>
        <ul className="ml-5 list-disc space-y-3">
          <li>
            As consultas consideram só o ciclo atual de cada vaga ou, em vaga encerrada, o último ciclo.
            Por isso, os números podem ser diferentes do quadro de candidaturas do site.
          </li>
          <li>
            O acesso segue o perfil da conta na empresa: GESTOR vê todas as vagas da empresa e RECRUTADOR vê só as
            vagas dele. Contas sem vínculo com uma empresa veem só as vagas que elas mesmas criaram.
          </li>
          <li>
            As listas trazem 25 itens por página, e você pode pedir até 50. Quando houver mais resultados, peça a
            próxima página mantendo os mesmos filtros.
          </li>
          <li>
            Nunca são enviados CPF ou outro documento, data de nascimento, endereço, salário atual, anotações internas
            nem currículo.
          </li>
        </ul>
      </section>

      <section aria-labelledby="suporte" className="space-y-3">
        <h2 id="suporte" className="text-xl font-semibold">Suporte</h2>
        <p>
          Precisa de ajuda com o acesso ou com uma consulta? Escreva para{' '}
          <a className="text-primary underline underline-offset-4" href="mailto:contato@clusterjobs.com.br">
            contato@clusterjobs.com.br
          </a>.
        </p>
        <p>
          <Link className="text-primary underline underline-offset-4" href="/mcp/empresas/privacidade">
            Política de privacidade do ClusterJobs Empresas
          </Link>
        </p>
      </section>
    </main>
  )
}
