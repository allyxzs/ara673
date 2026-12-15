// planilha.test.ts — núcleo: fórmulas, ciclo/erro, registro, CSV.
import { test } from "node:test";
import assert from "node:assert/strict";
import { exportarCsv, formatarNumero, recalcular, validarPlanilha, ErroPlanilha } from "../src/planilha.ts";

function valorDe(resultado: ReturnType<typeof recalcular>, nome: string) {
  return resultado.celulas.find((c) => c.nome === nome);
}

test("SOMA, MEDIA, MIN, MAX e referências entre células", () => {
  const r = recalcular(validarPlanilha({
    celulas: [
      { nome: "a", fonte: "sensor" },
      { nome: "b", fonte: "sensor" },
      { nome: "soma", formula: "=SOMA(a;b;10)" },
      { nome: "media", formula: "=MEDIA(a;b)" },
      { nome: "menor", formula: "=MIN(a;b)" },
      { nome: "dobro", formula: "=(soma+media)*2-a/4" },
    ],
    atualizacoes: [{ fonte: "sensor", horario: "2026-12-15T08:00:00-03:00", valores: { a: 8, b: 4 } }],
  }));
  assert.equal(valorDe(r, "soma")?.valor, 22);
  assert.equal(valorDe(r, "media")?.valor, 6);
  assert.equal(valorDe(r, "menor")?.valor, 4);
  assert.equal(valorDe(r, "dobro")?.valor, 54);
  assert.equal(r.estatisticas.erros, 0);
});

test("atualizações recalculam e o registro guarda horário da fonte", () => {
  const r = recalcular(validarPlanilha({
    celulas: [
      { nome: "x", fonte: "fonte_a" },
      { nome: "y", formula: "=x*3" },
    ],
    atualizacoes: [
      { fonte: "fonte_a", horario: "2026-12-15T07:00:00-03:00", valores: { x: 2 } },
      { fonte: "fonte_a", horario: "2026-12-15T09:00:00-03:00", valores: { x: 5 } },
    ],
  }));
  assert.equal(valorDe(r, "y")?.valor, 15);
  assert.deepEqual(r.registro, [
    { horario: "2026-12-15T07:00:00-03:00", fonte: "fonte_a", celula: "x", anterior: null, novo: 2 },
    { horario: "2026-12-15T09:00:00-03:00", fonte: "fonte_a", celula: "x", anterior: 2, novo: 5 },
  ]);
  assert.equal(r.estatisticas.ultimaAtualizacao, "2026-12-15T09:00:00-03:00");
});

test("ciclo, referência, divisão por zero, sem dados e fórmula inválida", () => {
  const r = recalcular(validarPlanilha({
    celulas: [
      { nome: "a", formula: "=b+1" },
      { nome: "b", formula: "=a+1" },
      { nome: "auto", formula: "=auto" },
      { nome: "ref", formula: "=nao_existe+1" },
      { nome: "div", formula: "=10/(2-2)" },
      { nome: "seca", fonte: "sensor" },
      { nome: "quebrada", formula: "=SOMA(" },
      { nome: "depende_ciclo", formula: "=a*2" },
    ],
  }));
  assert.equal(valorDe(r, "a")?.erro, "#CICLO!");
  assert.equal(valorDe(r, "b")?.erro, "#CICLO!");
  assert.equal(valorDe(r, "auto")?.erro, "#CICLO!");
  assert.equal(valorDe(r, "depende_ciclo")?.erro, "#CICLO!");
  assert.equal(valorDe(r, "ref")?.erro, "#REF!");
  assert.equal(valorDe(r, "div")?.erro, "#DIV/0!");
  assert.equal(valorDe(r, "seca")?.erro, "#SEM_DADOS");
  assert.equal(valorDe(r, "quebrada")?.erro, "#FORMULA!");
  assert.equal(r.estatisticas.erros, 8);
});

test("validação rejeita duplicada, nome inválido e fonte trocada", () => {
  assert.throws(
    () => validarPlanilha({ celulas: [{ nome: "a", valor: 1 }, { nome: "a", valor: 2 }] }),
    ErroPlanilha,
  );
  assert.throws(() => validarPlanilha({ celulas: [{ nome: "A1", valor: 1 }] }), /nome inválido/);
  assert.throws(
    () => validarPlanilha({ celulas: [{ nome: "a", valor: 1, fonte: "s" }] }),
    /exatamente um/,
  );
  assert.throws(
    () =>
      recalcular(validarPlanilha({
        celulas: [{ nome: "a", fonte: "balanca" }],
        atualizacoes: [{ fonte: "outra", horario: "2026-12-15T07:00:00-03:00", valores: { a: 1 } }],
      })),
    /não é alimentada pela fonte outra/,
  );
  assert.throws(
    () =>
      recalcular(validarPlanilha({
        celulas: [{ nome: "a", fonte: "balanca" }],
        atualizacoes: [{ fonte: "balanca", horario: "2026-12-15T07:00:00-03:00", valores: { z: 1 } }],
      })),
    /célula inexistente/,
  );
});

test("CSV com separador ; decimal , e aspas onde precisa", () => {
  const r = recalcular(validarPlanilha({
    celulas: [
      { nome: "a", bloco: "Horta", unidade: "kg", fonte: "balanca" },
      { nome: "total", bloco: "Horta", unidade: "kg", formula: "=SOMA(a;1.5)" },
    ],
    atualizacoes: [{ fonte: "balanca", horario: "2026-12-15T07:00:00-03:00", valores: { a: 2.25 } }],
  }));
  const csv = exportarCsv(r);
  assert.match(csv, /^celula;bloco;valor;unidade;origem;formula_ou_erro\n/);
  assert.match(csv, /a;Horta;2,25;kg;fonte:balanca;\n/);
  assert.match(csv, /total;Horta;3,75;kg;formula;"=SOMA\(a;1\.5\)"\n/);
  assert.equal(formatarNumero(11.666666), "11,67");
  assert.equal(formatarNumero(35), "35");
});
