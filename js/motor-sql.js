// Motor SQL: um PostgreSQL de verdade (PGlite) que roda no navegador e no Node.
// Cada correção usa uma instância nova, carregada de uma cópia do banco de treino,
// para o SQL do aluno (DROP, DELETE sem WHERE, COMMIT...) nunca estragar o próximo exercício.

const TIPOS_COMO_TEXTO = [1082, 1114, 1184, 1083, 1266, 1186]; // date, timestamp, timestamptz, time, timetz, interval

function opcoesPGlite() {
  const parsers = {};
  for (const tipo of TIPOS_COMO_TEXTO) parsers[tipo] = (valor) => valor;
  return { parsers };
}

export async function criarMotor(PGlite, seedSql) {
  const base = await PGlite.create(opcoesPGlite());
  await base.exec(seedSql);
  const copia = await base.dumpDataDir('none');
  await base.close();

  let reserva = null;
  const novaInstancia = async () => {
    const db = await PGlite.create({ ...opcoesPGlite(), loadDataDir: copia });
    await db.exec("SET timezone TO 'America/Sao_Paulo'"); // o PGlite não guarda o ALTER DATABASE na cópia
    return db;
  };

  async function pegarInstancia() {
    const pronta = reserva || novaInstancia();
    reserva = novaInstancia(); // deixa a próxima aquecendo
    return pronta;
  }

  // Roda vários trechos em sequência numa instância limpa. Para no primeiro erro.
  async function rodarEtapas(etapas) {
    const db = await pegarInstancia();
    const saida = { ok: true, resultados: [], erro: null, etapaComErro: null };
    try {
      for (const etapa of etapas) {
        if (!etapa.sql || !etapa.sql.trim()) continue;
        try {
          const res = await db.exec(etapa.sql);
          saida.resultados = res.map(paraTabela);
          saida.ultima = ultimaTabela(saida.resultados) || saida.ultima || null;
          if (etapa.nome === 'aluno') saida.ultimaDoAluno = saida.ultima;
        } catch (e) {
          saida.ok = false;
          saida.erro = traduzirErro(e);
          saida.etapaComErro = etapa.nome;
          break;
        }
      }
    } finally {
      db.close().catch(() => {});
    }
    return saida;
  }

  const cacheGabarito = new Map();

  async function gabarito(ex) {
    if (cacheGabarito.has(ex.id)) return cacheGabarito.get(ex.id);
    const r = await rodarEtapas([
      { nome: 'preparo', sql: ex.setup },
      { nome: 'aluno', sql: ex.solution },
      { nome: 'conferencia', sql: ex.check },
    ]);
    cacheGabarito.set(ex.id, r);
    return r;
  }

  // Corrige um exercício de SQL: roda preparo + código do aluno + conferência e compara com o gabarito.
  async function corrigir(ex, codigo) {
    const esperado = await gabarito(ex);
    if (!esperado.ok) {
      return { certo: false, problemaNoGabarito: true, mensagem: `Gabarito com erro: ${esperado.erro.mensagem}` };
    }
    const obtido = await rodarEtapas([
      { nome: 'preparo', sql: ex.setup },
      { nome: 'aluno', sql: codigo },
      { nome: 'conferencia', sql: ex.check },
    ]);
    const tabelaEsperada = esperado.ultima;
    if (!obtido.ok) {
      return { certo: false, erro: obtido.erro, etapaComErro: obtido.etapaComErro, esperado: tabelaEsperada, obtidoDoAluno: obtido.ultimaDoAluno };
    }
    const comparacao = compararTabelas(obtido.ultima, tabelaEsperada, !!ex.ordered);
    return { certo: comparacao.igual, motivo: comparacao.motivo, esperado: tabelaEsperada, obtido: obtido.ultima };
  }

  // Só executa (botão "Executar"): preparo + código, mostra o que o código do aluno devolveu.
  async function executar(codigo, setup) {
    return rodarEtapas([{ nome: 'preparo', sql: setup }, { nome: 'aluno', sql: codigo }]);
  }

  // Console livre: uma instância que persiste entre comandos até ser resetada.
  let consoleDb = null;
  async function console_(sql) {
    if (!consoleDb) consoleDb = await novaInstancia();
    try {
      const res = await consoleDb.exec(sql);
      return { ok: true, resultados: res.map(paraTabela) };
    } catch (e) {
      return { ok: false, erro: traduzirErro(e) };
    }
  }
  async function resetarConsole() {
    if (consoleDb) await consoleDb.close().catch(() => {});
    consoleDb = null;
  }

  async function fechar() {
    await resetarConsole();
    if (reserva) (await reserva).close().catch(() => {});
    reserva = null;
  }

  return { corrigir, executar, gabarito, console: console_, resetarConsole, fechar };
}

function paraTabela(res) {
  return {
    colunas: (res.fields || []).map((f) => f.name),
    linhas: (res.rows || []).map((linha) => (res.fields || []).map((f) => linha[f.name])),
    afetadas: res.affectedRows,
  };
}

function ultimaTabela(resultados) {
  for (let i = resultados.length - 1; i >= 0; i--) {
    if (resultados[i].colunas.length) return resultados[i];
  }
  return null;
}

export function normalizarValor(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return String(Number(v.toFixed(6)));
  if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'string') {
    const t = v.trim();
    if (/^-?\d+(\.\d+)?$/.test(t)) return String(Number(Number(t).toFixed(6)));
    return t;
  }
  return JSON.stringify(v);
}

export function compararTabelas(obtida, esperada, ordenado) {
  if (!esperada) return { igual: true };
  if (!obtida) return { igual: false, motivo: 'Seu código não devolveu nenhuma tabela de resultado.' };
  if (obtida.colunas.length !== esperada.colunas.length) {
    return {
      igual: false,
      motivo: `Seu resultado tem ${obtida.colunas.length} coluna(s); o esperado tem ${esperada.colunas.length} (${esperada.colunas.join(', ')}).`,
    };
  }
  if (obtida.linhas.length !== esperada.linhas.length) {
    return { igual: false, motivo: `Seu resultado tem ${obtida.linhas.length} linha(s); o esperado tem ${esperada.linhas.length}.` };
  }
  const chave = (linha) => JSON.stringify(linha.map(normalizarValor));
  const a = obtida.linhas.map(chave);
  const b = esperada.linhas.map(chave);
  if (ordenado) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        const mesmoConjunto = [...a].sort().join('|') === [...b].sort().join('|');
        return {
          igual: false,
          motivo: mesmoConjunto
            ? 'As linhas estão certas, mas a ordem não. Confira o ORDER BY pedido no enunciado.'
            : `A linha ${i + 1} é diferente da esperada.`,
        };
      }
    }
    return { igual: true };
  }
  const sa = [...a].sort();
  const sb = [...b].sort();
  for (let i = 0; i < sa.length; i++) {
    if (sa[i] !== sb[i]) return { igual: false, motivo: 'Algumas linhas do seu resultado não batem com as esperadas.' };
  }
  return { igual: true };
}

const DICAS_POR_CODIGO = {
  '42601': 'Erro de sintaxe: confira vírgulas, parênteses, aspas simples e a ordem das cláusulas.',
  '42P01': 'Tabela não encontrada: confira o nome (singular, minúsculo, sem acento) no painel "Tabelas".',
  '42703': 'Coluna não encontrada: confira o nome no painel "Tabelas" ou o alias usado.',
  '42803': 'Toda coluna do SELECT que não está numa função de agregação precisa estar no GROUP BY.',
  '42883': 'Função ou operador inexistente para esses tipos. Talvez falte um cast (::date, ::numeric) ou a função ainda não foi criada.',
  '23505': 'Violação de UNIQUE/PK: esse valor (ou par de valores) já existe.',
  '23503': 'Violação de FK: o registro referenciado não existe, ou há filhos impedindo o DELETE (RESTRICT).',
  '23514': 'Violação de CHECK: o valor não passa na regra da coluna.',
  '23502': 'Violação de NOT NULL: faltou preencher uma coluna obrigatória.',
  '25P02': 'A transação foi abortada por um erro anterior; até um ROLLBACK, o PostgreSQL ignora os comandos.',
  '42P07': 'Esse objeto já existe. Use outro nome ou CREATE OR REPLACE (para functions/procedures/triggers).',
  '42809': 'Tipo de objeto errado: procedure se chama com CALL, function dentro de SELECT.',
  '2BP01': 'Há objetos que dependem deste. DROP ... CASCADE apagaria os dependentes junto.',
  'P0001': 'Um RAISE EXCEPTION interrompeu o comando.',
};

export function traduzirErro(e) {
  const codigo = e && e.code ? String(e.code) : null;
  return {
    mensagem: (e && e.message) || String(e),
    codigo,
    dica: codigo ? DICAS_POR_CODIGO[codigo] || null : null,
  };
}
