// demo.test.ts — demo determinística e gráfico byte a byte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo: totais conferidos da colheita simulada", () => {
  const { resultado, ressalva } = executarDemo();
  const v = (nome: string) => resultado.celulas.find((c) => c.nome === nome)?.valor;
  assert.equal(v("total_horta"), 35);
  assert.equal(v("total_pomar"), 38);
  assert.equal(v("total_geral"), 73);
  assert.equal(v("percentual_meta"), 73);
  assert.ok(Math.abs((v("media_horta") as number) - 35 / 3) < 1e-9);
  assert.deepEqual(resultado.estatisticas, {
    celulas: 14,
    formulas: 5,
    atualizacoes: 4,
    valoresAplicados: 13,
    erros: 0,
    ultimaAtualizacao: "2026-12-15T12:00:00-03:00",
  });
  assert.match(ressalva, /demo é simulada e offline/);
  assert.match(ressalva, /sem rede externa nem credenciais/);
});

test("demo e gráfico são determinísticos", () => {
  assert.equal(relatorioDemo(), relatorioDemo());
  assert.deepEqual(executarDemo(), executarDemo());
  const g1 = gerarGrafico();
  assert.equal(g1, gerarGrafico());
  assert.match(g1, /^<svg /);
  assert.match(g1, /total_geral/);
  assert.match(g1, /73kg/);
  assert.match(relatorioDemo(), /total_geral\s+73 kg/);
});
