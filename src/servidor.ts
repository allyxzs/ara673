// servidor.ts — HTTP local do ARA 673, só em 127.0.0.1:6730.
// Serve o jardim regado por dados e a API JSON de recálculo.
// Nenhuma rota acessa rede externa nem pede credenciais: as fontes
// são os JSON locais que o usuário enviar no corpo da requisição.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";
import { exportarCsv, recalcular, validarPlanilha, ErroPlanilha } from "./planilha.ts";

export const PORTA_PADRAO = 6730;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 1024 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<unknown> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroPlanilha("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(pedacos).toString("utf8"));
  } catch {
    throw new ErroPlanilha("corpo não é JSON válido");
  }
}

function planilhaDoCorpo(corpo: unknown) {
  const dados =
    typeof corpo === "object" && corpo !== null && "planilha" in corpo
      ? (corpo as Record<string, unknown>).planilha
      : corpo;
  return validarPlanilha(dados);
}

export function criarServidor(): Server {
  const demo = executarDemo();
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        const html = paginaHtml(demo);
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        return responderJson(res, 200, { ok: true, agente: "ara673", porta: PORTA_PADRAO });
      }
      if (caminho === "/api/demo") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        return responderJson(res, 200, { ok: true, ...demo });
      }
      if (caminho === "/api/recalcular" || caminho === "/api/exportar") {
        if (req.method !== "POST") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        const resultado = recalcular(planilhaDoCorpo(await lerJson(req)));
        if (caminho === "/api/exportar") {
          const csv = exportarCsv(resultado);
          res.writeHead(200, {
            "content-type": "text/csv; charset=utf-8",
            "content-length": Buffer.byteLength(csv),
            "cache-control": "no-store",
          });
          return res.end(csv);
        }
        return responderJson(res, 200, { ok: true, resultado });
      }
      return responderJson(res, 404, { ok: false, erro: "rota não encontrada" });
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : "erro inesperado";
      return responderJson(res, e instanceof ErroPlanilha ? 400 : 500, { ok: false, erro: mensagem });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 673 · Planilha Viva em http://127.0.0.1:${porta}/ (jardim regado por dados, só nesta máquina)`);
  });
  return servidor;
}
