// DDL (CREATE/ALTER) e regras de mapeamento MER → tabelas
const COLUNAS = (tabela) => `SELECT c.column_name, c.data_type, c.is_nullable, c.is_identity,
  (SELECT string_agg(tc.constraint_type, ',' ORDER BY tc.constraint_type)
     FROM information_schema.key_column_usage k
     JOIN information_schema.table_constraints tc
       ON tc.constraint_name = k.constraint_name AND tc.table_name = k.table_name
    WHERE k.table_name = '${tabela}' AND k.column_name = c.column_name) AS chaves
FROM information_schema.columns c
WHERE c.table_name = '${tabela}'
ORDER BY c.column_name;`;

const TESTE_SALARIO = `${COLUNAS('funcionario')}`.replace('ORDER BY c.column_name;', `UNION ALL
SELECT 'checks', (SELECT count(*)::text FROM pg_constraint WHERE conrelid = 'funcionario'::regclass AND contype = 'c'), NULL, NULL, NULL
ORDER BY 1;`);

const TESTE_PAGINAS = `CREATE TEMP TABLE _r (n int, resultado text);
DO $$ BEGIN
  BEGIN
    UPDATE livro SET paginas = 0 WHERE id_livro = 1;
    INSERT INTO _r VALUES (1, 'aceitou 0 páginas');
  EXCEPTION WHEN check_violation THEN INSERT INTO _r VALUES (1, 'recusou 0 páginas');
  END;
  BEGIN
    UPDATE livro SET paginas = 256 WHERE id_livro = 1;
    INSERT INTO _r VALUES (2, 'aceitou 256 páginas');
  EXCEPTION WHEN others THEN INSERT INTO _r VALUES (2, 'recusou 256 páginas');
  END;
END $$;
SELECT resultado FROM _r
UNION ALL
SELECT data_type FROM information_schema.columns WHERE table_name = 'livro' AND column_name = 'paginas';`;

export default {
  id: 'u03',
  titulo: 'DDL e mapeamento',
  cor: '#c79a4a',
  conceitos: {
    mapeamento: 'MER → tabelas (FK, N:N)',
    heranca: 'Estratégias de herança',
    create: 'CREATE TABLE',
    alter: 'ALTER e DROP',
  },
  guia: [
    '<b>Toda entidade vira tabela</b>, identificador vira PK. Convenção da disciplina: <code>livro</code>, <code>usuario</code>, <code>emprestimo</code> (singular, minúscula, sem acento).',
    '<b>1:N → a FK mora no lado N</b>: <code>bicicleta.id_cliente → cliente</code>. A <b>cardinalidade mínima</b> decide o NOT NULL da FK (mínimo 1 = NOT NULL).',
    '<b>N:N sempre vira tabela associativa</b> com PK composta pelas duas FKs. O atributo do par mora nela: <code>revisao_peca.preco_cobrado</code>, <code>livro_autor.ordem_autoria</code>.',
    '<b>Multivalorado</b> → tabela própria com PK (dono + valor): <code>cliente_telefone(id_cliente, telefone)</code>. <b>Composto</b> → uma coluna por parte (rua, numero, cidade). <b>Derivado</b> (idade) → não vira coluna, vira cálculo.',
    '<b>1:1</b>: a FK pode ir dos dois lados; coloque onde a participação é obrigatória, com <code>UNIQUE</code>. E pergunte: por que são duas tabelas?',
    '<b>Herança</b>: tabela única + coluna discriminadora (rápida, mas colunas nulas; boa com poucos atributos próprios) · tabela por subclasse (limpa, exige JOIN) · tabela por classe concreta (sem JOIN, duplica atributos do pai).',
    '<b>DDL</b>: <code>CREATE TABLE</code> com <code>GENERATED ALWAYS AS IDENTITY PRIMARY KEY</code>, <code>REFERENCES tabela (coluna)</code>, <code>PRIMARY KEY (a, b)</code>. <b>ALTER TABLE</b>: <code>ADD COLUMN</code>, <code>DROP COLUMN</code>, <code>ADD CONSTRAINT</code>, <code>ALTER COLUMN ... SET NOT NULL</code>, <code>RENAME</code>.',
    'A ordem de criação (e de carga) segue as FKs: primeiro quem é referenciado (editora), depois quem referencia (livro → exemplar → emprestimo → multa).',
    'O PostgreSQL cria índice sozinho para <b>PK e UNIQUE</b>, mas <b>não para FK</b>: o índice da FK é decisão sua.',
  ],
  licoes: [
    {
      id: 'u03l1',
      titulo: 'Onde mora a FK',
      exercicios: [
        {
          id: 'u03e01', concept: 'mapeamento', type: 'mc',
          prompt: 'CLIENTE 1:N BICICLETA (um cliente tem várias bicicletas). Onde fica a FK?',
          opcoes: [
            { t: '<code>bicicleta.id_cliente</code>', ok: true, por: 'O lado N carrega a FK: cada bicicleta aponta para o seu único dono.' },
            { t: '<code>cliente.id_bicicleta</code>', por: 'O cliente tem várias bicicletas; uma coluna só não cabe todas (seria multivalorado).' },
            { t: 'Numa tabela associativa', por: 'Associativa é para N:N.' },
            { t: 'Nas duas tabelas', por: 'Duplica o vínculo e abre espaço para contradição.' },
          ],
        },
        {
          id: 'u03e02', concept: 'mapeamento', type: 'mc',
          prompt: 'REVISAO N:N PECA. Onde mora o <code>preco_cobrado</code> da peça naquela revisão?',
          opcoes: [
            { t: 'Em <code>revisao_peca</code>, com PK (id_revisao, cod_peca)', ok: true, por: 'O preço é do par (aquela peça naquela revisão), um erro clássico de mapeamento.' },
            { t: 'Em <code>peca</code>', por: 'O preço de tabela muda; o cobrado naquela revisão não pode mudar junto.' },
            { t: 'Em <code>revisao</code>', por: 'A revisão tem várias peças, cada uma com seu preço.' },
            { t: 'Em <code>cliente</code>', por: 'Não tem relação direta com o cliente.' },
          ],
        },
        {
          id: 'u03e03', concept: 'mapeamento', type: 'mc',
          prompt: 'No MER, todo LIVRO é publicado por exatamente uma EDITORA, ou seja, (1,1) do lado da editora. O que isso vira na FK <code>livro.id_editora</code>?',
          opcoes: [
            { t: '<code>NOT NULL</code>', ok: true, por: 'Cardinalidade mínima 1 = participação obrigatória = FK NOT NULL.' },
            { t: '<code>UNIQUE</code>', por: 'UNIQUE impediria duas obras da mesma editora.' },
            { t: '<code>ON DELETE CASCADE</code>', por: 'ON DELETE é outra decisão; não vem da cardinalidade mínima.' },
            { t: 'Nada: a FK já garante', por: 'A FK aceita NULL se você não disser o contrário.' },
          ],
        },
        {
          id: 'u03e04', concept: 'mapeamento', type: 'mc',
          prompt: 'Relacionamento 1:1 entre FUNCIONARIO e CRACHA (todo crachá é de um funcionário; nem todo funcionário tem crachá). Onde vai a FK?',
          opcoes: [
            { t: 'Em <code>cracha.id_funcionario</code>, NOT NULL e UNIQUE', ok: true, por: 'Fica do lado de participação obrigatória; o UNIQUE garante o "1" do 1:1.' },
            { t: 'Em <code>funcionario.id_cracha</code>, NOT NULL', por: 'Nem todo funcionário tem crachá: o NOT NULL seria falso.' },
            { t: 'Numa associativa com PK composta', por: 'Isso permitiria N:N.' },
            { t: 'Em <code>cracha.id_funcionario</code> sem UNIQUE', por: 'Sem UNIQUE, um funcionário poderia ter vários crachás (vira 1:N).' },
          ],
        },
        {
          id: 'u03e05', concept: 'mapeamento', type: 'mc',
          prompt: 'O atributo multivalorado <code>telefone</code> de CLIENTE vira...',
          opcoes: [
            { t: '<code>cliente_telefone</code> com PK (id_cliente, telefone)', ok: true, por: 'Dono + valor: a regra do multivalorado.' },
            { t: 'Três colunas fixas em cliente', por: 'Limita a quantidade e gera nulos.' },
            { t: 'Uma coluna TEXT separada por vírgula', por: 'Viola a 1FN.' },
            { t: 'Uma associativa com <code>telefone</code> como entidade', por: 'Telefone não tem atributos próprios: é só valor do cliente.' },
          ],
        },
        {
          id: 'u03e06', concept: 'mapeamento', type: 'mc',
          prompt: 'O atributo <b>derivado</b> <code>idade</code> (vem de data_nascimento) vira...',
          opcoes: [
            { t: 'Um cálculo na consulta, não uma coluna', ok: true, por: 'Guardar idade obrigaria atualizar todo dia.' },
            { t: 'Uma coluna INTEGER', por: 'Ficaria desatualizada no dia seguinte ao aniversário.' },
            { t: 'Uma tabela própria', por: 'Isso é para multivalorado.' },
            { t: 'Uma FK', por: 'Não referencia outra entidade.' },
          ],
        },
        {
          id: 'u03e07', concept: 'heranca', type: 'mc',
          prompt: 'ITEM_EMPRESTAVEL → LIVRO, EQUIPAMENTO, ESPACO, com <b>poucos</b> atributos próprios em cada filho. Qual estratégia é a mais indicada?',
          opcoes: [
            { t: 'Tabela única + coluna discriminadora', ok: true, por: '"Poucos atributos próprios? Tabela única." Rápida; o custo são algumas colunas nulas.' },
            { t: 'Tabela por subclasse', por: 'Estrutura limpa, mas exige JOIN sempre; compensa com muitos atributos próprios.' },
            { t: 'Tabela por classe concreta', por: 'Duplica os atributos do pai em cada filho.' },
            { t: 'Não mapear a herança', por: 'O modelo perderia a generalização.' },
          ],
        },
        {
          id: 'u03e08', concept: 'heranca', type: 'mc',
          prompt: 'Qual o custo da estratégia <b>tabela por subclasse</b> (pai + uma tabela por filho)?',
          opcoes: [
            { t: 'Precisa de JOIN para ter os dados completos', ok: true, por: 'Os atributos comuns estão no pai, os próprios no filho.' },
            { t: 'Gera muitas colunas nulas', por: 'Esse é o custo da tabela única.' },
            { t: 'Duplica os atributos do pai', por: 'Esse é o custo da tabela por classe concreta.' },
            { t: 'Não aceita FK', por: 'Aceita; o filho usa a PK do pai como PK e FK.' },
          ],
        },
        {
          id: 'u03e09', concept: 'mapeamento', type: 'order',
          prompt: 'Em que ordem criar (e popular) as tabelas, respeitando as FKs?',
          pieces: ['editora', 'livro', 'exemplar', 'emprestimo', 'multa'],
        },
      ],
    },
    {
      id: 'u03l2',
      titulo: 'CREATE e ALTER',
      exercicios: [
        {
          id: 'u03e10', concept: 'create', type: 'sql',
          prompt: 'LIVRO N:N CATEGORIA (um livro em várias categorias). Crie a associativa <code>livro_categoria</code> com <code>id_livro</code> e <code>id_categoria</code> (FKs para livro e categoria) e PK composta.',
          starter: 'CREATE TABLE livro_categoria (\n  \n);',
          solution: 'CREATE TABLE livro_categoria (\n  id_livro INTEGER REFERENCES livro (id_livro),\n  id_categoria INTEGER REFERENCES categoria (id_categoria),\n  PRIMARY KEY (id_livro, id_categoria)\n);',
          check: COLUNAS('livro_categoria'),
          ordered: true,
          hint: 'Duas colunas INTEGER com REFERENCES e, no fim, PRIMARY KEY (id_livro, id_categoria).',
          exp: 'A conferência confere colunas, tipo, NULL e quais chaves (PK/FK) cada coluna tem. Colunas da PK ficam NOT NULL automaticamente.',
        },
        {
          id: 'u03e11', concept: 'create', type: 'sql',
          prompt: 'Crie <code>funcionario</code>: <code>id_funcionario</code> INTEGER identidade (GENERATED ALWAYS) e PK; <code>nome VARCHAR(100)</code> obrigatório; <code>cpf CHAR(11)</code> obrigatório e único; <code>salario NUMERIC(10,2)</code> com CHECK salario &gt; 0.',
          starter: 'CREATE TABLE funcionario (\n  \n);',
          solution: 'CREATE TABLE funcionario (\n  id_funcionario INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  nome VARCHAR(100) NOT NULL,\n  cpf CHAR(11) NOT NULL UNIQUE,\n  salario NUMERIC(10,2) CHECK (salario > 0)\n);',
          check: TESTE_SALARIO,
          ordered: true,
          hint: 'id_funcionario INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, ... cpf CHAR(11) NOT NULL UNIQUE ...',
        },
        {
          id: 'u03e12', concept: 'alter', type: 'sql',
          prompt: 'Acrescente à tabela <code>livro</code> a coluna <code>paginas SMALLINT</code>, que precisa ser maior que zero.',
          starter: 'ALTER TABLE livro\n  ',
          solution: 'ALTER TABLE livro\n  ADD COLUMN paginas SMALLINT CHECK (paginas > 0);',
          check: TESTE_PAGINAS,
          ordered: true,
          hint: 'ALTER TABLE livro ADD COLUMN nome tipo CHECK (...);',
        },
        {
          id: 'u03e13', concept: 'alter', type: 'fill',
          prompt: 'Complete para remover a coluna:',
          code: 'ALTER TABLE usuario ____ COLUMN municipio;',
          answers: ['DROP'],
          exp: 'ALTER TABLE ... DROP COLUMN. (DROP TABLE apagaria a tabela inteira.)',
        },
        {
          id: 'u03e14', concept: 'alter', type: 'fill',
          prompt: 'Complete para tornar a coluna obrigatória:',
          code: 'ALTER TABLE autor ALTER COLUMN nacionalidade ____ ____;',
          answers: ['SET NOT NULL'],
          placeholder: 'duas ou três palavras',
          exp: 'ALTER COLUMN ... SET NOT NULL (e DROP NOT NULL para desfazer). Falha se já houver NULL na coluna.',
        },
        {
          id: 'u03e15', concept: 'alter', type: 'sql',
          prompt: 'Adicione à tabela <code>exemplar</code> uma constraint chamada <code>uq_exemplar_tombo_livro</code>, UNIQUE no par <code>(id_livro, tombo)</code>. O SELECT do final já lista as constraints UNIQUE da tabela.',
          starter: "ALTER TABLE exemplar\n  ADD CONSTRAINT \n\nSELECT conname FROM pg_constraint\nWHERE conrelid = 'exemplar'::regclass AND contype = 'u'\nORDER BY conname;",
          solution: "ALTER TABLE exemplar\n  ADD CONSTRAINT uq_exemplar_tombo_livro UNIQUE (id_livro, tombo);\n\nSELECT conname FROM pg_constraint\nWHERE conrelid = 'exemplar'::regclass AND contype = 'u'\nORDER BY conname;",
          ordered: true,
          hint: 'ADD CONSTRAINT nome UNIQUE (coluna1, coluna2);',
        },
        {
          id: 'u03e16', concept: 'create', type: 'mc',
          prompt: 'O PostgreSQL cria índice automaticamente para a coluna de uma <b>FK</b>?',
          opcoes: [
            { t: 'Não: só para PK e UNIQUE', ok: true, por: 'O índice da FK é decisão sua, e toda FK usada em JOIN é candidata.' },
            { t: 'Sim, sempre', por: 'Muita gente acha que sim; não cria.' },
            { t: 'Só se a FK for NOT NULL', por: 'NOT NULL não tem relação com índice.' },
            { t: 'Só com ON DELETE CASCADE', por: 'CASCADE também não cria índice.' },
          ],
        },
        {
          id: 'u03e17', concept: 'create', type: 'mc',
          prompt: 'Qual a diferença entre <code>GENERATED ALWAYS AS IDENTITY</code> e <code>GENERATED BY DEFAULT AS IDENTITY</code>?',
          opcoes: [
            { t: 'ALWAYS recusa id informado no INSERT (salvo OVERRIDING SYSTEM VALUE); BY DEFAULT aceita', ok: true, por: 'ALWAYS protege a sequência de valores escolhidos à mão.' },
            { t: 'Nenhuma', por: 'O comportamento no INSERT com id explícito muda.' },
            { t: 'BY DEFAULT não gera número', por: 'Gera, quando o id é omitido.' },
            { t: 'ALWAYS só funciona com BIGINT', por: 'Funciona com SMALLINT, INTEGER e BIGINT.' },
          ],
        },
      ],
    },
  ],
};
