// cli.test.ts — bin/ara673 de verdade: demo, recalcular, exportar,
// grafico e --version, usando o exemplo versionado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = join(RAIZ, "bin", "ara673");
const EXEMPLO = join(RAIZ, "exemplo", "planilha.json");

function rodar(...args: string[]) {
  return spawnSync(BIN, args, { encoding: "utf8" });
}

test("--version e --help com a ressalva honesta", () => {
  assert.match(execFileSync(BIN, ["--version"], { encoding: "utf8" }), /ara673 1\.0\.0/);
  const ajuda = execFileSync(BIN, ["--help"], { encoding: "utf8" });
  assert.match(ajuda, /recalcular exemplo\/planilha\.json/);
  assert.match(ajuda, /127\.0\.0\.1:6730/);
  assert.match(ajuda, /demo é simulada/);
  assert.equal(rodar("comando-que-nao-existe").status, 1);
});

test("demo e demo --json com valores fixos", () => {
  const demo = execFileSync(BIN, ["demo"], { encoding: "utf8" });
  assert.match(demo, /total_geral\s+73 kg/);
  assert.match(demo, /Células: 14 · fórmulas: 5 · atualizações: 4 · valores aplicados: 13 · erros: 0/);
  const json = JSON.parse(execFileSync(BIN, ["demo", "--json"], { encoding: "utf8" }));
  assert.equal(json.resultado.estatisticas.ultimaAtualizacao, "2026-12-15T12:00:00-03:00");
});

test("recalcular e exportar no exemplo batem com a demo", () => {
  const saida = execFileSync(BIN, ["recalcular", EXEMPLO], { encoding: "utf8" });
  assert.match(saida, /percentual_meta\s+73 %/);
  const json = JSON.parse(execFileSync(BIN, ["recalcular", EXEMPLO, "--json"], { encoding: "utf8" }));
  assert.equal(json.celulas.find((c: any) => c.nome === "total_horta").valor, 35);
  const csv = execFileSync(BIN, ["exportar", EXEMPLO], { encoding: "utf8" });
  assert.match(csv, /^celula;bloco;valor;unidade;origem;formula_ou_erro\n/);
  assert.match(csv, /chuva_mm;Clima;12,8;mm;fonte:pluviometro;/);
  assert.equal(rodar("recalcular", join(RAIZ, "nao-existe.json")).status, 1);
});

test("grafico imprime SVG determinístico", () => {
  const g1 = execFileSync(BIN, ["grafico"], { encoding: "utf8" });
  const g2 = execFileSync(BIN, ["grafico"], { encoding: "utf8" });
  assert.equal(g1, g2);
  assert.match(g1, /^<svg /);
  assert.match(g1, /canteiro da demo/);
});
