-- Banco de treino: uma biblioteca.
-- Datas fixas em 2026 para os resultados dos exercícios não mudarem com o dia.
ALTER DATABASE postgres SET timezone TO 'America/Sao_Paulo';
SET timezone TO 'America/Sao_Paulo';

CREATE TABLE editora (
  id_editora INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome       VARCHAR(80) NOT NULL UNIQUE,
  cidade     VARCHAR(60)
);

CREATE TABLE autor (
  id_autor      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome          VARCHAR(100) NOT NULL,
  nacionalidade VARCHAR(40)
);

CREATE TABLE categoria (
  id_categoria     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome             VARCHAR(60) NOT NULL UNIQUE,
  id_categoria_pai INTEGER REFERENCES categoria (id_categoria) ON DELETE RESTRICT
);

CREATE TABLE livro (
  id_livro       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titulo         VARCHAR(150) NOT NULL,
  isbn           CHAR(13) NOT NULL UNIQUE,
  ano_publicacao SMALLINT CHECK (ano_publicacao BETWEEN 1450 AND 2100),
  id_editora     INTEGER NOT NULL REFERENCES editora (id_editora) ON DELETE RESTRICT,
  id_categoria   INTEGER REFERENCES categoria (id_categoria) ON DELETE SET NULL
);

CREATE TABLE livro_autor (
  id_livro      INTEGER REFERENCES livro (id_livro) ON DELETE CASCADE,
  id_autor      INTEGER REFERENCES autor (id_autor) ON DELETE RESTRICT,
  ordem_autoria SMALLINT NOT NULL CHECK (ordem_autoria > 0),
  PRIMARY KEY (id_livro, id_autor)
);

CREATE TABLE exemplar (
  id_exemplar    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_livro       INTEGER NOT NULL REFERENCES livro (id_livro) ON DELETE RESTRICT,
  tombo          VARCHAR(12) NOT NULL UNIQUE,
  situacao       VARCHAR(12) NOT NULL DEFAULT 'Disponivel'
                 CHECK (situacao IN ('Disponivel', 'Emprestado', 'Restauracao')),
  data_aquisicao DATE
);

CREATE TABLE usuario (
  id_usuario    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome          VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  perfil        VARCHAR(10) NOT NULL CHECK (perfil IN ('aluno', 'professor', 'visitante')),
  e_menor       BOOLEAN NOT NULL DEFAULT false,
  municipio     VARCHAR(60),
  cadastrado_em TIMESTAMPTZ NOT NULL DEFAULT '2026-08-01 08:00:00-03'
);

CREATE TABLE usuario_telefone (
  id_usuario INTEGER REFERENCES usuario (id_usuario) ON DELETE CASCADE,
  telefone   VARCHAR(20),
  PRIMARY KEY (id_usuario, telefone)
);

CREATE TABLE emprestimo (
  id_emprestimo           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_usuario              INTEGER NOT NULL REFERENCES usuario (id_usuario) ON DELETE RESTRICT,
  id_exemplar             INTEGER NOT NULL REFERENCES exemplar (id_exemplar) ON DELETE RESTRICT,
  data_emprestimo         DATE NOT NULL DEFAULT CURRENT_DATE,
  data_prevista_devolucao DATE NOT NULL,
  data_devolucao_real     DATE,
  status                  VARCHAR(10) NOT NULL DEFAULT 'Ativo'
                          CHECK (status IN ('Ativo', 'Devolvido', 'Atrasado')),
  CHECK (data_prevista_devolucao >= data_emprestimo)
);

CREATE TABLE multa (
  id_multa      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_emprestimo INTEGER NOT NULL UNIQUE REFERENCES emprestimo (id_emprestimo) ON DELETE CASCADE,
  valor         NUMERIC(8,2) NOT NULL CHECK (valor >= 0),
  status        VARCHAR(10) NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Pago'))
);

CREATE TABLE reserva (
  id_reserva   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_usuario   INTEGER NOT NULL REFERENCES usuario (id_usuario) ON DELETE CASCADE,
  id_livro     INTEGER NOT NULL REFERENCES livro (id_livro) ON DELETE CASCADE,
  reservada_em TIMESTAMPTZ NOT NULL,
  status       VARCHAR(10) NOT NULL CHECK (status IN ('Aberta', 'Atendida', 'Cancelada'))
);

-- Log de acessos ao catálogo (tabela grande, para EXPLAIN e dados temporais). Sem índice de propósito.
CREATE TABLE acesso_log (
  id_acesso  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_usuario INTEGER NOT NULL REFERENCES usuario (id_usuario),
  momento    TIMESTAMPTZ NOT NULL,
  acao       VARCHAR(12) NOT NULL
);

INSERT INTO editora (nome, cidade) VALUES
  ('Companhia das Letras', 'São Paulo'),   -- 1
  ('Pearson', 'São Paulo'),                -- 2
  ('Bookman', 'Porto Alegre'),             -- 3
  ('Rocco', 'Rio de Janeiro'),             -- 4
  ('Saraiva', 'São Paulo'),                -- 5
  ('Editora Unijuí', 'Ijuí');              -- 6 (sem livros)

INSERT INTO autor (nome, nacionalidade) VALUES
  ('Machado de Assis', 'Brasileira'),      -- 1
  ('Clarice Lispector', 'Brasileira'),     -- 2
  ('George Orwell', 'Britânica'),          -- 3
  ('Ramez Elmasri', 'Estadunidense'),      -- 4
  ('Shamkant Navathe', 'Indiana'),         -- 5
  ('Abraham Silberschatz', 'Estadunidense'), -- 6
  ('Henry Korth', 'Estadunidense'),        -- 7
  ('Felipe Nery Machado', 'Brasileira'),   -- 8
  ('Conceição Evaristo', 'Brasileira'),    -- 9
  ('Erico Verissimo', 'Brasileira'),       -- 10
  ('C. J. Date', 'Estadunidense'),         -- 11
  ('Cora Coralina', 'Brasileira');         -- 12 (sem livros)

INSERT INTO categoria (nome, id_categoria_pai) VALUES
  ('Literatura', NULL),        -- 1
  ('Romance', 1),              -- 2
  ('Poesia', 1),               -- 3
  ('Tecnologia', NULL),        -- 4
  ('Banco de Dados', 4),       -- 5
  ('Redes', 4),                -- 6
  ('Romance Histórico', 2),    -- 7
  ('Ficção Distópica', 2);     -- 8

INSERT INTO livro (titulo, isbn, ano_publicacao, id_editora, id_categoria) VALUES
  ('Dom Casmurro', '9788500000011', 1899, 1, 2),                                   -- 1
  ('Memórias Póstumas de Brás Cubas', '9788500000028', 1881, 1, 2),                -- 2
  ('A Hora da Estrela', '9788500000035', 1977, 4, 2),                              -- 3
  ('1984', '9788500000042', 1949, 1, 8),                                           -- 4
  ('A Revolução dos Bichos', '9788500000059', 1945, 1, 8),                         -- 5
  ('Sistemas de Banco de Dados', '9788500000066', 2019, 2, 5),                     -- 6
  ('Sistema de Banco de Dados', '9788500000073', 2006, 2, 5),                      -- 7
  ('Banco de Dados: Projeto e Implementação', '9788500000080', 2020, 5, 5),        -- 8
  ('Ponciá Vicêncio', '9788500000097', 2003, 4, 2),                                -- 9
  ('O Tempo e o Vento: O Continente', '9788500000103', 1949, 1, 7),                -- 10
  ('Olhos d''Água', '9788500000110', 2014, 4, NULL),                               -- 11 (sem categoria)
  ('Introdução a Sistemas de Bancos de Dados', '9788500000127', 2004, 3, 5);       -- 12 (nunca emprestado)

INSERT INTO livro_autor (id_livro, id_autor, ordem_autoria) VALUES
  (1, 1, 1), (2, 1, 1), (3, 2, 1), (4, 3, 1), (5, 3, 1),
  (6, 4, 1), (6, 5, 2), (7, 6, 1), (7, 7, 2), (8, 8, 1),
  (9, 9, 1), (10, 10, 1), (11, 9, 1), (12, 11, 1);

INSERT INTO exemplar (id_livro, tombo, situacao, data_aquisicao) VALUES
  (1, 'T-0001', 'Emprestado', '2024-02-10'),   -- 1
  (1, 'T-0002', 'Disponivel', '2024-02-10'),   -- 2
  (1, 'T-0003', 'Disponivel', '2025-03-15'),   -- 3
  (2, 'T-0004', 'Disponivel', '2024-02-10'),   -- 4
  (3, 'T-0005', 'Emprestado', '2024-05-20'),   -- 5
  (3, 'T-0006', 'Disponivel', '2024-05-20'),   -- 6
  (4, 'T-0007', 'Emprestado', '2023-08-01'),   -- 7
  (4, 'T-0008', 'Disponivel', '2025-01-12'),   -- 8
  (5, 'T-0009', 'Disponivel', '2023-08-01'),   -- 9
  (6, 'T-0010', 'Emprestado', '2025-02-03'),   -- 10
  (6, 'T-0011', 'Emprestado', '2025-02-03'),   -- 11
  (6, 'T-0012', 'Disponivel', '2025-02-03'),   -- 12
  (7, 'T-0013', 'Disponivel', '2022-06-30'),   -- 13
  (8, 'T-0014', 'Emprestado', '2025-07-07'),   -- 14
  (8, 'T-0015', 'Restauracao', '2021-04-18'),  -- 15
  (9, 'T-0016', 'Disponivel', '2024-09-09'),   -- 16
  (10, 'T-0017', 'Disponivel', '2022-11-11'),  -- 17
  (10, 'T-0018', 'Restauracao', '2020-03-03'), -- 18
  (11, 'T-0019', 'Disponivel', '2025-05-05'),  -- 19
  (12, 'T-0020', 'Disponivel', '2023-10-10');  -- 20

INSERT INTO usuario (nome, email, perfil, e_menor, municipio) VALUES
  ('Ana Silva', 'ana.silva@email.com', 'aluno', false, 'Santa Rosa'),             -- 1
  ('Bruno Costa', 'bruno.costa@email.com', 'aluno', false, 'Três de Maio'),       -- 2
  ('Carla Souza', 'carla.souza@email.com', 'professor', false, 'Santa Rosa'),     -- 3
  ('Diego Pereira', 'diego.pereira@email.com', 'aluno', true, 'Ijuí'),            -- 4
  ('Eduarda Lima', 'eduarda.lima@email.com', 'visitante', false, 'Santo Ângelo'), -- 5
  ('Felipe Rocha', 'felipe.rocha@email.com', 'professor', false, 'Horizontina'),  -- 6
  ('Gabriela Martins', 'gabriela.martins@email.com', 'aluno', true, 'Santa Rosa'),-- 7
  ('Henrique Alves', 'henrique.alves@email.com', 'aluno', false, 'Ijuí'),         -- 8
  ('Isabela Fernandes', 'isabela.fernandes@email.com', 'visitante', false, 'Três de Maio'), -- 9
  ('João Ribeiro', 'joao.ribeiro@email.com', 'aluno', false, 'Santa Rosa');       -- 10 (nunca emprestou)

INSERT INTO usuario_telefone (id_usuario, telefone) VALUES
  (1, '55 99999-1111'), (1, '55 3512-0001'), (3, '55 98888-2222'),
  (6, '55 97777-3333'), (6, '55 3535-0002'), (8, '55 96666-4444');

INSERT INTO emprestimo (id_usuario, id_exemplar, data_emprestimo, data_prevista_devolucao, data_devolucao_real, status) VALUES
  (1, 2,  '2026-09-01', '2026-09-15', '2026-09-14', 'Devolvido'),  -- 1
  (2, 4,  '2026-09-03', '2026-09-17', '2026-09-20', 'Devolvido'),  -- 2  (3 dias de atraso)
  (3, 10, '2026-09-05', '2026-09-19', '2026-09-19', 'Devolvido'),  -- 3
  (4, 6,  '2026-09-10', '2026-09-24', '2026-09-30', 'Devolvido'),  -- 4  (6 dias)
  (1, 8,  '2026-09-15', '2026-09-29', '2026-09-28', 'Devolvido'),  -- 5
  (5, 13, '2026-09-20', '2026-10-04', '2026-10-04', 'Devolvido'),  -- 6
  (6, 12, '2026-09-22', '2026-10-06', '2026-10-13', 'Devolvido'),  -- 7  (7 dias)
  (2, 9,  '2026-10-01', '2026-10-15', '2026-10-10', 'Devolvido'),  -- 8
  (7, 16, '2026-10-02', '2026-10-16', '2026-10-16', 'Devolvido'),  -- 9
  (3, 17, '2026-10-05', '2026-10-19', '2026-10-25', 'Devolvido'),  -- 10 (6 dias)
  (8, 3,  '2026-10-08', '2026-10-22', '2026-10-21', 'Devolvido'),  -- 11
  (1, 19, '2026-10-12', '2026-10-26', '2026-10-30', 'Devolvido'),  -- 12 (4 dias)
  (9, 4,  '2026-10-15', '2026-10-29', '2026-10-29', 'Devolvido'),  -- 13
  (6, 13, '2026-10-20', '2026-11-03', '2026-11-02', 'Devolvido'),  -- 14
  (4, 2,  '2026-10-25', '2026-11-08', '2026-11-08', 'Devolvido'),  -- 15
  (1, 1,  '2026-11-10', '2026-11-24', NULL, 'Ativo'),              -- 16
  (2, 5,  '2026-10-28', '2026-11-11', NULL, 'Atrasado'),           -- 17
  (3, 10, '2026-11-05', '2026-11-19', NULL, 'Atrasado'),           -- 18
  (6, 11, '2026-11-15', '2026-11-29', NULL, 'Ativo'),              -- 19
  (8, 7,  '2026-11-12', '2026-11-26', NULL, 'Atrasado'),           -- 20
  (7, 14, '2026-11-18', '2026-12-02', NULL, 'Ativo');              -- 21

INSERT INTO multa (id_emprestimo, valor, status) VALUES
  (2, 3.00, 'Pago'),       -- 1
  (4, 6.00, 'Pendente'),   -- 2
  (7, 7.00, 'Pago'),       -- 3
  (10, 6.00, 'Pago'),      -- 4
  (12, 4.00, 'Pendente');  -- 5

INSERT INTO reserva (id_usuario, id_livro, reservada_em, status) VALUES
  (5, 6, '2026-11-20 10:15:00-03', 'Aberta'),     -- 1
  (9, 6, '2026-11-21 14:00:00-03', 'Aberta'),     -- 2
  (4, 1, '2026-11-01 09:00:00-03', 'Atendida'),   -- 3
  (7, 4, '2026-11-22 16:30:00-03', 'Cancelada'),  -- 4
  (2, 8, '2026-11-23 11:45:00-03', 'Cancelada');  -- 5

-- 20 000 acessos, um a cada 7 minutos a partir de 01/09/2026 (até 07/12/2026), em ordem de tempo.
-- Usuários 1 a 9 (o João, 10, nunca acessou).
INSERT INTO acesso_log (id_usuario, momento, acao)
SELECT 1 + (i * 7) % 9,
       timestamptz '2026-09-01 00:00:00-03' + i * interval '7 minutes',
       (ARRAY['busca', 'leitura', 'login', 'emprestimo', 'busca'])[1 + (i * 3) % 5]
FROM generate_series(0, 19999) AS g(i);

ANALYZE;
