// Functions, procedures e triggers
const TABELA_LOG = `CREATE TABLE log_emprestimo (
  id_log INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_emprestimo INTEGER,
  operacao VARCHAR(6),
  status_antigo VARCHAR(10),
  status_novo VARCHAR(10),
  quando TIMESTAMPTZ DEFAULT now(),
  usuario TEXT DEFAULT current_user
);`;

const TESTE_VALIDACAO = `CREATE TEMP TABLE _r (n int, resultado text);
DO $$ BEGIN
  BEGIN
    INSERT INTO emprestimo (id_usuario, id_exemplar, data_emprestimo, data_prevista_devolucao)
    VALUES (10, 1, '2026-11-28', '2026-12-12');
    INSERT INTO _r VALUES (1, 'aceitou exemplar 1 (Emprestado)');
  EXCEPTION WHEN raise_exception THEN INSERT INTO _r VALUES (1, 'bloqueou exemplar 1 (Emprestado)');
  END;
  BEGIN
    INSERT INTO emprestimo (id_usuario, id_exemplar, data_emprestimo, data_prevista_devolucao)
    VALUES (10, 15, '2026-11-28', '2026-12-12');
    INSERT INTO _r VALUES (2, 'aceitou exemplar 15 (Restauracao)');
  EXCEPTION WHEN raise_exception THEN INSERT INTO _r VALUES (2, 'bloqueou exemplar 15 (Restauracao)');
  END;
  BEGIN
    INSERT INTO emprestimo (id_usuario, id_exemplar, data_emprestimo, data_prevista_devolucao)
    VALUES (10, 3, '2026-11-28', '2026-12-12');
    INSERT INTO _r VALUES (3, 'aceitou exemplar 3 (Disponivel)');
  EXCEPTION WHEN others THEN INSERT INTO _r VALUES (3, 'bloqueou exemplar 3 (Disponivel)');
  END;
END $$;
SELECT resultado FROM _r ORDER BY n;`;

const TESTE_BLOQUEIO_DELETE = `CREATE TEMP TABLE _r (n int, resultado text);
DO $$ BEGIN
  BEGIN
    DELETE FROM multa WHERE id_multa = 2;
    INSERT INTO _r VALUES (1, 'apagou multa pendente');
  EXCEPTION WHEN raise_exception THEN INSERT INTO _r VALUES (1, 'bloqueou multa pendente');
  END;
  BEGIN
    DELETE FROM multa WHERE id_multa = 1;
    INSERT INTO _r VALUES (2, 'apagou multa paga');
  EXCEPTION WHEN raise_exception THEN INSERT INTO _r VALUES (2, 'bloqueou multa paga');
  END;
END $$;
SELECT resultado FROM (
  SELECT n, resultado FROM _r
  UNION ALL
  SELECT 3, 'multas restantes: ' || count(*) FROM multa
) t ORDER BY n;`;

export default {
  id: 'u09',
  titulo: 'Functions, procedures e triggers',
  cor: '#d08a3c',
  conceitos: {
    function: 'Function',
    procedure: 'Procedure e CALL',
    triggeraud: 'Trigger de auditoria',
    triggerval: 'Trigger de validação',
    newold: 'NEW, OLD e RETURN',
    ondeMora: 'No banco ou na aplicação?',
  },
  guia: [
    '<b>O que precisa valer sempre mora no banco.</b> A regra da multa copiada em várias consultas: muda a regra, alguém esquece uma cópia.',
    '<b>Function</b>: recebe valores, calcula e <b>devolve um valor</b> (<code>RETURNS tipo</code>); chamada <b>dentro de SELECT</b>, como upper ou count. Corpo entre <code>$$ ... $$</code>, <code>LANGUAGE plpgsql</code>, <code>DECLARE</code> cria variável, <code>SELECT ... INTO v</code> guarda resultado, <code>RETURN</code> devolve. Uma function pode chamar outra.',
    '<b>Procedure</b>: executa uma operação de vários comandos, <b>não devolve valor</b>, chamada com <code>CALL</code>. A atomicidade vem da transação, não da procedure: o CALL sozinho é uma transação; dentro de um BEGIN, vale até o COMMIT. Procedure com SELECT dá erro, e function com CALL também.',
    '<b>Trigger</b> = <b>function de trigger</b> (<code>RETURNS TRIGGER</code>, diz o que fazer) + <b>CREATE TRIGGER</b> (diz quando: <code>BEFORE/AFTER INSERT/UPDATE/DELETE ON tabela FOR EACH ROW EXECUTE FUNCTION f()</code>). Dispara venha o comando de onde vier (aplicação, pgAdmin, psql).',
    '<b>NEW e OLD</b>: INSERT → NEW = nova, OLD nulo · UPDATE → NEW = depois, OLD = antes · DELETE → NEW nulo, OLD = apagada. <code>TG_OP</code> diz a operação.',
    '<b>RETURN</b>: num AFTER, é ignorado (mas precisa existir). BEFORE INSERT/UPDATE: <code>RETURN NEW</code> grava; <code>RETURN NULL</code> descarta a linha sem erro. BEFORE DELETE: <code>RETURN OLD</code> apaga; RETURN NULL cancela. No BEFORE dá para mudar o NEW (<code>NEW.cadastrado_em := now();</code>); no AFTER a mudança é ignorada.',
    '<b>Auditoria</b>: AFTER UPDATE grava antes/depois numa tabela de log, com quem (<code>current_user</code>), de onde (<code>application_name</code>) e quando (<code>now()</code>) via DEFAULT. Para gravar só quando o status muda: <code>IF NEW.status IS DISTINCT FROM OLD.status</code> (o <code>&lt;&gt;</code> com NULL daria nulo e não gravaria). Auditoria completa = tabela de log com o antes, o depois, quem e quando.',
    '<b>Validação</b>: BEFORE + <code>RAISE EXCEPTION</code> cancela o comando inteiro. Diferente do CHECK, o trigger pode <b>consultar outra tabela</b>.',
    '<b>Limites</b>: TRUNCATE e DISABLE TRIGGER passam por cima do trigger de linha; o trigger só registra o que acontece depois de criado. <b>Nem toda regra mora no banco</b>: regra que muda com a tela, validação que um CHECK/FK já faz, consulta que uma VIEW resolve ficam fora. No banco: regra que vale para qualquer cliente, auditoria, "versão que não se apaga", operação de vários passos tudo-ou-nada.',
  ],
  licoes: [
    {
      id: 'u09l1',
      titulo: 'Functions e procedures',
      exercicios: [
        {
          id: 'u09e01', concept: 'function', type: 'sql',
          prompt: 'Crie a function <code>dias_em_atraso(prazo DATE, devolucao DATE)</code> que devolve <code>INTEGER</code>: os dias de atraso, ou 0 se não houve atraso.',
          starter: 'CREATE OR REPLACE FUNCTION dias_em_atraso(prazo DATE, devolucao DATE)\nRETURNS INTEGER LANGUAGE plpgsql AS $$\nBEGIN\n  \nEND; $$;',
          solution: 'CREATE OR REPLACE FUNCTION dias_em_atraso(prazo DATE, devolucao DATE)\nRETURNS INTEGER LANGUAGE plpgsql AS $$\nBEGIN\n  RETURN GREATEST(devolucao - prazo, 0);\nEND; $$;',
          check: "SELECT dias_em_atraso('2026-05-20', '2026-05-27') AS atrasou,\n       dias_em_atraso('2026-05-20', '2026-05-10') AS adiantou,\n       dias_em_atraso('2026-05-20', '2026-05-20') AS no_dia;",
          alternativas: ['CREATE OR REPLACE FUNCTION dias_em_atraso(prazo DATE, devolucao DATE) RETURNS INTEGER LANGUAGE plpgsql AS $$ BEGIN IF devolucao > prazo THEN RETURN devolucao - prazo; END IF; RETURN 0; END; $$;'],
          erradas: ['CREATE OR REPLACE FUNCTION dias_em_atraso(prazo DATE, devolucao DATE) RETURNS INTEGER LANGUAGE plpgsql AS $$ BEGIN RETURN devolucao - prazo; END; $$;'],
          hint: 'DATE - DATE dá inteiro. GREATEST(x, 0) troca negativo por 0.',
          exp: 'A conferência chama a function com um atraso de 7 dias, uma devolução adiantada (0) e uma no dia (0).',
        },
        {
          id: 'u09e02', concept: 'function', type: 'sql',
          prompt: 'Crie <code>calcular_multa(p_id_emprestimo INTEGER)</code> que devolve <code>NUMERIC</code>: R$ 1,00 por dia de atraso daquele empréstimo (0 se não atrasou ou não foi devolvido). Use <code>DECLARE</code> e <code>SELECT ... INTO</code>.',
          starter: 'CREATE OR REPLACE FUNCTION calcular_multa(p_id_emprestimo INTEGER)\nRETURNS NUMERIC LANGUAGE plpgsql AS $$\nDECLARE v_dias INTEGER;\nBEGIN\n  \n  RETURN coalesce(v_dias, 0) * 1.00;\nEND; $$;',
          solution: 'CREATE OR REPLACE FUNCTION calcular_multa(p_id_emprestimo INTEGER)\nRETURNS NUMERIC LANGUAGE plpgsql AS $$\nDECLARE v_dias INTEGER;\nBEGIN\n  SELECT GREATEST(data_devolucao_real - data_prevista_devolucao, 0)\n    INTO v_dias\n    FROM emprestimo\n   WHERE id_emprestimo = p_id_emprestimo;\n  RETURN coalesce(v_dias, 0) * 1.00;\nEND; $$;',
          check: 'SELECT id_emprestimo, calcular_multa(id_emprestimo) AS multa\nFROM emprestimo\nORDER BY id_emprestimo;',
          ordered: true,
          hint: 'SELECT GREATEST(data_devolucao_real - data_prevista_devolucao, 0) INTO v_dias FROM emprestimo WHERE id_emprestimo = p_id_emprestimo;',
          exp: 'Compare com a tabela multa: 2 → 3,00; 4 → 6,00; 7 → 7,00; 10 → 6,00; 12 → 4,00. A regra ficou escrita num lugar só.',
        },
        {
          id: 'u09e03', concept: 'procedure', type: 'sql',
          prompt: 'Crie a procedure <code>registrar_emprestimo(p_usuario INT, p_exemplar INT, p_data DATE)</code> que faz os <b>dois passos</b>: insere o empréstimo (prevista = p_data + 14) e marca o exemplar como <code>Emprestado</code>.',
          starter: 'CREATE OR REPLACE PROCEDURE registrar_emprestimo(p_usuario INT, p_exemplar INT, p_data DATE)\nLANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO emprestimo (id_usuario, id_exemplar, data_emprestimo, data_prevista_devolucao)\n  VALUES (p_usuario, p_exemplar, p_data, p_data + 14);\nEND; $$;',
          solution: "CREATE OR REPLACE PROCEDURE registrar_emprestimo(p_usuario INT, p_exemplar INT, p_data DATE)\nLANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO emprestimo (id_usuario, id_exemplar, data_emprestimo, data_prevista_devolucao)\n  VALUES (p_usuario, p_exemplar, p_data, p_data + 14);\n  UPDATE exemplar SET situacao = 'Emprestado' WHERE id_exemplar = p_exemplar;\nEND; $$;",
          check: "CALL registrar_emprestimo(10, 2, '2026-11-28');\nSELECT e.id_usuario, e.id_exemplar, e.data_prevista_devolucao, e.status, x.situacao\nFROM emprestimo e JOIN exemplar x ON x.id_exemplar = e.id_exemplar\nWHERE e.id_usuario = 10;",
          hint: 'O código inicial tem exatamente o problema clássico: falta o segundo passo (o UPDATE do exemplar).',
          exp: 'A conferência faz CALL e confere o empréstimo e a situação do exemplar. Quem chama a procedure não tem como esquecer o segundo passo.',
        },
        {
          id: 'u09e04', concept: 'procedure', type: 'mc',
          prompt: 'Você criou a <b>procedure</b> <code>registrar_emprestimo</code>. O que acontece com <code>SELECT registrar_emprestimo(9, 1, \'2026-11-28\');</code>?',
          opcoes: [
            { t: 'Erro: procedure se chama com CALL', ok: true, por: '"Procedure com SELECT dá erro, e function com CALL também."' },
            { t: 'Funciona e devolve NULL', por: 'O PostgreSQL recusa: registrar_emprestimo é uma procedure.' },
            { t: 'Funciona igual ao CALL', por: 'SELECT é para functions.' },
            { t: 'Registra só o INSERT', por: 'Nada roda: o comando é recusado antes.' },
          ],
        },
        {
          id: 'u09e05', concept: 'procedure', type: 'mc',
          prompt: 'Function × procedure: qual linha está correta?',
          opcoes: [
            { t: 'Function devolve valor e vai dentro do SELECT; procedure não devolve e se chama com CALL', ok: true, por: 'Precisa de um valor? Function. Precisa fazer algo? Procedure.' },
            { t: 'Function se chama com CALL; procedure dentro do SELECT', por: 'É o contrário.' },
            { t: 'As duas devolvem valor', por: 'Procedure não tem RETURN de valor.' },
            { t: 'Procedure é atômica por si só, sem transação', por: '"A atomicidade vem da transação, não da procedure."' },
          ],
        },
        {
          id: 'u09e06', concept: 'procedure', type: 'mc',
          prompt: 'Dentro da procedure, o INSERT deu certo e o UPDATE falhou (o CALL foi chamado sozinho, sem BEGIN). O que fica no banco?',
          opcoes: [
            { t: 'Nada: o CALL sozinho é uma transação, e o banco desfaz o INSERT', ok: true, por: 'Tudo ou nada.' },
            { t: 'Só o INSERT', por: 'O CALL é atômico: o INSERT é desfeito.' },
            { t: 'Os dois', por: 'O UPDATE falhou.' },
            { t: 'Depende do RETURN', por: 'Procedure não tem RETURN de valor.' },
          ],
        },
        {
          id: 'u09e07', concept: 'function', type: 'fill',
          prompt: 'Complete a declaração do tipo devolvido pela function:',
          code: 'CREATE FUNCTION total_exemplares(p_livro INT)\n_______ INTEGER LANGUAGE plpgsql AS $$ ... $$;',
          answers: ['RETURNS'],
          exp: 'RETURNS tipo (no cabeçalho). Dentro do corpo, RETURN valor.',
        },
      ],
    },
    {
      id: 'u09l2',
      titulo: 'Triggers',
      exercicios: [
        {
          id: 'u09e08', concept: 'triggeraud', type: 'sql',
          prompt: 'O preparo já criou a tabela <code>log_emprestimo</code>. Crie a function de trigger <code>fn_log_emprestimo()</code> e o trigger <code>trg_log_emprestimo</code> (<b>AFTER UPDATE</b> em emprestimo, por linha) que grava <code>id_emprestimo</code>, <code>TG_OP</code>, status antigo e novo, <b>só quando o status mudar</b>.',
          setup: TABELA_LOG,
          starter: 'CREATE OR REPLACE FUNCTION fn_log_emprestimo()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  INSERT INTO log_emprestimo (id_emprestimo, operacao, status_antigo, status_novo)\n  VALUES (OLD.id_emprestimo, TG_OP, OLD.status, NEW.status);\n  RETURN NEW;\nEND; $$;\n\n-- falta o CREATE TRIGGER e o IF',
          solution: 'CREATE OR REPLACE FUNCTION fn_log_emprestimo()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  IF NEW.status IS DISTINCT FROM OLD.status THEN\n    INSERT INTO log_emprestimo (id_emprestimo, operacao, status_antigo, status_novo)\n    VALUES (OLD.id_emprestimo, TG_OP, OLD.status, NEW.status);\n  END IF;\n  RETURN NEW;\nEND; $$;\n\nCREATE TRIGGER trg_log_emprestimo\nAFTER UPDATE ON emprestimo\nFOR EACH ROW\nEXECUTE FUNCTION fn_log_emprestimo();',
          check: "UPDATE emprestimo SET status = 'Devolvido', data_devolucao_real = '2026-11-28' WHERE id_emprestimo = 16;\nUPDATE emprestimo SET data_prevista_devolucao = '2026-12-01' WHERE id_emprestimo = 19;\nUPDATE emprestimo SET status = 'Devolvido', data_devolucao_real = '2026-11-28' WHERE id_emprestimo IN (17, 20);\nSELECT id_emprestimo, operacao, status_antigo, status_novo, usuario IS NOT NULL AS tem_usuario\nFROM log_emprestimo ORDER BY id_emprestimo;",
          ordered: true,
          erradas: ['CREATE OR REPLACE FUNCTION fn_log_emprestimo() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN INSERT INTO log_emprestimo (id_emprestimo, operacao, status_antigo, status_novo) VALUES (OLD.id_emprestimo, TG_OP, OLD.status, NEW.status); RETURN NEW; END; $$; CREATE TRIGGER trg_log_emprestimo AFTER UPDATE ON emprestimo FOR EACH ROW EXECUTE FUNCTION fn_log_emprestimo();'],
          hint: 'Envolva o INSERT em IF NEW.status IS DISTINCT FROM OLD.status THEN ... END IF; e crie: CREATE TRIGGER trg_log_emprestimo AFTER UPDATE ON emprestimo FOR EACH ROW EXECUTE FUNCTION fn_log_emprestimo();',
          exp: 'A conferência faz 3 UPDATEs: o do empréstimo 19 só muda a data e não pode gerar linha no log. O UPDATE de 17 e 20 gera duas linhas (FOR EACH ROW).',
        },
        {
          id: 'u09e09', concept: 'triggerval', type: 'sql',
          prompt: 'Crie a validação: function <code>fn_valida_emprestimo()</code> + trigger <code>trg_valida_emprestimo</code> <b>BEFORE INSERT</b> em emprestimo que faz <code>RAISE EXCEPTION</code> quando o exemplar não está <code>Disponivel</code>.',
          starter: 'CREATE OR REPLACE FUNCTION fn_valida_emprestimo()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  \n  RETURN NEW;\nEND; $$;\n\nCREATE TRIGGER trg_valida_emprestimo\n',
          solution: "CREATE OR REPLACE FUNCTION fn_valida_emprestimo()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  IF (SELECT situacao FROM exemplar WHERE id_exemplar = NEW.id_exemplar)\n     IS DISTINCT FROM 'Disponivel' THEN\n    RAISE EXCEPTION 'Exemplar % indisponivel', NEW.id_exemplar;\n  END IF;\n  RETURN NEW;\nEND; $$;\n\nCREATE TRIGGER trg_valida_emprestimo\nBEFORE INSERT ON emprestimo\nFOR EACH ROW\nEXECUTE FUNCTION fn_valida_emprestimo();",
          check: TESTE_VALIDACAO,
          ordered: true,
          hint: "IF (SELECT situacao FROM exemplar WHERE id_exemplar = NEW.id_exemplar) IS DISTINCT FROM 'Disponivel' THEN RAISE EXCEPTION '...'; END IF;",
          exp: 'A conferência tenta emprestar o exemplar 1 (Emprestado) e o 15 (Restauracao), que precisam ser bloqueados, e o 3 (Disponivel), que precisa entrar.',
        },
        {
          id: 'u09e10', concept: 'newold', type: 'sql',
          prompt: 'Trigger que <b>preenche</b>: crie <code>fn_email_minusculo()</code> e um trigger <b>BEFORE INSERT</b> em usuario que troca <code>NEW.email</code> por <code>lower(NEW.email)</code> antes de gravar.',
          starter: 'CREATE OR REPLACE FUNCTION fn_email_minusculo()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  \nEND; $$;\n\nCREATE TRIGGER trg_email_minusculo\n',
          solution: 'CREATE OR REPLACE FUNCTION fn_email_minusculo()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  NEW.email := lower(NEW.email);\n  RETURN NEW;\nEND; $$;\n\nCREATE TRIGGER trg_email_minusculo\nBEFORE INSERT ON usuario\nFOR EACH ROW\nEXECUTE FUNCTION fn_email_minusculo();',
          check: "INSERT INTO usuario (nome, email, perfil) VALUES ('Teste', 'TESTE.Maiusculo@Email.COM', 'aluno');\nSELECT email FROM usuario WHERE nome = 'Teste';",
          erradas: ['CREATE OR REPLACE FUNCTION fn_email_minusculo() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN NEW.email := lower(NEW.email); RETURN NEW; END; $$; CREATE TRIGGER trg_email_minusculo AFTER INSERT ON usuario FOR EACH ROW EXECUTE FUNCTION fn_email_minusculo();'],
          hint: 'NEW.email := lower(NEW.email); RETURN NEW;  e o trigger tem de ser BEFORE (no AFTER a mudança no NEW é ignorada).',
        },
        {
          id: 'u09e11', concept: 'triggerval', type: 'sql',
          prompt: 'Multa pendente não se apaga. Crie <code>fn_protege_multa()</code> + trigger <b>BEFORE DELETE</b> em multa que faz <code>RAISE EXCEPTION</code> se <code>OLD.status = \'Pendente\'</code>. Multa paga pode ser apagada.',
          starter: 'CREATE OR REPLACE FUNCTION fn_protege_multa()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  \nEND; $$;\n\nCREATE TRIGGER trg_protege_multa\n',
          solution: "CREATE OR REPLACE FUNCTION fn_protege_multa()\nRETURNS TRIGGER LANGUAGE plpgsql AS $$\nBEGIN\n  IF OLD.status = 'Pendente' THEN\n    RAISE EXCEPTION 'Multa % pendente nao pode ser apagada', OLD.id_multa;\n  END IF;\n  RETURN OLD;\nEND; $$;\n\nCREATE TRIGGER trg_protege_multa\nBEFORE DELETE ON multa\nFOR EACH ROW\nEXECUTE FUNCTION fn_protege_multa();",
          check: TESTE_BLOQUEIO_DELETE,
          ordered: true,
          erradas: ["CREATE OR REPLACE FUNCTION fn_protege_multa() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN IF OLD.status = 'Pendente' THEN RAISE EXCEPTION 'x'; END IF; RETURN NEW; END; $$; CREATE TRIGGER trg_protege_multa BEFORE DELETE ON multa FOR EACH ROW EXECUTE FUNCTION fn_protege_multa();"],
          hint: 'No DELETE só existe OLD. E no BEFORE DELETE, RETURN OLD deixa apagar (RETURN NEW, que é nulo, cancelaria sem erro).',
          exp: 'Repare na resposta errada típica: RETURN NEW num BEFORE DELETE cancela TODOS os deletes em silêncio, até o da multa paga.',
        },
        {
          id: 'u09e12', concept: 'newold', type: 'mc',
          prompt: 'Num trigger de <b>DELETE</b>, o que valem NEW e OLD?',
          opcoes: [
            { t: 'NEW é nulo; OLD é a linha apagada', ok: true, por: 'No DELETE não há linha "depois".' },
            { t: 'NEW é a linha apagada; OLD é nulo', por: 'Isso lembra o INSERT, ao contrário.' },
            { t: 'Os dois são a linha apagada', por: 'NEW não existe no DELETE.' },
            { t: 'Os dois são nulos', por: 'OLD traz a linha que está sendo apagada.' },
          ],
        },
        {
          id: 'u09e13', concept: 'newold', type: 'mc',
          prompt: 'Num trigger <b>BEFORE INSERT</b>, a function faz <code>RETURN NULL</code>. O que acontece?',
          opcoes: [
            { t: 'A linha é descartada, sem erro', ok: true, por: 'O INSERT "funciona", mas nada é gravado. Para recusar com mensagem, use RAISE EXCEPTION.' },
            { t: 'Grava a linha com tudo NULL', por: 'NULL aqui significa "não grave esta linha".' },
            { t: 'Dá erro', por: 'É silencioso; por isso é perigoso.' },
            { t: 'Grava normalmente', por: 'Para gravar, RETURN NEW.' },
          ],
        },
        {
          id: 'u09e14', concept: 'newold', type: 'mc',
          prompt: 'Por que o log usa <code>IF NEW.status IS DISTINCT FROM OLD.status</code> e não <code>IF NEW.status &lt;&gt; OLD.status</code>?',
          opcoes: [
            { t: 'Com NULL, &lt;&gt; dá nulo e o IF não grava; IS DISTINCT FROM trata o nulo como valor', ok: true, por: 'NULL → "Ativo" é uma mudança real que o <> deixaria de registrar.' },
            { t: 'Porque &lt;&gt; não existe em PL/pgSQL', por: 'Existe; o problema é só o NULL.' },
            { t: 'Porque IS DISTINCT FROM é mais rápido', por: 'O motivo é a semântica com NULL.' },
            { t: 'Tanto faz', por: 'Faz diferença sempre que houver NULL.' },
          ],
        },
        {
          id: 'u09e15', concept: 'triggerval', type: 'mc',
          prompt: 'Por que a regra "só empresta exemplar Disponivel" precisa de trigger, e não de CHECK?',
          opcoes: [
            { t: 'O CHECK só olha a própria linha; o trigger pode consultar outra tabela', ok: true, por: 'A situação está em exemplar, não em emprestimo.' },
            { t: 'CHECK não aceita texto', por: 'Aceita; o limite é ver só a própria linha.' },
            { t: 'Trigger é mais rápido', por: 'Não é esse o motivo.' },
            { t: 'Não precisa: um CHECK resolve', por: 'CHECK não enxerga a tabela exemplar.' },
          ],
        },
        {
          id: 'u09e16', concept: 'triggeraud', type: 'mc',
          prompt: 'O que <b>passa por cima</b> de um trigger de linha (FOR EACH ROW) de DELETE?',
          opcoes: [
            { t: '<code>TRUNCATE</code> e <code>ALTER TABLE ... DISABLE TRIGGER</code>', ok: true, por: 'É a ressalva importante: o trigger "não vale sempre".' },
            { t: 'Um DELETE feito pelo pgAdmin', por: 'O trigger dispara venha o comando de onde vier.' },
            { t: 'Um DELETE dentro de transação', por: 'Dispara normalmente.' },
            { t: 'Um DELETE com WHERE', por: 'Dispara para cada linha apagada.' },
          ],
        },
        {
          id: 'u09e17', concept: 'triggeraud', type: 'fill',
          prompt: 'Complete: o trigger roda a function uma vez <b>para cada linha</b> alterada.',
          code: 'CREATE TRIGGER trg_log_emprestimo\nAFTER UPDATE ON emprestimo\nFOR EACH ___\nEXECUTE FUNCTION fn_log_emprestimo();',
          answers: ['ROW'],
          exp: 'FOR EACH ROW: uma vez por linha. (FOR EACH STATEMENT rodaria uma vez por comando.)',
        },
        {
          id: 'u09e18', concept: 'ondeMora', type: 'mc',
          prompt: 'Qual destas regras <b>não</b> deveria morar no banco?',
          opcoes: [
            { t: 'A ordem dos campos no formulário de cadastro', ok: true, por: 'Regra que muda com a tela ou o fluxo fica na aplicação.' },
            { t: 'Auditoria de quem mudou o status do empréstimo', por: 'Auditoria mora no banco.' },
            { t: 'Versão anterior de uma publicação nunca é apagada', por: '"Versão que não se apaga" mora no banco.' },
            { t: 'Registrar empréstimo e marcar exemplar, tudo ou nada', por: 'Operação de vários passos, tudo ou nada, mora no banco.' },
          ],
        },
        {
          id: 'u09e19', concept: 'ondeMora', type: 'mc',
          prompt: 'Qual o custo de colocar lógica em triggers e procedures?',
          opcoes: [
            { t: 'A lógica fica longe do código da aplicação, e mudar exige script versionado (migration)', ok: true, por: '"Quem lê o código não vê o trigger."' },
            { t: 'O banco fica sem transações', por: 'Não tem relação.' },
            { t: 'Não funcionam no PostgreSQL 16', por: 'Funcionam desde muito antes.' },
            { t: 'Triggers não podem gravar em outra tabela', por: 'Podem: é o que a auditoria faz.' },
          ],
        },
      ],
    },
  ],
};
