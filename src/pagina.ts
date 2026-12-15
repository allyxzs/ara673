// pagina.ts — UI-objeto do ARA 673: um jardim/horta regado por dados.
// Canteiros de terra com moldura de madeira são os blocos de células;
// cada célula é uma muda que cresce conforme o valor; plaquinhas de
// madeira espetadas na terra mostram nome e valor; o regador despeja
// a próxima atualização da fonte a cada clique. Sem CDN, sem rede:
// o JS fala só com a API local deste servidor.

import { formatarNumero, recalcular } from "./planilha.ts";
import type { CelulaResultado } from "./planilha.ts";
import type { Demo } from "./demo.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function alturaMuda(c: CelulaResultado, max: number): number {
  if (c.valor === null) return 18;
  return 30 + Math.round((Math.abs(c.valor) / max) * 105);
}

function mudaHtml(c: CelulaResultado, max: number): string {
  const h = alturaMuda(c, max);
  const valor = c.erro ? c.erro : `${formatarNumero(c.valor as number)} ${c.unidade}`.trim();
  const flor = c.origem === "formula" ? "flor" : "folha-topo";
  return `<figure class="muda" data-celula="${esc(c.nome)}">
    <div class="planta" style="height:${h}px"><span class="caule"></span><span class="folha f1"></span><span class="folha f2"></span><span class="${flor}"></span></div>
    <figcaption class="plaquinha"><b>${esc(c.nome)}</b><span class="valor">${esc(valor)}</span><small>${esc(c.formula ?? c.origem)}</small></figcaption>
  </figure>`;
}

export function paginaHtml(demo: Demo): string {
  // estado inicial: canteiro ainda sem rega (nenhuma atualização)
  const inicial = recalcular({ ...demo.planilha, atualizacoes: [] });
  const max = Math.max(...demo.resultado.celulas.map((c) => Math.abs(c.valor ?? 0)), 1);
  const blocos = [...new Set(inicial.celulas.map((c) => c.bloco))];
  const canteiros = blocos
    .map((bloco) => {
      const mudas = inicial.celulas.filter((c) => c.bloco === bloco).map((c) => mudaHtml(c, max)).join("");
      return `<section class="canteiro" aria-label="Canteiro ${esc(bloco)}">
        <h2 class="tabua">canteiro · ${esc(bloco)}</h2>
        <div class="terra">${mudas}</div>
      </section>`;
    })
    .join("\n");
  const planilhaJson = JSON.stringify(demo.planilha).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 673 · Planilha Viva — jardim regado por dados</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Georgia, "Times New Roman", serif; color:#33401f;
         background:#eef0d8; background-image: repeating-linear-gradient(0deg, transparent 0 46px, rgba(120,130,80,.12) 46px 47px); }
  header { text-align:center; padding:26px 16px 6px; }
  .placa { display:inline-block; background:#a97c46; color:#fff8e6; border:4px solid #7d5a2e;
           border-radius:6px; padding:14px 34px 12px; box-shadow:0 4px 0 #7d5a2e;
           background-image: repeating-linear-gradient(90deg, rgba(0,0,0,.06) 0 3px, transparent 3px 90px); }
  .placa h1 { margin:0; font-size:30px; letter-spacing:.5px; }
  .placa p { margin:4px 0 0; font-style:italic; font-size:15px; }
  .ressalva { max-width:860px; margin:16px auto 4px; padding:10px 16px; background:#fdf6d8;
              border:2px dashed #b39b4a; border-radius:8px; font-size:14.5px; text-align:center; }
  main { max-width:1080px; margin:0 auto; padding:14px 18px 40px; }
  .ferramentas { display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:center; margin:14px 0 20px; }
  button { font-family:inherit; font-size:16px; cursor:pointer; background:#7d5a2e; color:#fff8e6;
           border:3px solid #5d421f; border-radius:8px; padding:10px 20px; box-shadow:0 3px 0 #5d421f; }
  button:hover { background:#8f6a36; } button:active { transform:translateY(2px); box-shadow:0 1px 0 #5d421f; }
  button:disabled { opacity:.45; cursor:default; }
  .status { font-family:ui-monospace, monospace; font-size:14px; background:#fffdf0; border:1px solid #c9bd8f;
            border-radius:20px; padding:7px 16px; }
  .cena { position:relative; }
  #regador { position:absolute; right:6px; top:-58px; width:118px; z-index:5; transform-origin:20% 80%;
             transition:transform .45s ease; pointer-events:none; }
  #regador.regando { transform:rotate(-38deg) translate(-26px, 6px); }
  .gotas { position:absolute; right:96px; top:6px; z-index:4; opacity:0; pointer-events:none;
           font-size:19px; color:#3a6b8c; letter-spacing:7px; transition:opacity .2s; }
  .gotas.caindo { opacity:1; animation:pingar .5s linear infinite; }
  @keyframes pingar { from { transform:translateY(0); } to { transform:translateY(26px); } }
  .canteiro { margin:0 0 26px; }
  .tabua { display:inline-block; margin:0 0 0 14px; background:#a97c46; color:#fff8e6; font-size:16px;
           padding:5px 18px; border:3px solid #7d5a2e; border-bottom:none; border-radius:6px 6px 0 0;
           transform:rotate(-.6deg); }
  .terra { display:flex; flex-wrap:wrap; gap:6px 2px; align-items:flex-end; padding:18px 14px 12px;
           background:#6e4f2e; border:6px solid #8a6d3b; border-radius:10px;
           background-image:radial-gradient(rgba(0,0,0,.28) 2px, transparent 3px), radial-gradient(rgba(255,235,200,.14) 2px, transparent 3px);
           background-size:34px 22px, 27px 19px; background-position:0 0, 12px 9px;
           box-shadow:inset 0 10px 18px rgba(0,0,0,.35); }
  .muda { margin:0; width:132px; text-align:center; }
  .planta { position:relative; margin:0 auto; width:56px; transition:height .8s ease; }
  .caule { position:absolute; left:50%; bottom:0; width:5px; height:100%; margin-left:-2.5px;
           background:#4a7c3a; border-radius:3px; }
  .folha { position:absolute; width:30px; height:15px; background:#5d9448; border-radius:100% 4px 100% 4px; }
  .f1 { left:-4px; bottom:38%; transform:rotate(-28deg); }
  .f2 { right:-4px; bottom:58%; transform:scaleX(-1) rotate(-28deg); }
  .planta .flor { position:absolute; left:50%; top:-13px; width:20px; height:20px; margin-left:-10px;
                  background:#e8a13a; border:4px dotted #c97b2d; border-radius:50%; }
  .planta .folha-topo { position:absolute; left:50%; top:-9px; width:16px; height:16px; margin-left:-8px;
                        background:#6fa855; border-radius:100% 4px 100% 4px; transform:rotate(45deg); }
  .plaquinha { position:relative; margin-top:8px; background:#c9a86a; border:2px solid #8a6d3b; border-radius:4px;
               padding:5px 4px 6px; color:#4a3a1e; transform:rotate(-1.2deg);
               background-image:repeating-linear-gradient(0deg, rgba(0,0,0,.05) 0 2px, transparent 2px 11px); }
  .plaquinha::before { content:""; position:absolute; left:50%; top:-13px; width:6px; height:13px;
                       margin-left:-3px; background:#8a6d3b; }
  .muda:nth-child(even) .plaquinha { transform:rotate(1.1deg); }
  .plaquinha b { display:block; font-family:ui-monospace, monospace; font-size:12.5px; }
  .plaquinha .valor { display:block; font-size:17px; font-weight:bold; }
  .plaquinha small { display:block; font-family:ui-monospace, monospace; font-size:10px; opacity:.75; word-break:break-all; }
  .caderno { background:#fffdf0; border:2px solid #c9bd8f; border-radius:6px; padding:16px 22px 18px 52px;
             position:relative; box-shadow:0 3px 8px rgba(80,70,40,.18);
             background-image:repeating-linear-gradient(0deg, transparent 0 25px, rgba(120,150,190,.35) 25px 26px); }
  .caderno::before { content:""; position:absolute; left:38px; top:0; bottom:0; width:2px; background:rgba(200,90,90,.5); }
  .caderno h2 { margin:2px 0 8px; font-size:19px; }
  .caderno ol { margin:0; padding-left:20px; font-family:ui-monospace, monospace; font-size:13.5px; line-height:26px; }
  .caderno .vazio { font-style:italic; }
  footer { text-align:center; font-size:13.5px; color:#6b6248; padding:0 16px 30px; }
  code { font-family:ui-monospace, monospace; background:#fffdf0; padding:1px 6px; border-radius:4px; border:1px solid #d8cfa5; }
</style>
</head>
<body>
<header>
  <div class="placa">
    <h1>ARA 673 · Planilha Viva</h1>
    <p>um jardim regado por dados — cada célula é uma muda, cada fórmula floresce</p>
  </div>
  <p class="ressalva">⚠ ${esc(demo.ressalva)}</p>
</header>
<main>
  <div class="ferramentas">
    <button id="regar" type="button">🫗 Regar com a próxima atualização</button>
    <button id="regar-tudo" type="button">Regar tudo de uma vez</button>
    <button id="csv" type="button">Colher em CSV</button>
    <span class="status" id="status">canteiro seco: 0 de ${demo.planilha.atualizacoes?.length ?? 0} regas aplicadas</span>
  </div>
  <div class="cena">
    <svg id="regador" viewBox="0 0 140 110" role="img" aria-label="regador">
      <path d="M38 78 L14 44 L26 36 L50 66 Z" fill="#7a8b6f" stroke="#4c5a44" stroke-width="3"/>
      <circle cx="17" cy="39" r="9" fill="#93a487" stroke="#4c5a44" stroke-width="3"/>
      <path d="M46 42 h58 l8 52 a6 6 0 0 1 -6 7 H52 a6 6 0 0 1 -6 -7 Z" fill="#8fa382" stroke="#4c5a44" stroke-width="3"/>
      <path d="M104 48 q30 4 24 30 q-4 18 -22 18" fill="none" stroke="#4c5a44" stroke-width="6"/>
      <path d="M52 42 q23 -26 46 0" fill="none" stroke="#4c5a44" stroke-width="6"/>
      <rect x="44" y="58" width="66" height="9" fill="#6b7d60"/>
      <circle cx="76" cy="82" r="10" fill="#e8a13a" stroke="#c97b2d" stroke-width="3" stroke-dasharray="3 3"/>
    </svg>
    <div class="gotas" id="gotas" aria-hidden="true">💧💧💧</div>
    ${canteiros}
  </div>
  <section class="caderno" aria-label="Caderno de rega">
    <h2>📓 Caderno de rega — registro de atualizações (horário da fonte)</h2>
    <ol id="registro"><li class="vazio">nenhuma rega ainda — clique no regador</li></ol>
  </section>
</main>
<footer>
  fontes locais simuladas (balança, pluviômetro, termômetro fictícios) · API local
  <code>GET /api/health</code> · <code>GET /api/demo</code> · <code>POST /api/recalcular</code> ·
  servidor só em <code>127.0.0.1:6730</code>, sem rede externa nem credenciais
</footer>
<script>
const PLANILHA = ${planilhaJson};
const MAX = ${max};
let aplicadas = 0;
let ultimoResultado = null;
const fmt = (n) => { const r = Math.round(n*100)/100; return (Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0$/,"")).replace(".", ","); };

async function regar(quantas) {
  const total = PLANILHA.atualizacoes.length;
  aplicadas = Math.min(total, aplicadas + quantas);
  const regador = document.getElementById("regador");
  const gotas = document.getElementById("gotas");
  regador.classList.add("regando"); gotas.classList.add("caindo");
  const corpo = { ...PLANILHA, atualizacoes: PLANILHA.atualizacoes.slice(0, aplicadas) };
  const r = await fetch("/api/recalcular", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) });
  const dados = await r.json();
  setTimeout(() => { regador.classList.remove("regando"); gotas.classList.remove("caindo"); }, 650);
  if (!dados.ok) { document.getElementById("status").textContent = "erro: " + dados.erro; return; }
  ultimoResultado = dados.resultado;
  for (const c of dados.resultado.celulas) {
    const muda = document.querySelector('[data-celula="' + c.nome + '"]');
    if (!muda) continue;
    const altura = c.valor === null ? 18 : 30 + Math.round(Math.abs(c.valor) / MAX * 105);
    muda.querySelector(".planta").style.height = altura + "px";
    muda.querySelector(".valor").textContent = c.erro ? c.erro : (fmt(c.valor) + " " + c.unidade).trim();
  }
  const reg = document.getElementById("registro");
  reg.innerHTML = dados.resultado.registro.length
    ? dados.resultado.registro.map((x) =>
        "<li>" + x.horario + " · " + x.fonte + " · " + x.celula + ": " +
        (x.anterior === null ? "—" : fmt(x.anterior)) + " → " + fmt(x.novo) + "</li>").join("")
    : '<li class="vazio">nenhuma rega ainda — clique no regador</li>';
  const e = dados.resultado.estatisticas;
  document.getElementById("status").textContent =
    aplicadas + " de " + total + " regas · " + e.valoresAplicados + " valores · " +
    e.formulas + " fórmulas recalculadas · " + e.erros + " erros" +
    (e.ultimaAtualizacao ? " · última fonte: " + e.ultimaAtualizacao : "");
  document.getElementById("regar").disabled = aplicadas >= total;
  document.getElementById("regar-tudo").disabled = aplicadas >= total;
}
document.getElementById("regar").addEventListener("click", () => regar(1));
document.getElementById("regar-tudo").addEventListener("click", () => regar(PLANILHA.atualizacoes.length));
document.getElementById("csv").addEventListener("click", async () => {
  const corpo = { ...PLANILHA, atualizacoes: PLANILHA.atualizacoes.slice(0, aplicadas) };
  const r = await fetch("/api/exportar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) });
  const blob = new Blob([await r.text()], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "planilha-viva.csv"; a.click();
  URL.revokeObjectURL(a.href);
});
</script>
</body>
</html>
`;
}
