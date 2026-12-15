// demo.ts — demonstração determinística e offline do ARA 673.
// Fontes SIMULADAS (balança, pluviômetro, termômetro fictícios) com
// horários fixos de 2026-12-15: nenhum dado real, nenhuma rede.
// O mesmo conteúdo está em exemplo/planilha.json para o CLI.

import { recalcular, relatorioTexto, validarPlanilha } from "./planilha.ts";
import type { PlanilhaDef, Resultado } from "./planilha.ts";

export const PLANILHA_DEMO: PlanilhaDef = {
  titulo: "Colheita da horta comunitária (demo simulada)",
  celulas: [
    { nome: "tomate_kg", bloco: "Horta", unidade: "kg", fonte: "balanca" },
    { nome: "alface_kg", bloco: "Horta", unidade: "kg", fonte: "balanca" },
    { nome: "cenoura_kg", bloco: "Horta", unidade: "kg", fonte: "balanca" },
    { nome: "total_horta", bloco: "Horta", unidade: "kg", formula: "=SOMA(tomate_kg;alface_kg;cenoura_kg)" },
    { nome: "media_horta", bloco: "Horta", unidade: "kg", formula: "=MEDIA(tomate_kg;alface_kg;cenoura_kg)" },
    { nome: "laranja_kg", bloco: "Pomar", unidade: "kg", fonte: "balanca" },
    { nome: "banana_kg", bloco: "Pomar", unidade: "kg", fonte: "balanca" },
    { nome: "total_pomar", bloco: "Pomar", unidade: "kg", formula: "=SOMA(laranja_kg;banana_kg)" },
    { nome: "total_geral", bloco: "Pomar", unidade: "kg", formula: "=total_horta+total_pomar" },
    { nome: "meta_kg", bloco: "Pomar", unidade: "kg", valor: 100 },
    { nome: "percentual_meta", bloco: "Pomar", unidade: "%", formula: "=total_geral/meta_kg*100" },
    { nome: "chuva_mm", bloco: "Clima", unidade: "mm", fonte: "pluviometro" },
    { nome: "temperatura_c", bloco: "Clima", unidade: "°C", fonte: "termometro" },
    { nome: "umidade_pct", bloco: "Clima", unidade: "%", fonte: "termometro" },
  ],
  atualizacoes: [
    {
      fonte: "balanca",
      horario: "2026-12-15T07:00:00-03:00",
      valores: { tomate_kg: 11.0, alface_kg: 6.4, cenoura_kg: 5.1, laranja_kg: 14.8, banana_kg: 10.2 },
    },
    {
      fonte: "pluviometro",
      horario: "2026-12-15T07:05:00-03:00",
      valores: { chuva_mm: 12.8 },
    },
    {
      fonte: "termometro",
      horario: "2026-12-15T09:30:00-03:00",
      valores: { temperatura_c: 27.5, umidade_pct: 68 },
    },
    {
      fonte: "balanca",
      horario: "2026-12-15T12:00:00-03:00",
      valores: { tomate_kg: 18.5, alface_kg: 9.2, cenoura_kg: 7.3, laranja_kg: 22.4, banana_kg: 15.6 },
    },
  ],
};

export interface Demo {
  planilha: PlanilhaDef;
  resultado: Resultado;
  ressalva: string;
}

export const RESSALVA =
  '"Tempo real" só com fonte fornecida por você: esta demo é simulada e offline, ' +
  "sem rede externa nem credenciais. O 673 lê arquivos JSON locais que você indicar.";

export function executarDemo(): Demo {
  const planilha = validarPlanilha(structuredClone(PLANILHA_DEMO));
  return { planilha, resultado: recalcular(planilha), ressalva: RESSALVA };
}

export function relatorioDemo(): string {
  const demo = executarDemo();
  return [
    "ARA 673 · Planilha Viva — demonstração (fontes simuladas, offline)",
    RESSALVA,
    "",
    relatorioTexto(demo.resultado),
  ].join("\n");
}
