import u01 from './u01-normalizacao.js';
import u02 from './u02-tipos-constraints.js';
import u03 from './u03-ddl-mapeamento.js';
import u04 from './u04-dml.js';
import u05 from './u05-transacoes.js';
import u06 from './u06-select.js';
import u07 from './u07-joins-agregacao.js';
import u08 from './u08-subconsultas-window.js';
import u09 from './u09-procedures-triggers.js';
import u10 from './u10-indices-explain.js';
import u11 from './u11-temporal.js';
import u12 from './u12-sgbd.js';
import u13 from './u13-requisitos.js';
import u14 from './u14-modelo-er.js';
import u15 from './u15-mer-documentacao.js';
import u16 from './u16-algebra.js';

// A trilha: seções em ordem de estudo. Os ids das unidades não seguem a ordem (o progresso salvo depende deles).
export const SECOES = [
  {
    id: 's1',
    titulo: 'Fundamentos',
    descricao: 'Por que bancos de dados existem, requisitos, modelagem conceitual e álgebra relacional.',
    unidades: [u12, u13, u14, u15, u16],
  },
  {
    id: 's2',
    titulo: 'Projeto relacional',
    descricao: 'Do MER às tabelas: mapeamento, DDL, normalização, tipos e constraints.',
    unidades: [u03, u01, u02],
  },
  {
    id: 's3',
    titulo: 'SQL',
    descricao: 'Manipular e consultar dados: DML, transações, SELECT, JOINs, subconsultas e janelas.',
    unidades: [u04, u05, u06, u07, u08],
  },
  {
    id: 's4',
    titulo: 'SQL avançado',
    descricao: 'Lógica no banco, desempenho com índices e dados no tempo.',
    unidades: [u09, u10, u11],
  },
];

export const UNIDADES = SECOES.flatMap((s) => s.unidades);

// Índices de apoio: exercício por id, nome do conceito por id, unidade/seção de cada exercício e numeração.
export function indexar(secoes = SECOES) {
  const exercicios = new Map();
  const conceitos = new Map();
  const unidadeDoExercicio = new Map();
  const secaoDaUnidade = new Map();
  const numeroDaUnidade = new Map();
  let n = 0;
  secoes.forEach((s, i) => {
    for (const u of s.unidades) {
      n += 1;
      secaoDaUnidade.set(u.id, { ...s, numero: i + 1 });
      numeroDaUnidade.set(u.id, n);
      for (const [id, nome] of Object.entries(u.conceitos)) conceitos.set(id, { id, nome, unidade: u.id });
      for (const l of u.licoes) {
        for (const ex of l.exercicios) {
          exercicios.set(ex.id, ex);
          unidadeDoExercicio.set(ex.id, u.id);
        }
      }
    }
  });
  return { exercicios, conceitos, unidadeDoExercicio, secaoDaUnidade, numeroDaUnidade };
}
