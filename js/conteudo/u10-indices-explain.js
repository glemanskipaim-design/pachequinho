// Índices, EXPLAIN e otimização
const PLANO = (consulta) => `CREATE TEMP TABLE _plano (linha text);
DO $$ DECLARE r record; BEGIN
  FOR r IN EXECUTE $q$EXPLAIN ${consulta}$q$ LOOP
    INSERT INTO _plano VALUES (r."QUERY PLAN");
  END LOOP;
END $$;
SELECT bool_or(linha ~ 'Index|Bitmap') AS usa_indice,
       bool_or(linha ~ 'Seq Scan on acesso_log') AS varre_tabela_toda
FROM _plano;`;

const CONSULTA_DIA = "SELECT * FROM acesso_log WHERE momento >= '2026-11-01' AND momento < '2026-11-02'";

export default {
  id: 'u10',
  titulo: 'Índices e EXPLAIN',
  cor: '#6d9bd6',
  conceitos: {
    indice: 'Quando indexar',
    explain: 'Ler um EXPLAIN',
    avancado: 'Composto, parcial, expressão',
  },
  guia: [
    '<b>Índice é o catálogo da biblioteca</b>: sem ele, ler os 82.000 exemplares para achar um; com ele, direto ao registro. <b>Toda escrita paga o índice</b> (INSERT, UPDATE e DELETE mantêm o índice atualizado).',
    '<b>Indexe o que você procura</b>: colunas de <b>WHERE</b> frequente, de <b>JOIN</b> (toda FK é candidata, e o PostgreSQL não cria esse índice sozinho) e de <b>ORDER BY</b>. "Que consulta o sistema faz mais? Que índice ela pede?"',
    '<b>Quando não indexar</b>: tabela pequena (o custo de manter supera o ganho; o planejador nem usa) e coluna com valor muito repetido (booleano, status com 3 valores).',
    '<b>EXPLAIN</b> mostra o plano <b>estimado</b>, sem executar. <b>EXPLAIN ANALYZE</b> executa de verdade e mostra o tempo real: num UPDATE/DELETE, rode dentro de BEGIN ... ROLLBACK.',
    '<b>Lendo o plano</b>: <code>Seq Scan</code> = lê a tabela toda · <code>Index Scan</code> = vai pelo índice · <code>Bitmap Heap Scan</code> = índice marca as páginas, depois lê · <code>Index Only Scan</code> = responde só com o índice. <code>cost=inicial..total</code> (unidade arbitrária, para comparar planos), <code>rows</code> = linhas estimadas.',
    '<b>Índice composto</b> <code>(a, b)</code> serve para filtro em <code>a</code> ou em <code>a e b</code>, mas não bem para só <code>b</code> (regra do prefixo à esquerda). Ponha primeiro a coluna de igualdade mais usada.',
    '<b>Índice parcial</b>: <code>CREATE INDEX ... WHERE status = \'Ativo\'</code>, menor, só para o subconjunto que a consulta procura. <b>Índice de expressão</b>: <code>CREATE INDEX ON usuario (lower(email))</code> para <code>WHERE lower(email) = ...</code>; função aplicada na coluna "mata" o índice simples.',
    '<code>LIKE \'abc%\'</code> pode usar B-tree (com operador de padrão); <code>LIKE \'%abc\'</code> não. Busca textual com acento: <code>tsvector</code> + índice <b>GIN</b> (a base de uma boa busca textual). <code>ANALYZE</code> atualiza as estatísticas que o planejador usa.',
  ],
  licoes: [
    {
      id: 'u10l1',
      titulo: 'Quando indexar',
      exercicios: [
        {
          id: 'u10e01', concept: 'indice', type: 'mc',
          prompt: 'Qual coluna da biblioteca é a melhor candidata a índice?',
          opcoes: [
            { t: '<code>emprestimo.id_usuario</code>: FK usada em JOIN e em "empréstimos deste usuário"', ok: true, por: 'WHERE e JOIN frequentes, alta cardinalidade: o caso típico.' },
            { t: '<code>usuario.e_menor</code>', por: 'Booleano: valor repetido demais, o índice raramente ajuda.' },
            { t: '<code>editora.cidade</code> (6 editoras)', por: 'Tabela pequena: o planejador lê tudo mais rápido do que consulta o índice.' },
            { t: '<code>multa.status</code> com 2 valores', por: 'Baixa cardinalidade.' },
          ],
        },
        {
          id: 'u10e02', concept: 'indice', type: 'mc',
          prompt: 'Qual o custo de criar índice em toda coluna "por garantia"?',
          opcoes: [
            { t: 'Toda escrita fica mais cara, e o banco ocupa mais espaço', ok: true, por: 'Cada INSERT/UPDATE/DELETE atualiza todos os índices da tabela.' },
            { t: 'Nenhum: índice só acelera', por: 'Acelera leitura, mas encarece escrita.' },
            { t: 'As consultas ficam erradas', por: 'Índice não muda resultado, só caminho.' },
            { t: 'Proíbe UPDATE na coluna', por: 'Não proíbe nada.' },
          ],
        },
        {
          id: 'u10e03', concept: 'indice', type: 'sql',
          prompt: 'A consulta mais frequente do log é "acessos de um dia": <code>' + CONSULTA_DIA + '</code>. Hoje ela faz Seq Scan nas 20.000 linhas. Crie o índice que a faz usar índice.',
          starter: '-- CREATE INDEX nome ON tabela (coluna);\n',
          solution: 'CREATE INDEX idx_acesso_momento ON acesso_log (momento);',
          check: PLANO(CONSULTA_DIA),
          alternativas: ['CREATE INDEX ON acesso_log (momento, id_usuario);'],
          erradas: ['CREATE INDEX ON acesso_log (id_usuario);', 'CREATE INDEX ON acesso_log (acao);'],
          hint: 'Qual coluna está no WHERE?',
          exp: 'A conferência roda o EXPLAIN e procura Index/Bitmap no plano. Antes: Seq Scan, custo ~432. Depois: Index Scan, custo ~13.',
        },
        {
          id: 'u10e04', concept: 'indice', type: 'sql',
          prompt: 'Crie um índice para a FK <code>emprestimo.id_exemplar</code> (o PostgreSQL não cria sozinho).',
          starter: '',
          solution: 'CREATE INDEX idx_emprestimo_exemplar ON emprestimo (id_exemplar);',
          check: "SELECT count(*) > 0 AS tem_indice\nFROM pg_indexes\nWHERE tablename = 'emprestimo' AND indexdef LIKE '%(id_exemplar)%';",
          hint: 'CREATE INDEX nome ON tabela (coluna);',
        },
        {
          id: 'u10e05', concept: 'indice', type: 'mc',
          prompt: 'A tabela <code>editora</code> (6 linhas) tem índice em <code>nome</code>, mas o EXPLAIN de <code>WHERE nome = \'Rocco\'</code> mostra Seq Scan. Isso é problema?',
          opcoes: [
            { t: 'Não: em tabela pequena, ler tudo é mais barato que ir pelo índice', ok: true, por: 'O planejador escolhe pelo custo estimado.' },
            { t: 'Sim: o índice está corrompido', por: 'É a escolha normal do planejador.' },
            { t: 'Sim: falta ANALYZE', por: 'Mesmo com estatísticas, 6 linhas cabem numa página.' },
            { t: 'Sim: precisa de índice composto', por: 'Não muda nada numa tabela tão pequena.' },
          ],
        },
      ],
    },
    {
      id: 'u10l2',
      titulo: 'Lendo o EXPLAIN',
      exercicios: [
        {
          id: 'u10e06', concept: 'explain', type: 'mc',
          prompt: 'O que este plano diz?',
          code: "Seq Scan on acesso_log  (cost=0.00..432.00 rows=206 width=23)\n  Filter: ((momento >= '2026-11-01') AND (momento < '2026-11-02'))",
          opcoes: [
            { t: 'Lê a tabela toda e filtra; estima 206 linhas no resultado', ok: true, por: 'Seq Scan com Filter = varredura completa. rows é a estimativa de linhas devolvidas.' },
            { t: 'Usa o índice de momento', por: 'Usaria "Index Scan using ...".' },
            { t: 'Levou 432 ms', por: 'cost é unidade arbitrária, não milissegundo. Tempo real só com ANALYZE.' },
            { t: 'Leu só 206 linhas', por: 'Leu todas para devolver ~206.' },
          ],
        },
        {
          id: 'u10e07', concept: 'explain', type: 'mc',
          prompt: 'Qual a diferença entre <code>EXPLAIN</code> e <code>EXPLAIN ANALYZE</code>?',
          opcoes: [
            { t: 'EXPLAIN só estima o plano; EXPLAIN ANALYZE executa a consulta e mostra o tempo real', ok: true, por: 'Por isso EXPLAIN ANALYZE num DELETE apaga de verdade.' },
            { t: 'São iguais', por: 'O ANALYZE executa.' },
            { t: 'EXPLAIN ANALYZE só funciona em SELECT', por: 'Funciona em INSERT/UPDATE/DELETE também, e executa.' },
            { t: 'EXPLAIN ANALYZE cria índices', por: 'Não cria nada.' },
          ],
        },
        {
          id: 'u10e08', concept: 'explain', type: 'sql',
          prompt: 'Meça o DELETE dos acessos de setembro com <code>EXPLAIN ANALYZE</code> <b>sem apagar nada de verdade</b>. A conferência conta as linhas que sobraram no log.',
          starter: "EXPLAIN ANALYZE\nDELETE FROM acesso_log WHERE momento < '2026-10-01';",
          solution: "BEGIN;\nEXPLAIN ANALYZE\nDELETE FROM acesso_log WHERE momento < '2026-10-01';\nROLLBACK;",
          check: 'SELECT count(*) AS linhas_no_log FROM acesso_log;',
          hint: 'O código inicial apaga de verdade. Envolva com BEGIN; ... ROLLBACK;',
          exp: 'O EXPLAIN ANALYZE executou o DELETE (você vê o tempo real), e o ROLLBACK desfez: continuam 20.000 linhas.',
        },
        {
          id: 'u10e09', concept: 'explain', type: 'order',
          prompt: 'Do caminho que <b>lê mais</b> ao que <b>lê menos</b> para achar poucas linhas numa tabela grande:',
          pieces: ['Seq Scan', 'Bitmap Heap Scan', 'Index Scan', 'Index Only Scan'],
          exp: 'Index Only Scan nem visita a tabela: a resposta está toda no índice.',
        },
        {
          id: 'u10e10', concept: 'explain', type: 'mc',
          prompt: 'O plano estimou <code>rows=5</code>, mas o <code>EXPLAIN ANALYZE</code> mostra <code>actual rows=18000</code>. O que fazer primeiro?',
          opcoes: [
            { t: 'Rodar ANALYZE na tabela para atualizar as estatísticas', ok: true, por: 'Estimativa muito errada = estatística velha, e o planejador escolhe mal.' },
            { t: 'Apagar todos os índices', por: 'Não resolve a estimativa.' },
            { t: 'Trocar para FLOAT', por: 'Não tem relação.' },
            { t: 'Aumentar o VARCHAR', por: 'Não tem relação.' },
          ],
        },
      ],
    },
    {
      id: 'u10l3',
      titulo: 'Índices avançados',
      exercicios: [
        {
          id: 'u10e11', concept: 'avancado', type: 'mc',
          prompt: 'Existe o índice <code>(id_usuario, momento)</code>. Qual consulta <b>não</b> aproveita bem esse índice?',
          opcoes: [
            { t: "<code>WHERE momento &gt;= '2026-11-01'</code> (só a segunda coluna)", ok: true, por: 'Regra do prefixo à esquerda: o índice está ordenado primeiro por id_usuario.' },
            { t: '<code>WHERE id_usuario = 3</code>', por: 'Primeira coluna: aproveita.' },
            { t: "<code>WHERE id_usuario = 3 AND momento &gt;= '2026-11-01'</code>", por: 'As duas colunas, na ordem: o caso ideal.' },
            { t: '<code>WHERE id_usuario = 3 ORDER BY momento</code>', por: 'Aproveita até a ordenação.' },
          ],
        },
        {
          id: 'u10e12', concept: 'avancado', type: 'mc',
          prompt: 'Há índice em <code>usuario.email</code>, mas a consulta é <code>WHERE lower(email) = \'ana.silva@email.com\'</code>. O índice ajuda?',
          opcoes: [
            { t: 'Não: a função na coluna impede o índice simples. Crie <code>CREATE INDEX ON usuario (lower(email))</code>', ok: true, por: 'Índice de expressão guarda exatamente o valor que a consulta compara.' },
            { t: 'Sim, normalmente', por: 'O índice guarda email, não lower(email).' },
            { t: 'Sim, se for UNIQUE', por: 'UNIQUE não muda isso.' },
            { t: 'Só com LIKE', por: 'LIKE não resolve a função na coluna.' },
          ],
        },
        {
          id: 'u10e13', concept: 'avancado', type: 'mc',
          prompt: "Quase toda consulta do balcão é <code>WHERE status = 'Ativo'</code>, e os ativos são 5% dos empréstimos. Que índice é o mais enxuto?",
          opcoes: [
            { t: "Índice parcial: <code>CREATE INDEX ON emprestimo (id_usuario) WHERE status = 'Ativo'</code>", ok: true, por: 'Só indexa o subconjunto que a consulta procura: menor e mais barato de manter.' },
            { t: 'Índice em status', por: 'Baixa cardinalidade: ajuda pouco e indexa as 95% que ninguém procura.' },
            { t: 'Índice em todas as colunas', por: 'Caro para escrever e desnecessário.' },
            { t: 'Nenhum', por: 'Com tabela grande, a consulta frequente pede índice.' },
          ],
        },
        {
          id: 'u10e14', concept: 'avancado', type: 'mc',
          prompt: "Qual busca <b>não</b> consegue usar um índice B-tree na coluna titulo?",
          opcoes: [
            { t: "<code>WHERE titulo LIKE '%Banco%'</code>", ok: true, por: 'Com % no começo, não há prefixo para buscar na árvore. Para isso: tsvector/GIN ou trigramas.' },
            { t: "<code>WHERE titulo = 'Dom Casmurro'</code>", por: 'Igualdade é o caso clássico do B-tree.' },
            { t: "<code>WHERE titulo LIKE 'Dom%'</code>", por: 'Prefixo fixo pode usar B-tree (com operador de padrão/collation C).' },
            { t: "<code>ORDER BY titulo</code>", por: 'B-tree já está ordenado.' },
          ],
        },
        {
          id: 'u10e15', concept: 'avancado', type: 'mc',
          prompt: 'Um portal precisa achar a frase "sigilo profissional" em 5.551 páginas, ignorando acento e plural, em até 2 s. Qual recurso?',
          opcoes: [
            { t: '<code>tsvector</code> com índice <b>GIN</b> (full-text search)', ok: true, por: 'É o caminho para busca textual rápida: o GIN indexa as palavras normalizadas.' },
            { t: "<code>LIKE '%sigilo%'</code>", por: 'Varre tudo e não trata acento nem plural.' },
            { t: 'Índice B-tree no texto da página', por: 'B-tree não acha palavra no meio do texto.' },
            { t: 'Uma coluna JSONB', por: 'Não resolve busca textual.' },
          ],
        },
      ],
    },
  ],
};
