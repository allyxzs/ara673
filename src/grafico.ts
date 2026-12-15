// grafico.ts — SVG determinístico gerado pelo próprio código:
// as células da demo como mudas crescendo no canteiro, altura
// proporcional ao valor final. Byte a byte estável entre execuções.

import { executarDemo } from "./demo.ts";
import { formatarNumero } from "./planilha.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const CORES_BLOCO: Record<string, string> = {
  Horta: "#4a7c3a",
  Pomar: "#c97b2d",
  Clima: "#3a6b8c",
};

export function gerarGrafico(): string {
  const { resultado } = executarDemo();
  const celulas = resultado.celulas.filter((c) => c.valor !== null);
  const max = Math.max(...celulas.map((c) => Math.abs(c.valor as number)), 1);
  const passo = 56;
  const L = 64 + celulas.length * passo;
  const soloY = 330;
  const H = 420;
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" role="img">`,
    `<rect width="${L}" height="${H}" fill="#f7f2df"/>`,
    `<text x="32" y="40" font-family="Georgia, serif" font-size="24" fill="#33401f">ARA 673 · Planilha Viva — o canteiro da demo</text>`,
    `<text x="32" y="64" font-family="monospace" font-size="13" fill="#6b6248">${esc(resultado.titulo)} · altura da muda ∝ valor da célula</text>`,
    `<rect x="0" y="${soloY}" width="${L}" height="${H - soloY}" fill="#6e4f2e"/>`,
    `<rect x="0" y="${soloY}" width="${L}" height="8" fill="#543c22"/>`,
  ];
  celulas.forEach((c, i) => {
    const x = 52 + i * passo;
    const altura = 26 + Math.round((Math.abs(c.valor as number) / max) * 190);
    const topo = soloY - altura;
    const cor = CORES_BLOCO[c.bloco] ?? "#4a7c3a";
    partes.push(
      `<path d="M ${x} ${soloY} C ${x - 4} ${soloY - altura / 2}, ${x + 4} ${soloY - altura / 2}, ${x} ${topo}" stroke="${cor}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      `<ellipse cx="${x - 11}" cy="${topo + 16}" rx="12" ry="6" fill="${cor}" transform="rotate(-32 ${x - 11} ${topo + 16})"/>`,
      `<ellipse cx="${x + 11}" cy="${topo + 8}" rx="12" ry="6" fill="${cor}" transform="rotate(32 ${x + 11} ${topo + 8})"/>`,
      `<circle cx="${x}" cy="${topo}" r="6" fill="${cor}"/>`,
      `<text x="${x}" y="${topo - 14}" text-anchor="middle" font-family="monospace" font-size="12" fill="#33401f">${formatarNumero(c.valor as number)}${esc(c.unidade)}</text>`,
      `<rect x="${x - 25}" y="${soloY + 14}" width="50" height="30" rx="3" fill="#c9a86a" stroke="#8a6d3b"/>`,
      `<text x="${x}" y="${soloY + 33}" text-anchor="middle" font-family="monospace" font-size="9.5" fill="#4a3a1e">${esc(c.nome)}</text>`,
    );
  });
  const e = resultado.estatisticas;
  partes.push(
    `<text x="32" y="${H - 14}" font-family="monospace" font-size="12" fill="#e8dcc0">${e.celulas} células · ${e.formulas} fórmulas · ${e.atualizacoes} regas (atualizações) · última ${esc(e.ultimaAtualizacao ?? "—")} · demo simulada, offline</text>`,
    "</svg>",
  );
  return partes.join("\n") + "\n";
}
