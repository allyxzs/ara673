# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 673 Planilha Viva: planilhas alimentadas por dados
  externos em tempo real do jeito local e privado, em TypeScript
  (Node 22+, só stdlib, zero dependências).
- Fontes locais em JSON fornecidas pelo usuário alimentam células
  nomeadas (por bloco, com unidade); fórmulas simples recalculadas a
  cada atualização — `SOMA`, `MEDIA`, `MIN`, `MAX`, `+ - * /`,
  parênteses e referências entre células — com detecção de ciclo e
  erros por célula (`#CICLO!`, `#REF!`, `#DIV/0!`, `#SEM_DADOS`,
  `#FORMULA!`), registro de atualizações com o horário da fonte e
  exportação CSV pt-BR (`;` e decimal com vírgula).
- Ressalva honesta explícita no README, na CLI e na UI: "tempo real"
  só com fonte fornecida pelo usuário; a demo (colheita de horta
  comunitária, balança/pluviômetro/termômetro fictícios, horários
  fixos de 2026-12-15) é simulada e offline, sem rede externa nem
  credenciais.
- Interface-objeto: jardim/horta regado por dados — canteiros de terra
  são os blocos, cada célula é uma muda que cresce com o valor
  (fórmula floresce), plaquinhas de madeira com nome/valor/fórmula,
  regador que despeja a próxima atualização e caderno de rega com o
  registro. Servidor só em `127.0.0.1:6730`, com API JSON
  (`/api/health`, `/api/demo`, `POST /api/recalcular`,
  `POST /api/exportar`).
- CLI com `demo` determinística offline, `recalcular` (comando
  principal, `--json`, saída 2 se houver erro de célula), `exportar`
  (CSV), `grafico` (SVG determinístico), `serve`, `--version` e
  `--help`. Exemplo versionado em `exemplo/planilha.json`.
