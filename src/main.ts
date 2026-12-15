// main.ts — CLI do ARA 673 Planilha Viva.
//
//   bin/ara673 demo [--json]
//   bin/ara673 recalcular <planilha.json> [--json]
//   bin/ara673 exportar <planilha.json>          (CSV no stdout)
//   bin/ara673 grafico [arquivo.svg]
//   bin/ara673 serve [--porta 6730]
//
// As fontes são arquivos JSON locais fornecidos pelo usuário.
// "Tempo real" só com fonte fornecida por você; a demo é simulada
// e offline, sem rede externa nem credenciais.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo, RESSALVA } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";
import { exportarCsv, recalcular, relatorioTexto, validarPlanilha, ErroPlanilha } from "./planilha.ts";

export { VERSAO };

const AJUDA = `ARA 673 · Planilha Viva ${VERSAO}
Um jardim regado por dados: cada célula é uma muda, cada fórmula floresce.

Fontes locais (JSON que você fornece) alimentam células nomeadas de
uma planilha; fórmulas simples (soma, média, referências entre
células) são recalculadas a cada atualização, com detecção de ciclo
e erro por célula, registro com o horário da fonte e exportação CSV.

${RESSALVA}

Uso:
  ./bin/ara673 demo                        demonstração offline (fontes simuladas)
  ./bin/ara673 demo --json                 a mesma demo em JSON
  ./bin/ara673 recalcular exemplo/planilha.json
  ./bin/ara673 recalcular planilha.json --json
  ./bin/ara673 exportar exemplo/planilha.json   CSV (separador ;, decimal ,)
  ./bin/ara673 grafico                     imprime assets/grafico.svg
  ./bin/ara673 grafico arq.svg             grava o gráfico em arq.svg
  ./bin/ara673 serve                       jardim web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara673 --version                   versão
  ./bin/ara673 help                        esta ajuda

Formato do JSON: { "titulo": ..., "celulas": [ {"nome": "tomate_kg",
"bloco": "Horta", "unidade": "kg", "fonte": "balanca"}, {"nome":
"total", "formula": "=SOMA(tomate_kg;alface_kg)"} ], "atualizacoes":
[ {"fonte": "balanca", "horario": "2026-12-15T07:00:00-03:00",
"valores": {"tomate_kg": 11.0}} ] }
Fórmulas: =SOMA(a;b), =MEDIA(a;b), =MIN, =MAX, + - * / e parênteses.
Erros por célula: #CICLO!, #REF!, #DIV/0!, #SEM_DADOS, #FORMULA!.
`;

function lerPlanilhaArquivo(caminho: string) {
  let texto: string;
  try {
    texto = readFileSync(caminho, "utf8");
  } catch {
    throw new ErroPlanilha(`não consegui ler o arquivo: ${caminho}`);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new ErroPlanilha(`arquivo não é JSON válido: ${caminho}`);
  }
  return validarPlanilha(dados);
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "version":
        console.log(`ara673 ${VERSAO}`);
        return 0;
      case "demo": {
        if (args.includes("--json")) console.log(JSON.stringify(executarDemo(), null, 2));
        else console.log(relatorioDemo());
        return 0;
      }
      case "recalcular": {
        const arquivo = args.find((a) => !a.startsWith("--"));
        if (!arquivo) throw new ErroPlanilha("uso: recalcular <planilha.json> [--json]");
        const resultado = recalcular(lerPlanilhaArquivo(arquivo));
        if (args.includes("--json")) console.log(JSON.stringify(resultado, null, 2));
        else console.log(relatorioTexto(resultado));
        return resultado.estatisticas.erros > 0 ? 2 : 0;
      }
      case "exportar": {
        const arquivo = args.find((a) => !a.startsWith("--"));
        if (!arquivo) throw new ErroPlanilha("uso: exportar <planilha.json>");
        process.stdout.write(exportarCsv(recalcular(lerPlanilhaArquivo(arquivo))));
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = args.find((a) => !a.startsWith("--"));
        if (destino) {
          writeFileSync(destino, svg);
          console.log(`gráfico gravado em ${destino}`);
        } else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        const i = args.indexOf("--porta");
        const porta = i >= 0 ? Number(args[i + 1]) : PORTA_PADRAO;
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroPlanilha(`porta inválida: ${args[i + 1]}`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n\n${AJUDA}`);
        return 1;
    }
  } catch (e) {
    console.error(`erro: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
