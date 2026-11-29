// Tipos e constraints
const TESTE_EMAIL = `CREATE TEMP TABLE _r (n int, resultado text);
DO $$ BEGIN
  BEGIN
    INSERT INTO usuario (nome, email, perfil) VALUES ('Teste', 'sem-arroba.com', 'aluno');
    INSERT INTO _r VALUES (1, 'aceitou e-mail sem @');
  EXCEPTION WHEN check_violation THEN INSERT INTO _r VALUES (1, 'recusou e-mail sem @');
  END;
  BEGIN
    INSERT INTO usuario (nome, email, perfil) VALUES ('Teste 2', 'teste2@email.com', 'aluno');
    INSERT INTO _r VALUES (2, 'aceitou e-mail válido');
  EXCEPTION WHEN others THEN INSERT INTO _r VALUES (2, 'recusou e-mail válido');
  END;
END $$;
SELECT resultado FROM _r ORDER BY n;`;

const TESTE_QTD = `CREATE TEMP TABLE _r (n int, resultado text);
DO $$ BEGIN
  BEGIN
    INSERT INTO pedido_item (id_pedido, produto, quantidade, preco_unitario) VALUES (1, 'Caneta', 0, 2.50);
    INSERT INTO _r VALUES (1, 'aceitou quantidade 0');
  EXCEPTION WHEN check_violation THEN INSERT INTO _r VALUES (1, 'recusou quantidade 0');
  END;
  BEGIN
    INSERT INTO pedido_item (id_pedido, produto, quantidade, preco_unitario) VALUES (1, 'Caneta', NULL, 2.50);
    INSERT INTO _r VALUES (2, 'aceitou quantidade nula');
  EXCEPTION WHEN not_null_violation THEN INSERT INTO _r VALUES (2, 'recusou quantidade nula');
  END;
  BEGIN
    INSERT INTO pedido_item (id_pedido, produto, quantidade, preco_unitario) VALUES (1, 'Lápis', 3, 1.20);
    INSERT INTO _r VALUES (3, 'aceitou item válido');
  EXCEPTION WHEN others THEN INSERT INTO _r VALUES (3, 'recusou item válido');
  END;
END $$;
SELECT resultado FROM _r ORDER BY n;`;

export default {
  id: 'u02',
  titulo: 'Tipos e constraints',
  cor: '#5b8fc7',
  conceitos: {
    tipos: 'Escolha de tipo',
    constraints: 'NOT NULL, UNIQUE, CHECK, FK',
    ondelete: 'ON DELETE',
  },
  guia: [
    '<b>Dinheiro nunca é float</b>: <code>NUMERIC</code> é exato (mais lento); <code>FLOAT</code> é aproximado. <code>0.1 + 0.2</code> em float não dá <code>0.3</code>.',
    '<b>VARCHAR(255)</b> sem critério é "decisão disfarçada de não-decisão": o limite de tamanho é regra de negócio. Sem regra, <code>TEXT</code>.',
    '<b>Datas</b>: <code>DATE</code> para dia; <code>TIMESTAMPTZ</code> para evento (com fuso: 23h em São Paulo vira o dia seguinte em Lisboa); <code>INTERVAL</code> para prazo (ex.: prazo de guarda).',
    '<b>CPF é texto</b>: tem zero à esquerda e ninguém faz conta com ele. Mesma lógica para CEP, telefone e "Lei nº 10.216" (identificador, não quantidade).',
    '<b>Chaves</b>: <code>INTEGER</code> para chave interna; <code>UUID</code> para chave exposta em URL. <b>Listas</b>: <code>ENUM</code> para lista fechada, <b>tabela de referência + FK</b> para lista que evolui (perfil), <code>DOMAIN</code> para regra reutilizada em várias colunas. ARRAY/JSONB não servem para fugir de FK.',
    '<b>Arquivo grande fica fora do banco</b> (os 41 PDFs): guarde caminho + hash + MIME + tamanho.',
    '<b>A regra no banco, não só no código</b>: <code>NOT NULL</code> (obrigatório), <code>UNIQUE</code> (não repete), <code>CHECK</code> (o valor faz sentido, olhando só a própria linha), <code>FK</code> (o vínculo existe).',
    '<b>ON DELETE</b>, decidido FK por FK: <code>CASCADE</code> (filhos somem junto), <code>RESTRICT</code> (não deixa apagar o pai com filhos), <code>SET NULL</code> (filhos ficam órfãos, FK vira NULL). Sem cláusula, o padrão é <code>NO ACTION</code>, que também impede.',
  ],
  licoes: [
    {
      id: 'u02l1',
      titulo: 'Que tipo usar?',
      exercicios: [
        {
          id: 'u02e01', concept: 'tipos', type: 'sql',
          prompt: 'Prove no banco que float é aproximado. Escreva um SELECT com duas colunas: <code>igual_float</code> = <code>0.1::float8 + 0.2::float8 = 0.3</code> e <code>igual_numeric</code> = <code>0.1::numeric + 0.2::numeric = 0.3</code>.',
          starter: 'SELECT ',
          solution: 'SELECT 0.1::float8 + 0.2::float8 = 0.3 AS igual_float,\n       0.1::numeric + 0.2::numeric = 0.3 AS igual_numeric;',
          hint: 'Cada comparação vira uma coluna booleana: expressão AS nome.',
          exp: 'float dá false, numeric dá true. Por isso preço cobrado é NUMERIC(10,2).',
        },
        {
          id: 'u02e02', concept: 'tipos', type: 'mc',
          prompt: 'Que tipo usar para <code>preco_cobrado</code> numa revisão de bicicleta?',
          opcoes: [
            { t: '<code>NUMERIC(10,2)</code>', ok: true, por: 'Exato, com duas casas: o tipo para dinheiro.' },
            { t: '<code>REAL</code>', por: 'REAL é float de 4 bytes: aproximado.' },
            { t: '<code>FLOAT</code>', por: '"Dinheiro nunca é float."' },
            { t: '<code>VARCHAR(10)</code>', por: 'Texto não soma nem compara como número.' },
          ],
        },
        {
          id: 'u02e03', concept: 'tipos', type: 'mc',
          prompt: 'O CPF é número ou texto?',
          opcoes: [
            { t: 'Texto, ex.: <code>CHAR(11)</code> com CHECK', ok: true, por: 'Tem zero à esquerda e não se faz aritmética com ele.' },
            { t: '<code>BIGINT</code>', por: 'O CPF 012.345.678-90 perderia o zero da frente.' },
            { t: '<code>NUMERIC(11)</code>', por: 'Mesmo problema do zero à esquerda; e somar CPFs não faz sentido.' },
            { t: '<code>FLOAT</code>', por: 'Além de perder zeros, arredonda.' },
          ],
        },
        {
          id: 'u02e04', concept: 'tipos', type: 'mc',
          prompt: 'Que tipo usar para o <b>momento de uma consulta</b> a um portal (um evento)?',
          opcoes: [
            { t: '<code>TIMESTAMPTZ</code>', ok: true, por: 'Evento precisa de data, hora e fuso explícito.' },
            { t: '<code>DATE</code>', por: 'Perde a hora: não dá para saber a ordem das consultas do dia.' },
            { t: '<code>TIMESTAMP</code> sem fuso', por: 'É um dos "dois erros caros": a data muda de país.' },
            { t: '<code>VARCHAR(20)</code>', por: 'Texto não ordena nem calcula intervalo corretamente.' },
          ],
        },
        {
          id: 'u02e05', concept: 'tipos', type: 'mc',
          prompt: 'O registro de consulta tem um <b>prazo de guarda</b> de 90 dias. Que tipo representa esse prazo?',
          opcoes: [
            { t: '<code>INTERVAL</code>', ok: true, por: 'INTERVAL é duração: momento + prazo dá a data de descarte.' },
            { t: '<code>DATE</code>', por: 'DATE é um dia específico, não uma duração.' },
            { t: '<code>TIMESTAMPTZ</code>', por: 'É um instante, não um prazo.' },
            { t: '<code>BOOLEAN</code>', por: 'Não guarda duração nenhuma.' },
          ],
        },
        {
          id: 'u02e06', concept: 'tipos', type: 'mc',
          prompt: 'O <b>perfil</b> do usuário (leitor, curador, gestor, estudante...) pode ganhar valores novos. Como modelar?',
          opcoes: [
            { t: 'Tabela de referência <code>perfil</code> + FK', ok: true, por: 'Lista que evolui: inserir um perfil novo é um INSERT, sem mudar o esquema.' },
            { t: '<code>ENUM</code>', por: 'ENUM é para lista fechada; acrescentar valor exige ALTER TYPE.' },
            { t: '<code>VARCHAR</code> livre', por: 'Aceitaria "alnuo" e "Aluno" como perfis diferentes.' },
            { t: '<code>JSONB</code>', por: 'JSONB não substitui FK.' },
          ],
        },
        {
          id: 'u02e07', concept: 'tipos', type: 'mc',
          prompt: 'Um portal guarda 41 PDFs de até 336 páginas. Onde eles ficam?',
          opcoes: [
            { t: 'Fora do banco; a tabela guarda caminho, hash, MIME e tamanho', ok: true, por: 'O hash ainda permite detectar quando o arquivo mudou (nova versão).' },
            { t: 'Numa coluna <code>BYTEA</code>', por: 'Incha o banco, o backup e cada leitura da tabela.' },
            { t: 'Em <code>TEXT</code> com base64', por: 'Pior que BYTEA: base64 aumenta o tamanho em cerca de 33%.' },
            { t: 'Num <code>JSONB</code>', por: 'JSONB é para documento estruturado, não binário.' },
          ],
        },
        {
          id: 'u02e08', concept: 'tipos', type: 'mc',
          prompt: 'Por que <code>VARCHAR(255)</code> usado como padrão é uma má escolha?',
          opcoes: [
            { t: 'Porque o limite deveria vir de uma regra de negócio, e 255 não vem de regra nenhuma', ok: true, por: '"Uma decisão disfarçada de não-decisão."' },
            { t: 'Porque o PostgreSQL não aceita 255', por: 'Aceita; o problema é a falta de critério.' },
            { t: 'Porque 255 é pouco para qualquer texto', por: 'Pode ser muito ou pouco; o ponto é justificar.' },
            { t: 'Porque VARCHAR é sempre mais lento que CHAR', por: 'No PostgreSQL, não; e não é esse o problema.' },
          ],
        },
        {
          id: 'u02e09', concept: 'tipos', type: 'mc',
          prompt: 'A chave de uma publicação aparece na URL do site (<code>/publicacao/...</code>). Que tipo de chave é melhor expor?',
          opcoes: [
            { t: '<code>UUID</code>', ok: true, por: 'Não é sequencial: não revela quantos registros existem nem permite "chutar" o próximo.' },
            { t: '<code>INTEGER</code> sequencial', por: 'Bom para chave interna; exposto, é enumerável (1, 2, 3...).' },
            { t: 'O título da publicação', por: 'Título muda e pode repetir.' },
            { t: '<code>FLOAT</code>', por: 'Chave nunca deve ser aproximada.' },
          ],
        },
      ],
    },
    {
      id: 'u02l2',
      titulo: 'Constraints e ON DELETE',
      exercicios: [
        {
          id: 'u02e10', concept: 'constraints', type: 'mc',
          prompt: 'Regra: "a quantidade de peças numa revisão é maior que zero". Qual constraint?',
          opcoes: [
            { t: '<code>CHECK (quantidade > 0)</code>', ok: true, por: 'CHECK confere se o valor faz sentido na própria linha.' },
            { t: '<code>UNIQUE</code>', por: 'UNIQUE só impede repetição.' },
            { t: '<code>NOT NULL</code>', por: 'Impede vazio, mas aceita 0 e negativos.' },
            { t: '<code>FOREIGN KEY</code>', por: 'FK confere vínculo com outra tabela, não faixa de valor.' },
          ],
        },
        {
          id: 'u02e11', concept: 'constraints', type: 'mc',
          prompt: 'Regra: "só pode emprestar exemplar com situação <code>Disponivel</code>" (a situação está na tabela <code>exemplar</code>). Qual mecanismo?',
          opcoes: [
            { t: 'Trigger <code>BEFORE INSERT</code> em emprestimo com <code>RAISE EXCEPTION</code>', ok: true, por: 'A regra precisa consultar outra tabela; o CHECK só enxerga a própria linha.' },
            { t: '<code>CHECK</code> em emprestimo', por: 'O CHECK não consegue ler a tabela exemplar.' },
            { t: '<code>UNIQUE (id_exemplar)</code>', por: 'Impediria emprestar o mesmo exemplar duas vezes na história toda.' },
            { t: '<code>DEFAULT</code>', por: 'DEFAULT só preenche valor omitido.' },
          ],
        },
        {
          id: 'u02e12', concept: 'constraints', type: 'mc',
          prompt: 'O que acontece?',
          code: "INSERT INTO exemplar (id_livro, tombo, situacao)\nVALUES (1, 'T-0099', 'Perdido');",
          opcoes: [
            { t: 'Erro: viola o CHECK de situacao', ok: true, por: "A coluna só aceita 'Disponivel', 'Emprestado' e 'Restauracao'." },
            { t: 'Insere normalmente', por: 'O CHECK existe justamente para barrar valor fora da lista.' },
            { t: "Insere com 'Disponivel' (o DEFAULT)", por: 'O DEFAULT só entra quando a coluna é omitida, não quando o valor é inválido.' },
            { t: 'Erro de FK', por: 'O livro 1 existe; a FK está satisfeita.' },
          ],
        },
        {
          id: 'u02e13', concept: 'constraints', type: 'sql',
          prompt: 'Adicione à tabela <code>usuario</code> uma constraint chamada <code>ck_email</code> que recuse e-mail sem <code>@</code>.',
          starter: 'ALTER TABLE usuario\n  ADD CONSTRAINT ck_email ',
          solution: "ALTER TABLE usuario\n  ADD CONSTRAINT ck_email CHECK (email LIKE '%@%');",
          check: TESTE_EMAIL,
          ordered: true,
          alternativas: ["ALTER TABLE usuario ADD CONSTRAINT ck_email CHECK (position('@' in email) > 0);"],
          erradas: ["ALTER TABLE usuario ADD CONSTRAINT ck_email CHECK (email <> '');"],
          hint: "CHECK (condição). Para \"contém @\": email LIKE '%@%' (ou position('@' in email) > 0).",
          exp: 'A conferência tenta inserir um e-mail sem @ (tem de ser recusado) e um válido (tem de entrar).',
        },
        {
          id: 'u02e14', concept: 'constraints', type: 'sql',
          prompt: 'Crie <code>pedido_item</code> com <code>id_pedido INTEGER</code>, <code>produto VARCHAR(60)</code>, <code>quantidade INTEGER</code> obrigatória e maior que zero, e <code>preco_unitario NUMERIC(10,2)</code>.',
          starter: 'CREATE TABLE pedido_item (\n  id_pedido INTEGER,\n  produto VARCHAR(60),\n  \n  preco_unitario NUMERIC(10,2)\n);',
          solution: 'CREATE TABLE pedido_item (\n  id_pedido INTEGER,\n  produto VARCHAR(60),\n  quantidade INTEGER NOT NULL CHECK (quantidade > 0),\n  preco_unitario NUMERIC(10,2)\n);',
          check: TESTE_QTD,
          ordered: true,
          erradas: ['CREATE TABLE pedido_item (id_pedido INTEGER, produto VARCHAR(60), quantidade INTEGER CHECK (quantidade > 0), preco_unitario NUMERIC(10,2));'],
          hint: 'Duas regras na mesma coluna: NOT NULL e CHECK (quantidade > 0).',
          exp: 'CHECK sozinho aceitaria NULL (NULL > 0 é "desconhecido", e o CHECK só recusa o falso). Por isso o NOT NULL.',
        },
        {
          id: 'u02e15', concept: 'constraints', type: 'mc',
          prompt: 'Uma coluna tem só <code>CHECK (quantidade > 0)</code>, sem NOT NULL. Inserir <code>quantidade = NULL</code>...',
          opcoes: [
            { t: 'É aceito', ok: true, por: 'NULL > 0 dá "desconhecido", e o CHECK só recusa quando o resultado é falso.' },
            { t: 'É recusado pelo CHECK', por: 'Armadilha clássica: o CHECK deixa passar o desconhecido.' },
            { t: 'Vira 0 automaticamente', por: 'O banco não inventa valor.' },
            { t: 'Dá erro de sintaxe', por: 'A sintaxe está correta.' },
          ],
        },
        {
          id: 'u02e16', concept: 'ondelete', type: 'mc',
          prompt: 'Apagaram um usuário que tem empréstimos e multas. Numa biblioteca, que <code>ON DELETE</code> a FK <code>emprestimo.id_usuario</code> deveria ter?',
          opcoes: [
            { t: '<code>RESTRICT</code>', ok: true, por: 'O histórico (e a multa) não pode sumir por causa de um DELETE.' },
            { t: '<code>CASCADE</code>', por: 'Apagaria o histórico de empréstimos e multas junto.' },
            { t: '<code>SET NULL</code>', por: 'Empréstimo sem dono: ninguém para cobrar a multa. E a coluna é NOT NULL.' },
            { t: 'Tanto faz', por: 'É justamente "a pergunta que ninguém faz" e que precisa de resposta.' },
          ],
        },
        {
          id: 'u02e17', concept: 'ondelete', type: 'mc',
          prompt: 'Onde <code>CASCADE</code> faz sentido?',
          opcoes: [
            { t: '<code>usuario_telefone.id_usuario</code>: telefone sem dono não tem vida própria', ok: true, por: 'Dependente puro, sem história a preservar: some junto com o pai.' },
            { t: '<code>emprestimo.id_exemplar</code>', por: 'Perderia o histórico de empréstimos do exemplar.' },
            { t: '<code>livro.id_editora</code>', por: 'Apagar uma editora apagaria livros do acervo.' },
            { t: '<code>multa.id_usuario</code>', por: 'Multa é dívida: não pode sumir.' },
          ],
        },
        {
          id: 'u02e18', concept: 'ondelete', type: 'mc',
          prompt: 'No banco de treino, <code>exemplar.id_livro</code> tem <code>ON DELETE RESTRICT</code>. O que acontece?',
          code: 'DELETE FROM livro WHERE id_livro = 12;  -- o livro 12 tem 1 exemplar',
          opcoes: [
            { t: 'Erro de FK: há exemplar referenciando o livro', ok: true, por: 'RESTRICT não deixa apagar o pai enquanto houver filhos.' },
            { t: 'Apaga o livro e o exemplar', por: 'Isso seria CASCADE.' },
            { t: 'Apaga o livro e o exemplar fica com id_livro NULL', por: 'Isso seria SET NULL (e a coluna é NOT NULL).' },
            { t: 'Apaga só o livro, sem erro', por: 'A FK impede justamente isso.' },
          ],
        },
        {
          id: 'u02e19', concept: 'ondelete', type: 'sql',
          prompt: 'A Ana (usuário 1) desativou o telefone fixo. Apague de <code>usuario_telefone</code> <b>só</b> a linha dela com <code>55 3512-0001</code> e depois liste todos os telefones restantes (<code>id_usuario, telefone</code>), ordenados por id_usuario e telefone.',
          starter: "DELETE FROM usuario_telefone\nWHERE \n\nSELECT id_usuario, telefone FROM usuario_telefone ORDER BY id_usuario, telefone;",
          solution: "DELETE FROM usuario_telefone\nWHERE id_usuario = 1 AND telefone = '55 3512-0001';\n\nSELECT id_usuario, telefone FROM usuario_telefone ORDER BY id_usuario, telefone;",
          ordered: true,
          erradas: ['DELETE FROM usuario_telefone WHERE id_usuario = 1; SELECT id_usuario, telefone FROM usuario_telefone ORDER BY id_usuario, telefone;'],
          hint: 'A PK é (id_usuario, telefone): use as duas colunas no WHERE.',
        },
        {
          id: 'u02e20', concept: 'tipos', type: 'mc',
          prompt: 'A regra "e-mail válido" vale para <code>usuario.email</code>, <code>autor.email</code> e <code>editora.email</code>. Que recurso evita repetir o CHECK três vezes?',
          opcoes: [
            { t: '<code>CREATE DOMAIN</code>', ok: true, por: 'DOMAIN é um tipo com regra embutida, reutilizável em várias colunas.' },
            { t: '<code>ENUM</code>', por: 'ENUM é lista fechada de valores, não padrão de texto.' },
            { t: 'Tabela de referência', por: 'Não dá para listar todos os e-mails possíveis.' },
            { t: 'Índice UNIQUE', por: 'UNIQUE impede repetição, não valida formato.' },
          ],
        },
      ],
    },
  ],
};
