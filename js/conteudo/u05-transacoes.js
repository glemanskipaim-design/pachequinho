// Transações, ACID e isolamento
const CONTAS = `CREATE TABLE conta (
  id_conta INTEGER PRIMARY KEY,
  titular VARCHAR(60) NOT NULL,
  saldo NUMERIC(12,2) NOT NULL CHECK (saldo >= 0)
);
INSERT INTO conta VALUES (1, 'Ana Silva', 1500.00), (2, 'Bruno Costa', 200.00), (3, 'Carla Souza', 50.00);`;

export default {
  id: 'u05',
  titulo: 'Transações e ACID',
  cor: '#cf6f5d',
  conceitos: {
    transacao: 'BEGIN, COMMIT, ROLLBACK',
    savepoint: 'SAVEPOINT',
    acid: 'ACID',
    isolamento: 'Níveis de isolamento',
  },
  guia: [
    '<b>Transação = tudo ou nada</b>, como no PIX de R$ 1000: o débito e o crédito vão juntos entre <code>BEGIN</code> e <code>COMMIT</code>. Se cair no meio, <code>ROLLBACK</code> desfaz tudo.',
    '<b>SAVEPOINT</b> é um ponto de retorno parcial: <code>ROLLBACK TO nome</code> desfaz só o que veio depois dele, e a transação continua. <code>ROLLBACK</code> sozinho desfaz a transação inteira.',
    'Sem BEGIN, cada comando é uma transação sozinho (<i>autocommit</i>).',
    'No PostgreSQL, um erro dentro da transação a deixa <b>abortada</b>: os comandos seguintes são recusados ("current transaction is aborted") até um ROLLBACK (ou ROLLBACK TO um savepoint anterior ao erro).',
    '<b>ACID</b>: <b>A</b>tomicidade (tudo ou nada) · <b>C</b>onsistência (as regras nunca quebram: PK, FK, CHECK) · <b>I</b>solamento (uma transação não atrapalha a outra) · <b>D</b>urabilidade (confirmou, não some, nem com queda de energia).',
    '<b>Anomalias de concorrência</b>: leitura suja (ler dado ainda não confirmado) · leitura não repetível (ler a mesma linha duas vezes e o valor mudou) · fantasma (repetir a consulta e aparecerem/sumirem linhas).',
    '<b>Níveis de isolamento</b>: READ UNCOMMITTED (no PostgreSQL funciona como READ COMMITTED) · <b>READ COMMITTED</b> (padrão do PostgreSQL; sem leitura suja) · REPEATABLE READ (no PostgreSQL também sem fantasma) · SERIALIZABLE (como se as transações fossem em fila; pode abortar uma com erro de serialização).',
  ],
  licoes: [
    {
      id: 'u05l1',
      titulo: 'Tudo ou nada',
      exercicios: [
        {
          id: 'u05e01', concept: 'transacao', type: 'sql',
          prompt: 'O preparo criou a tabela <code>conta</code> (Ana: 1500, Bruno: 200, Carla: 50). Faça o PIX: transfira <b>R$ 1000</b> da conta 1 para a conta 2 <b>numa transação</b>.',
          setup: CONTAS,
          starter: 'BEGIN;\n\n\nCOMMIT;',
          solution: 'BEGIN;\nUPDATE conta SET saldo = saldo - 1000 WHERE id_conta = 1;\nUPDATE conta SET saldo = saldo + 1000 WHERE id_conta = 2;\nCOMMIT;',
          check: 'SELECT id_conta, saldo FROM conta ORDER BY id_conta;',
          ordered: true,
          hint: 'Dois UPDATEs: saldo = saldo - 1000 numa, saldo = saldo + 1000 na outra, cada um com seu WHERE.',
        },
        {
          id: 'u05e02', concept: 'transacao', type: 'order',
          prompt: 'Monte o PIX na ordem certa.',
          pieces: ['BEGIN;', 'UPDATE conta SET saldo = saldo - 1000 WHERE id_conta = 1;', 'UPDATE conta SET saldo = saldo + 1000 WHERE id_conta = 2;', 'COMMIT;'],
          exp: 'Débito e crédito ficam entre o BEGIN e o COMMIT: ninguém perde dinheiro por um débito sem o crédito correspondente.',
        },
        {
          id: 'u05e03', concept: 'transacao', type: 'sql',
          prompt: 'O Bruno começou a mandar R$ 100 para a Carla e desistiu no meio. Complete a transação com o <b>crédito</b> na conta 3 e termine com <b>ROLLBACK</b> no lugar do COMMIT. A conferência mostra os saldos.',
          setup: CONTAS,
          starter: 'BEGIN;\nUPDATE conta SET saldo = saldo - 100 WHERE id_conta = 2;\n',
          solution: 'BEGIN;\nUPDATE conta SET saldo = saldo - 100 WHERE id_conta = 2;\nUPDATE conta SET saldo = saldo + 100 WHERE id_conta = 3;\nROLLBACK;',
          check: 'SELECT id_conta, saldo FROM conta ORDER BY id_conta;',
          ordered: true,
          erradas: ['BEGIN;\nUPDATE conta SET saldo = saldo - 100 WHERE id_conta = 2;\nUPDATE conta SET saldo = saldo + 100 WHERE id_conta = 3;\nCOMMIT;'],
          hint: 'Igual ao PIX, trocando o COMMIT por ROLLBACK.',
          exp: 'Os dois UPDATEs rodaram, mas o ROLLBACK desfez ambos: os saldos voltaram ao original. Atomicidade.',
        },
        {
          id: 'u05e04', concept: 'transacao', type: 'mc',
          prompt: 'Dentro de um BEGIN, o segundo comando deu erro. O que o PostgreSQL faz com o terceiro comando?',
          opcoes: [
            { t: 'Recusa: "current transaction is aborted" até um ROLLBACK', ok: true, por: 'No PostgreSQL, um erro aborta a transação inteira.' },
            { t: 'Executa normalmente', por: 'Outros SGBDs/ferramentas podem continuar; o PostgreSQL não.' },
            { t: 'Faz COMMIT automático do primeiro', por: 'Nada é confirmado sozinho dentro de um BEGIN.' },
            { t: 'Repete o segundo comando', por: 'O banco não repete comandos.' },
          ],
        },
        {
          id: 'u05e05', concept: 'transacao', type: 'mc',
          prompt: 'Sem <code>BEGIN</code>, um UPDATE sozinho...',
          opcoes: [
            { t: 'É uma transação completa, confirmada ao terminar (autocommit)', ok: true, por: 'Cada comando avulso é atômico por si só.' },
            { t: 'Fica pendente até um COMMIT', por: 'Isso só vale dentro de BEGIN.' },
            { t: 'Não é atômico: pode mudar metade das linhas', por: 'O comando inteiro é atômico mesmo sem BEGIN.' },
            { t: 'Precisa de SAVEPOINT', por: 'SAVEPOINT só existe dentro de uma transação.' },
          ],
        },
      ],
    },
    {
      id: 'u05l2',
      titulo: 'SAVEPOINT',
      exercicios: [
        {
          id: 'u05e06', concept: 'savepoint', type: 'mc',
          prompt: 'O que fica gravado depois deste script?',
          code: "BEGIN;\nINSERT INTO editora (nome) VALUES ('Editora Sul');\nSAVEPOINT antes_do_risco;\nUPDATE exemplar SET situacao = 'Restauracao';\nROLLBACK TO antes_do_risco;\nINSERT INTO editora (nome) VALUES ('Editora Norte');\nCOMMIT;",
          opcoes: [
            { t: 'As duas editoras; o UPDATE foi desfeito', ok: true, por: 'ROLLBACK TO volta ao savepoint e a transação segue; o COMMIT confirma o resto.' },
            { t: 'Nada: houve ROLLBACK', por: 'Foi ROLLBACK TO, que é parcial.' },
            { t: 'Só a Editora Sul', por: 'A Norte veio depois do ROLLBACK TO e foi confirmada.' },
            { t: 'Tudo, inclusive o UPDATE', por: 'O UPDATE veio depois do savepoint e foi desfeito.' },
          ],
        },
        {
          id: 'u05e07', concept: 'savepoint', type: 'sql',
          prompt: 'O script abaixo tem um UPDATE perigoso (sem WHERE). Sem apagar nenhuma linha dele, acrescente o que falta para <b>desfazer só o UPDATE</b> e confirmar as duas editoras.',
          starter: "BEGIN;\nINSERT INTO editora (nome) VALUES ('Editora Sul');\nSAVEPOINT antes_do_risco;\nUPDATE exemplar SET situacao = 'Restauracao';\n\nINSERT INTO editora (nome) VALUES ('Editora Norte');\n",
          solution: "BEGIN;\nINSERT INTO editora (nome) VALUES ('Editora Sul');\nSAVEPOINT antes_do_risco;\nUPDATE exemplar SET situacao = 'Restauracao';\nROLLBACK TO antes_do_risco;\nINSERT INTO editora (nome) VALUES ('Editora Norte');\nCOMMIT;",
          check: "SELECT (SELECT count(*) FROM exemplar WHERE situacao = 'Restauracao') AS em_restauracao,\n       (SELECT count(*) FROM editora WHERE nome IN ('Editora Sul', 'Editora Norte')) AS editoras_novas;",
          hint: 'Depois do UPDATE: ROLLBACK TO antes_do_risco;  e no fim: COMMIT;',
          exp: 'Voltaram a ser só 2 exemplares em restauração (os originais), e as duas editoras entraram.',
        },
        {
          id: 'u05e08', concept: 'savepoint', type: 'fill',
          prompt: 'Complete para voltar ao ponto salvo sem desfazer a transação inteira:',
          code: 'ROLLBACK ___ antes_do_risco;',
          answers: ['TO', 'TO SAVEPOINT'],
          exp: 'ROLLBACK TO [SAVEPOINT] nome. O ROLLBACK puro desfaria tudo desde o BEGIN.',
        },
        {
          id: 'u05e09', concept: 'savepoint', type: 'mc',
          prompt: 'Dentro de uma transação, um INSERT deu erro <b>depois</b> de um SAVEPOINT. Como salvar o que foi feito antes dele?',
          opcoes: [
            { t: '<code>ROLLBACK TO</code> o savepoint e seguir até o COMMIT', ok: true, por: 'Voltar a um savepoint anterior ao erro "desaborta" a transação.' },
            { t: '<code>COMMIT</code> direto', por: 'Numa transação abortada, o COMMIT vira ROLLBACK.' },
            { t: 'Repetir o INSERT', por: 'A transação abortada recusa comandos.' },
            { t: 'Não tem jeito: perdeu tudo', por: 'É para isso que serve o savepoint.' },
          ],
        },
      ],
    },
    {
      id: 'u05l3',
      titulo: 'ACID e isolamento',
      exercicios: [
        {
          id: 'u05e10', concept: 'acid', type: 'mc',
          prompt: '"Confirmou, não some", nem se faltar luz logo depois do COMMIT. Que letra do ACID é essa?',
          opcoes: [
            { t: 'Durabilidade', ok: true, por: 'O COMMIT só retorna depois de o registro estar no log em disco (WAL).' },
            { t: 'Atomicidade', por: 'Atomicidade é tudo ou nada.' },
            { t: 'Consistência', por: 'Consistência é as regras nunca quebrarem.' },
            { t: 'Isolamento', por: 'Isolamento é uma transação não atrapalhar a outra.' },
          ],
        },
        {
          id: 'u05e11', concept: 'acid', type: 'mc',
          prompt: 'O débito do PIX aconteceu, o crédito falhou, e o banco desfez o débito. Que garantia foi essa?',
          opcoes: [
            { t: 'Atomicidade', ok: true, por: 'Tudo ou nada.' },
            { t: 'Durabilidade', por: 'Durabilidade trata do que já foi confirmado.' },
            { t: 'Isolamento', por: 'Isolamento trata de transações simultâneas.' },
            { t: 'Consistência', por: 'Quase: a consistência é o resultado, mas o mecanismo de desfazer é a atomicidade.' },
          ],
        },
        {
          id: 'u05e12', concept: 'acid', type: 'mc',
          prompt: 'Um CHECK <code>saldo &gt;= 0</code> nunca deixa uma transação terminar com saldo negativo. Que letra do ACID?',
          opcoes: [
            { t: 'Consistência', ok: true, por: '"Regras nunca quebram": a transação leva o banco de um estado válido a outro válido.' },
            { t: 'Atomicidade', por: 'Atomicidade é tudo ou nada, não a regra em si.' },
            { t: 'Isolamento', por: 'Não há concorrência na pergunta.' },
            { t: 'Durabilidade', por: 'Não é sobre persistir.' },
          ],
        },
        {
          id: 'u05e13', concept: 'acid', type: 'mc',
          prompt: 'Enquanto você faz a transferência, o relatório da gerência não enxerga o débito ainda não confirmado. Que letra do ACID?',
          opcoes: [
            { t: 'Isolamento', ok: true, por: 'Uma transação não vê o trabalho pela metade da outra.' },
            { t: 'Durabilidade', por: 'Não é sobre persistir.' },
            { t: 'Atomicidade', por: 'Relacionado, mas o "não enxergar" é isolamento.' },
            { t: 'Consistência', por: 'Não há regra violada na pergunta.' },
          ],
        },
        {
          id: 'u05e14', concept: 'isolamento', type: 'mc',
          prompt: 'Qual o nível de isolamento padrão do PostgreSQL?',
          opcoes: [
            { t: 'READ COMMITTED', ok: true, por: 'Cada comando vê o que estava confirmado quando ele começou.' },
            { t: 'READ UNCOMMITTED', por: 'O PostgreSQL nem implementa leitura suja: trata como READ COMMITTED.' },
            { t: 'REPEATABLE READ', por: 'Existe, mas precisa ser pedido.' },
            { t: 'SERIALIZABLE', por: 'O mais forte; precisa ser pedido.' },
          ],
        },
        {
          id: 'u05e15', concept: 'isolamento', type: 'mc',
          prompt: 'Na mesma transação, li o saldo da Ana (1500); outra transação confirmou uma alteração; li de novo e veio 500. Que anomalia é essa?',
          opcoes: [
            { t: 'Leitura não repetível', ok: true, por: 'A mesma linha, lida duas vezes, mudou. REPEATABLE READ impede.' },
            { t: 'Leitura suja', por: 'Suja seria ler algo ainda NÃO confirmado.' },
            { t: 'Fantasma', por: 'Fantasma é aparecerem ou sumirem linhas numa consulta repetida.' },
            { t: 'Deadlock', por: 'Deadlock é duas transações esperando uma pela outra.' },
          ],
        },
        {
          id: 'u05e16', concept: 'isolamento', type: 'mc',
          prompt: 'Contei os empréstimos ativos (6); outra transação confirmou um novo; contei de novo na mesma transação e deu 7. Que anomalia?',
          opcoes: [
            { t: 'Fantasma', ok: true, por: 'Uma linha nova "apareceu" no conjunto da consulta.' },
            { t: 'Leitura suja', por: 'O novo empréstimo já estava confirmado.' },
            { t: 'Leitura não repetível', por: 'Essa é sobre a mesma linha mudar de valor; aqui surgiu uma linha.' },
            { t: 'Nenhuma', por: 'Em READ COMMITTED isso acontece mesmo: é o fantasma.' },
          ],
        },
        {
          id: 'u05e17', concept: 'isolamento', type: 'order',
          prompt: 'Ordene os níveis de isolamento do mais fraco ao mais forte.',
          pieces: ['READ UNCOMMITTED', 'READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'],
        },
      ],
    },
  ],
};
