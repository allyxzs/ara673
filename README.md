<p align="center"><img src="assets/demo.gif" alt="ARA 673 Planilha Viva — o regador despeja atualizações e as mudas-células crescem no canteiro" width="820"></p>

<p align="center"><img src="assets/logo.svg" alt="Logo do ARA 673: regador pingando sobre uma muda com plaquinha =SOMA" width="150"></p>

# ARA 673 · Planilha Viva

> **Um jardim regado por dados: cada célula é uma muda, cada fórmula floresce.**

Planilhas alimentadas por dados externos em tempo real — do jeito local e
privado da família ARA 6xx. Fontes locais (arquivos JSON que **você**
fornece) alimentam células nomeadas de uma planilha; fórmulas simples são
recalculadas a cada atualização, com registro de cada valor aplicado e do
horário da fonte, e exportação em CSV. Tudo nesta máquina, em TypeScript
(Node 22+, só biblioteca padrão, zero dependências).

> ⚠ **Ressalva honesta:** "tempo real" só com fonte fornecida por você:
> esta demo é simulada e offline, sem rede externa nem credenciais. O 673
> não busca dados na internet nem pede senha de serviço nenhum — ele lê os
> JSON locais que você indicar (exportados pela sua balança, sensor,
> sistema ou script) e recalcula a planilha a partir deles.

## O que faz

- **Células nomeadas** agrupadas em blocos (os canteiros da interface):
  cada célula é de **fonte** (alimentada por uma fonte nomeada), de
  **fórmula** ou de **valor fixo**.
- **Fórmulas simples** com referências entre células: `=SOMA(a;b;c)`,
  `=MEDIA(a;b)`, `=MIN`, `=MAX`, `+ - * /`, parênteses e menos unário —
  ex.: `=total_horta+total_pomar`, `=total_geral/meta_kg*100`.
- **Recálculo a cada atualização**: as atualizações são aplicadas na ordem
  do arquivo e as fórmulas dependentes são recalculadas a cada uma.
- **Erros por célula, sem derrubar a planilha**: `#CICLO!` (referência
  circular, detectada), `#REF!` (célula inexistente), `#DIV/0!`,
  `#SEM_DADOS` (fonte ainda não mandou valor) e `#FORMULA!` (sintaxe).
- **Registro (log) de atualizações** com o **horário da fonte**: quem
  mandou, qual célula, de quanto para quanto.
- **Exporta CSV** no padrão brasileiro: separador `;`, decimal com vírgula,
  aspas onde precisa — abre direto no Excel/LibreOffice em pt-BR.
- **Validação rigorosa** do JSON: nome de célula inválido, duplicada,
  célula com fonte + fórmula ao mesmo tempo, atualização de fonte trocada
  ou citando célula inexistente viram erro claro, não resultado errado.

## A interface: jardim regado por dados

<p align="center"><img src="assets/print.png" alt="Print do jardim: canteiro de terra com mudas, plaquinhas de madeira com nome e valor, e o regador" width="820"></p>

A página web é um **jardim/horta**: cada bloco de células é um **canteiro**
de terra com moldura de madeira; cada célula é uma **muda** cuja altura
cresce com o valor (célula de fórmula ganha flor laranja); **plaquinhas de
madeira** espetadas na terra mostram nome, valor e fórmula/origem. O
**regador** despeja a próxima atualização da fonte a cada clique — as
mudas crescem, as plaquinhas mudam e o **caderno de rega** anota o registro
com o horário da fonte. Dá para regar tudo de uma vez e "colher" o CSV do
estado atual. Sem CDN, sem fonte externa, sem rede: o JS fala só com a API
local do próprio servidor.

## Demonstração (fontes simuladas, offline)

A demo é a colheita de uma horta comunitária fictícia: balança,
pluviômetro e termômetro **simulados**, com horários fixos de 2026-12-15.
Saída real de `./bin/ara673 demo` (conferida):

```text
ARA 673 · Planilha Viva — demonstração (fontes simuladas, offline)
"Tempo real" só com fonte fornecida por você: esta demo é simulada e offline, sem rede externa nem credenciais. O 673 lê arquivos JSON locais que você indicar.

Planilha: Colheita da horta comunitária (demo simulada)
[Horta]
  tomate_kg             18,5 kg  (fonte:balanca)
  alface_kg              9,2 kg  (fonte:balanca)
  cenoura_kg             7,3 kg  (fonte:balanca)
  total_horta             35 kg  =SOMA(tomate_kg;alface_kg;cenoura_kg)
  media_horta          11,67 kg  =MEDIA(tomate_kg;alface_kg;cenoura_kg)
[Pomar]
  laranja_kg            22,4 kg  (fonte:balanca)
  banana_kg             15,6 kg  (fonte:balanca)
  total_pomar             38 kg  =SOMA(laranja_kg;banana_kg)
  total_geral             73 kg  =total_horta+total_pomar
  meta_kg                100 kg  (fixo)
  percentual_meta          73 %  =total_geral/meta_kg*100
[Clima]
  chuva_mm              12,8 mm  (fonte:pluviometro)
  temperatura_c         27,5 °C  (fonte:termometro)
  umidade_pct              68 %  (fonte:termometro)
Células: 14 · fórmulas: 5 · atualizações: 4 · valores aplicados: 13 · erros: 0
Última atualização da fonte: 2026-12-15T12:00:00-03:00
Registro de atualizações (horário da fonte):
  2026-12-15T07:00:00-03:00  balanca  tomate_kg: — → 11
  ...
  2026-12-15T12:00:00-03:00  balanca  tomate_kg: 11 → 18,5
  2026-12-15T12:00:00-03:00  balanca  banana_kg: 10,2 → 15,6
```

## Gráfico

`assets/grafico.svg` é gerado pelo próprio código (`./bin/ara673 grafico`),
determinístico byte a byte: as células da demo como mudas no canteiro,
altura proporcional ao valor, plaquinha com o nome de cada uma.

<p align="center"><img src="assets/grafico.svg" alt="Gráfico do canteiro da demo: mudas com altura proporcional ao valor de cada célula" width="820"></p>

## Como rodar

Requer Node 22 ou mais novo (type stripping nativo — sem `npm install`,
zero dependências).

```sh
./bin/ara673 demo                             # demonstração offline
./bin/ara673 demo --json                      # a mesma demo em JSON
./bin/ara673 recalcular exemplo/planilha.json # comando principal
./bin/ara673 recalcular minha.json --json     # resultado em JSON
./bin/ara673 exportar exemplo/planilha.json    # CSV no stdout
./bin/ara673 grafico                          # imprime assets/grafico.svg
./bin/ara673 serve                            # jardim em http://127.0.0.1:6730/
./bin/ara673 --version
```

`recalcular` sai com código `2` quando alguma célula termina em erro
(`#CICLO!`, `#REF!` etc.), para scripts perceberem sem ler a saída.

### Formato do arquivo da planilha

```json
{
  "titulo": "Minha planilha",
  "celulas": [
    { "nome": "tomate_kg", "bloco": "Horta", "unidade": "kg", "fonte": "balanca" },
    { "nome": "total", "bloco": "Horta", "unidade": "kg", "formula": "=SOMA(tomate_kg;alface_kg)" },
    { "nome": "meta_kg", "bloco": "Horta", "unidade": "kg", "valor": 100 }
  ],
  "atualizacoes": [
    { "fonte": "balanca", "horario": "2026-12-15T07:00:00-03:00",
      "valores": { "tomate_kg": 11.0 } }
  ]
}
```

Nomes de célula: minúsculas, dígitos e `_`, começando por letra. Cada
célula tem exatamente um de `fonte`, `formula` ou `valor`. Uma atualização
só pode mexer nas células da própria fonte. Veja
[`exemplo/planilha.json`](exemplo/planilha.json) completo (é a mesma
planilha da demo).

## API local

Servidor só em `127.0.0.1:6730`:

| Rota | O que devolve |
| --- | --- |
| `GET /` | o jardim regado por dados (HTML) |
| `GET /api/health` | `{"ok":true,"agente":"ara673","porta":6730}` |
| `GET /api/demo` | planilha da demo + resultado recalculado + ressalva |
| `POST /api/recalcular` | corpo = planilha JSON → `{ok, resultado}` com células, registro e estatísticas |
| `POST /api/exportar` | corpo = planilha JSON → CSV (`text/csv`) |

## Testes

```sh
make test    # node --test tests/*.test.ts — 16 testes
make check   # testes + gráfico determinístico (diff) + demo + exemplo
```

Os testes cobrem o núcleo (SOMA/MEDIA/MIN/MAX, referências, ciclo,
`#REF!`/`#DIV/0!`/`#SEM_DADOS`/`#FORMULA!`, registro com horário, CSV,
validação), a demo e o gráfico determinísticos, o servidor
(health/demo/POST/página sem CDN) e a CLI de verdade sobre o exemplo.

## Privacidade

Local e privado por construção: o servidor escuta só em `127.0.0.1`, não
há telemetria, CDN nem chamada de rede externa, e nenhuma credencial é
pedida ou gravada. Suas fontes são arquivos JSON na sua máquina; "tempo
real" acontece quando **você** gera uma atualização nova e roda de novo
(ou clica no regador com os seus dados via API).

## Estrutura

```text
bin/ara673            lançador (Node 22+, type stripping)
src/planilha.ts       núcleo: validação, fórmulas, recálculo, registro, CSV
src/demo.ts           demo determinística (fontes simuladas) + ressalva
src/grafico.ts        grafico.svg determinístico gerado pelo código
src/pagina.ts         UI-objeto: jardim regado por dados
src/servidor.ts       HTTP local 127.0.0.1:6730 + API JSON
src/main.ts           CLI
exemplo/planilha.json planilha de exemplo (a mesma da demo)
tools/gerar_assets.py gera print.png e demo.gif com PIL
tests/                testes (node:test)
assets/               logo.svg, print.png, demo.gif, grafico.svg
```

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
