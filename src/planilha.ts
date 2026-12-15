// planilha.ts — núcleo do ARA 673 Planilha Viva.
//
// Fontes locais (JSON fornecido pelo usuário) alimentam células
// nomeadas; fórmulas simples são recalculadas a cada atualização,
// com detecção de ciclo e erros por célula. Nenhuma rede externa:
// "tempo real" só existe se o usuário fornecer a fonte; a demo é
// simulada e offline.

export class ErroPlanilha extends Error {}

export interface CelulaDef {
  nome: string;
  bloco?: string;
  unidade?: string;
  fonte?: string;
  valor?: number;
  formula?: string;
}

export interface Atualizacao {
  fonte: string;
  horario: string;
  valores: Record<string, number>;
}

export interface PlanilhaDef {
  titulo?: string;
  celulas: CelulaDef[];
  atualizacoes?: Atualizacao[];
}

export interface CelulaResultado {
  nome: string;
  bloco: string;
  unidade: string;
  origem: string; // "fonte:<nome>", "formula" ou "fixo"
  formula: string | null;
  valor: number | null;
  erro: string | null;
}

export interface RegistroAtualizacao {
  horario: string;
  fonte: string;
  celula: string;
  anterior: number | null;
  novo: number;
}

export interface Resultado {
  titulo: string;
  celulas: CelulaResultado[];
  registro: RegistroAtualizacao[];
  estatisticas: {
    celulas: number;
    formulas: number;
    atualizacoes: number;
    valoresAplicados: number;
    erros: number;
    ultimaAtualizacao: string | null;
  };
}

const NOME_RE = /^[a-z][a-z0-9_]*$/;
const FUNCOES = new Set(["SOMA", "MEDIA", "MIN", "MAX"]);

export function formatarNumero(n: number): string {
  const r = Math.round(n * 100) / 100;
  const s = Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0$/, "");
  return s.replace(".", ",");
}

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function validarPlanilha(dados: unknown): PlanilhaDef {
  if (!ehObjeto(dados)) throw new ErroPlanilha("planilha precisa ser um objeto JSON");
  if (!Array.isArray(dados.celulas) || dados.celulas.length === 0) {
    throw new ErroPlanilha("planilha precisa de uma lista 'celulas' não vazia");
  }
  const nomes = new Set<string>();
  const celulas: CelulaDef[] = dados.celulas.map((bruta, i) => {
    if (!ehObjeto(bruta)) throw new ErroPlanilha(`celulas[${i}] precisa ser um objeto`);
    const nome = bruta.nome;
    if (typeof nome !== "string" || !NOME_RE.test(nome)) {
      throw new ErroPlanilha(`celulas[${i}].nome inválido (use minúsculas, dígitos e _): ${String(nome)}`);
    }
    if (nomes.has(nome)) throw new ErroPlanilha(`célula duplicada: ${nome}`);
    nomes.add(nome);
    const temFormula = typeof bruta.formula === "string" && bruta.formula.length > 0;
    const temFonte = typeof bruta.fonte === "string" && bruta.fonte.length > 0;
    const temValor = typeof bruta.valor === "number" && Number.isFinite(bruta.valor);
    if ([temFormula, temFonte, temValor].filter(Boolean).length !== 1) {
      throw new ErroPlanilha(`célula ${nome}: informe exatamente um de formula, fonte ou valor`);
    }
    if (temFormula && !(bruta.formula as string).trim().startsWith("=")) {
      throw new ErroPlanilha(`célula ${nome}: fórmula precisa começar com =`);
    }
    return {
      nome,
      bloco: typeof bruta.bloco === "string" ? bruta.bloco : "Geral",
      unidade: typeof bruta.unidade === "string" ? bruta.unidade : "",
      fonte: temFonte ? (bruta.fonte as string) : undefined,
      valor: temValor ? (bruta.valor as number) : undefined,
      formula: temFormula ? (bruta.formula as string) : undefined,
    };
  });
  const atualizacoes: Atualizacao[] = [];
  if (dados.atualizacoes !== undefined) {
    if (!Array.isArray(dados.atualizacoes)) throw new ErroPlanilha("'atualizacoes' precisa ser uma lista");
    dados.atualizacoes.forEach((bruta, i) => {
      if (!ehObjeto(bruta)) throw new ErroPlanilha(`atualizacoes[${i}] precisa ser um objeto`);
      if (typeof bruta.fonte !== "string" || !bruta.fonte) {
        throw new ErroPlanilha(`atualizacoes[${i}].fonte é obrigatória`);
      }
      if (typeof bruta.horario !== "string" || !bruta.horario) {
        throw new ErroPlanilha(`atualizacoes[${i}].horario é obrigatório (horário da fonte)`);
      }
      if (!ehObjeto(bruta.valores)) throw new ErroPlanilha(`atualizacoes[${i}].valores precisa ser um objeto`);
      const valores: Record<string, number> = {};
      for (const [k, v] of Object.entries(bruta.valores)) {
        if (typeof v !== "number" || !Number.isFinite(v)) {
          throw new ErroPlanilha(`atualizacoes[${i}].valores.${k} precisa ser um número`);
        }
        valores[k] = v;
      }
      atualizacoes.push({ fonte: bruta.fonte, horario: bruta.horario, valores });
    });
  }
  return {
    titulo: typeof dados.titulo === "string" ? dados.titulo : "Planilha Viva",
    celulas,
    atualizacoes,
  };
}

// ---- parser de fórmulas -------------------------------------------------
// Gramática: = expr; expr = termo (('+'|'-') termo)*;
// termo = fator (('*'|'/') fator)*;
// fator = número | célula | FUNCAO(arg;arg;...) | '(' expr ')' | '-' fator

type Token =
  | { tipo: "numero"; valor: number }
  | { tipo: "nome"; valor: string }
  | { tipo: "simbolo"; valor: string };

function tokenizar(texto: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    if (/\s/.test(c)) { i++; continue; }
    if ("+-*/();,".includes(c)) { tokens.push({ tipo: "simbolo", valor: c }); i++; continue; }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < texto.length && /[0-9.]/.test(texto[j])) j++;
      const bruto = texto.slice(i, j);
      const valor = Number(bruto);
      if (!Number.isFinite(valor)) throw new ErroPlanilha("#FORMULA!");
      tokens.push({ tipo: "numero", valor });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < texto.length && /[A-Za-z0-9_]/.test(texto[j])) j++;
      tokens.push({ tipo: "nome", valor: texto.slice(i, j) });
      i = j;
      continue;
    }
    throw new ErroPlanilha("#FORMULA!");
  }
  return tokens;
}

class Avaliador {
  private pos = 0;
  private tokens: Token[];
  private resolver: (nome: string) => number;
  constructor(tokens: Token[], resolver: (nome: string) => number) {
    this.tokens = tokens;
    this.resolver = resolver;
  }

  private espiar(): Token | undefined { return this.tokens[this.pos]; }
  private consumir(): Token | undefined { return this.tokens[this.pos++]; }

  avaliar(): number {
    const v = this.expr();
    if (this.pos !== this.tokens.length) throw new ErroPlanilha("#FORMULA!");
    return v;
  }

  private expr(): number {
    let v = this.termo();
    for (;;) {
      const t = this.espiar();
      if (t?.tipo === "simbolo" && (t.valor === "+" || t.valor === "-")) {
        this.consumir();
        const d = this.termo();
        v = t.valor === "+" ? v + d : v - d;
      } else return v;
    }
  }

  private termo(): number {
    let v = this.fator();
    for (;;) {
      const t = this.espiar();
      if (t?.tipo === "simbolo" && (t.valor === "*" || t.valor === "/")) {
        this.consumir();
        const d = this.fator();
        if (t.valor === "/") {
          if (d === 0) throw new ErroPlanilha("#DIV/0!");
          v = v / d;
        } else v = v * d;
      } else return v;
    }
  }

  private fator(): number {
    const t = this.consumir();
    if (!t) throw new ErroPlanilha("#FORMULA!");
    if (t.tipo === "simbolo" && t.valor === "-") return -this.fator();
    if (t.tipo === "simbolo" && t.valor === "(") {
      const v = this.expr();
      const fecha = this.consumir();
      if (fecha?.tipo !== "simbolo" || fecha.valor !== ")") throw new ErroPlanilha("#FORMULA!");
      return v;
    }
    if (t.tipo === "numero") return t.valor;
    if (t.tipo === "nome") {
      const maiusculo = t.valor.toUpperCase();
      const prox = this.espiar();
      if (FUNCOES.has(maiusculo) && prox?.tipo === "simbolo" && prox.valor === "(") {
        this.consumir(); // (
        const args: number[] = [this.expr()];
        for (;;) {
          const sep = this.espiar();
          if (sep?.tipo === "simbolo" && (sep.valor === ";" || sep.valor === ",")) {
            this.consumir();
            args.push(this.expr());
          } else break;
        }
        const fecha = this.consumir();
        if (fecha?.tipo !== "simbolo" || fecha.valor !== ")") throw new ErroPlanilha("#FORMULA!");
        if (maiusculo === "SOMA") return args.reduce((a, b) => a + b, 0);
        if (maiusculo === "MEDIA") return args.reduce((a, b) => a + b, 0) / args.length;
        if (maiusculo === "MIN") return Math.min(...args);
        return Math.max(...args);
      }
      return this.resolver(t.valor);
    }
    throw new ErroPlanilha("#FORMULA!");
  }
}

// ---- recálculo ----------------------------------------------------------

export function recalcular(def: PlanilhaDef): Resultado {
  const porNome = new Map(def.celulas.map((c) => [c.nome, c]));
  const valoresFonte = new Map<string, number>();
  const registro: RegistroAtualizacao[] = [];

  for (const atualizacao of def.atualizacoes ?? []) {
    for (const [nome, novo] of Object.entries(atualizacao.valores)) {
      const celula = porNome.get(nome);
      if (!celula) throw new ErroPlanilha(`atualização da fonte ${atualizacao.fonte} cita célula inexistente: ${nome}`);
      if (celula.fonte !== atualizacao.fonte) {
        throw new ErroPlanilha(
          `célula ${nome} não é alimentada pela fonte ${atualizacao.fonte}` +
            (celula.fonte ? ` (é da fonte ${celula.fonte})` : " (não é célula de fonte)"),
        );
      }
      registro.push({
        horario: atualizacao.horario,
        fonte: atualizacao.fonte,
        celula: nome,
        anterior: valoresFonte.has(nome) ? (valoresFonte.get(nome) as number) : null,
        novo,
      });
      valoresFonte.set(nome, novo);
    }
    // fórmulas são recalculadas a cada atualização (estado final abaixo
    // reflete a última; o recálculo intermediário valida ciclos/erros
    // cedo, mas erros de célula não interrompem as próximas regas).
    calcularCelulas(def, valoresFonte);
  }

  const celulas = calcularCelulas(def, valoresFonte);
  const atualizacoes = def.atualizacoes ?? [];
  return {
    titulo: def.titulo ?? "Planilha Viva",
    celulas,
    registro,
    estatisticas: {
      celulas: celulas.length,
      formulas: celulas.filter((c) => c.origem === "formula").length,
      atualizacoes: atualizacoes.length,
      valoresAplicados: registro.length,
      erros: celulas.filter((c) => c.erro !== null).length,
      ultimaAtualizacao: atualizacoes.length ? atualizacoes[atualizacoes.length - 1].horario : null,
    },
  };
}

function calcularCelulas(def: PlanilhaDef, valoresFonte: Map<string, number>): CelulaResultado[] {
  const porNome = new Map(def.celulas.map((c) => [c.nome, c]));
  const cache = new Map<string, { valor: number | null; erro: string | null }>();
  const pilha: string[] = [];

  function resolver(nome: string): number {
    const celula = porNome.get(nome);
    if (!celula) throw new ErroPlanilha("#REF!");
    const r = calcular(nome);
    if (r.erro) throw new ErroPlanilha(r.erro);
    return r.valor as number;
  }

  function calcular(nome: string): { valor: number | null; erro: string | null } {
    const pronto = cache.get(nome);
    if (pronto) return pronto;
    if (pilha.includes(nome)) return { valor: null, erro: "#CICLO!" };
    const celula = porNome.get(nome) as CelulaDef;
    let resultado: { valor: number | null; erro: string | null };
    if (celula.formula) {
      pilha.push(nome);
      try {
        const tokens = tokenizar(celula.formula.trim().slice(1));
        resultado = { valor: new Avaliador(tokens, resolver).avaliar(), erro: null };
      } catch (e) {
        resultado = { valor: null, erro: e instanceof ErroPlanilha ? e.message : "#FORMULA!" };
      } finally {
        pilha.pop();
      }
    } else if (celula.fonte) {
      resultado = valoresFonte.has(nome)
        ? { valor: valoresFonte.get(nome) as number, erro: null }
        : { valor: null, erro: "#SEM_DADOS" };
    } else {
      resultado = { valor: celula.valor as number, erro: null };
    }
    // não cacheia erro de ciclo detectado no meio da pilha para a
    // célula que apenas referencia o ciclo: ela recebe #CICLO! pelo
    // resolver, que é o comportamento esperado e estável.
    cache.set(nome, resultado);
    return resultado;
  }

  return def.celulas.map((celula) => {
    const r = calcular(celula.nome);
    return {
      nome: celula.nome,
      bloco: celula.bloco ?? "Geral",
      unidade: celula.unidade ?? "",
      origem: celula.formula ? "formula" : celula.fonte ? `fonte:${celula.fonte}` : "fixo",
      formula: celula.formula ?? null,
      valor: r.valor,
      erro: r.erro,
    };
  });
}

// ---- CSV ----------------------------------------------------------------

function campoCsv(s: string): string {
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportarCsv(resultado: Resultado): string {
  const linhas = ["celula;bloco;valor;unidade;origem;formula_ou_erro"];
  for (const c of resultado.celulas) {
    linhas.push(
      [
        campoCsv(c.nome),
        campoCsv(c.bloco),
        c.valor === null ? "" : formatarNumero(c.valor),
        campoCsv(c.unidade),
        campoCsv(c.origem),
        campoCsv(c.erro ?? c.formula ?? ""),
      ].join(";"),
    );
  }
  return linhas.join("\n") + "\n";
}

export function relatorioTexto(resultado: Resultado): string {
  const linhas: string[] = [`Planilha: ${resultado.titulo}`];
  let blocoAtual = "";
  for (const c of resultado.celulas) {
    if (c.bloco !== blocoAtual) {
      blocoAtual = c.bloco;
      linhas.push(`[${blocoAtual}]`);
    }
    const valor = c.erro ?? `${formatarNumero(c.valor as number)}${c.unidade ? " " + c.unidade : ""}`;
    const detalhe = c.formula ? `  ${c.formula}` : `  (${c.origem})`;
    linhas.push(`  ${c.nome.padEnd(16)} ${valor.padStart(12)}${detalhe}`);
  }
  const e = resultado.estatisticas;
  linhas.push(
    `Células: ${e.celulas} · fórmulas: ${e.formulas} · atualizações: ${e.atualizacoes} · ` +
      `valores aplicados: ${e.valoresAplicados} · erros: ${e.erros}`,
  );
  if (e.ultimaAtualizacao) linhas.push(`Última atualização da fonte: ${e.ultimaAtualizacao}`);
  if (resultado.registro.length) {
    linhas.push("Registro de atualizações (horário da fonte):");
    for (const r of resultado.registro) {
      const antes = r.anterior === null ? "—" : formatarNumero(r.anterior);
      linhas.push(`  ${r.horario}  ${r.fonte}  ${r.celula}: ${antes} → ${formatarNumero(r.novo)}`);
    }
  }
  return linhas.join("\n");
}
