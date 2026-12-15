// servidor.test.ts — API JSON em 127.0.0.1, porta efêmera.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor, PORTA_PADRAO } from "../src/servidor.ts";
import { PLANILHA_DEMO } from "../src/demo.ts";

let servidor: Server;
let base: string;

async function chamar(caminho: string, metodo = "GET", corpo?: unknown) {
  const r = await fetch(`${base}${caminho}`, {
    method: metodo,
    headers: { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: r.status, dados: (await r.json().catch(() => ({}))) as Record<string, any>, texto: "" };
}

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("porta padrão é 6730", () => {
  assert.equal(PORTA_PADRAO, 6730);
});

test("GET / serve o jardim regado por dados, sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /jardim regado por dados/);
  assert.match(html, /canteiro · Horta/);
  assert.match(html, /plaquinha/);
  assert.match(html, /Regar com a próxima atualização/);
  assert.match(html, /demo é simulada e offline/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)/);
});

test("health no formato exato e demo", async () => {
  const health = await chamar("/api/health");
  assert.equal(health.status, 200);
  assert.deepEqual(health.dados, { ok: true, agente: "ara673", porta: 6730 });
  const demo = await chamar("/api/demo");
  assert.equal(demo.status, 200);
  assert.equal(demo.dados.resultado.estatisticas.celulas, 14);
  assert.equal(demo.dados.resultado.estatisticas.erros, 0);
});

test("POST /api/recalcular recalcula e POST /api/exportar devolve CSV", async () => {
  const parcial = { ...PLANILHA_DEMO, atualizacoes: PLANILHA_DEMO.atualizacoes?.slice(0, 1) };
  const r = await chamar("/api/recalcular", "POST", parcial);
  assert.equal(r.status, 200);
  const total = r.dados.resultado.celulas.find((c: any) => c.nome === "total_horta");
  assert.equal(Math.round(total.valor * 10) / 10, 22.5);
  assert.equal(r.dados.resultado.registro.length, 5);

  const csv = await fetch(`${base}/api/exportar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(PLANILHA_DEMO),
  });
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get("content-type") ?? "", /text\/csv/);
  assert.match(await csv.text(), /total_geral;Pomar;73;kg;formula;/);
});

test("erros: JSON inválido, planilha inválida, método e rota", async () => {
  const invalida = await chamar("/api/recalcular", "POST", { celulas: [] });
  assert.equal(invalida.status, 400);
  assert.equal(invalida.dados.ok, false);
  const metodo = await chamar("/api/recalcular", "GET");
  assert.equal(metodo.status, 405);
  const rota = await chamar("/api/nao-existe");
  assert.equal(rota.status, 404);
});
