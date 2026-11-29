// Generalização/especialização, agregação, dicionário de dados e LGPD no modelo
export default {
  id: 'u15',
  titulo: 'Generalização, agregação e LGPD',
  cor: '#b07acb',
  conceitos: {
    generalizacao: 'Generalização e especialização',
    agregacao: 'Agregação',
    dicionario: 'Dicionário de dados',
    lgpd: 'Dado pessoal e LGPD',
  },
  guia: [
    '<b>O problema</b>: LIVRO, EQUIPAMENTO e ESPAÇO com a mesma estrutura de empréstimo (código, situação, data de aquisição). Uma entidade só com campo "tipo" deixa dois terços da tabela vazios e permite o que não existe (sala com ISBN).',
    '<b>Generalização ↑</b>: o comum sobe para a entidade pai (ITEM_EMPRESTAVEL). <b>Especialização ↓</b>: o próprio fica nas filhas (isbn, num_serie, capacidade). No brModelo, o triângulo.',
    '<b>As duas perguntas</b>: total (todo pai é algum filho) × parcial (pode haver pai "puro", como o visitante); exclusiva (ou um, ou outro) × sobreposta (pode ser os dois: o bolsista é aluno e funcionário). Não decore, pergunte ao domínio.',
    '<b>Quando não generalizar</b>: sem atributo próprio nem relacionamento próprio, não é especialização. LIVRO_NOVO/LIVRO_USADO é só um atributo <code>situacao</code>.',
    '<b>Agregação</b>: tratar um relacionamento como entidade para ele se ligar a outra. A MULTA não é do usuário nem do exemplar, é do empréstimo. Se EMPRÉSTIMO já virou entidade, a agregação some.',
    '<b>Dicionário de dados</b>: entidade, atributo, tipo <b>conceitual</b> (texto, número, data, booleano), descrição e obrigatoriedade, cobrindo 100% do modelo. Um modelo sem dicionário é um desenho que só a equipe entende.',
    '<b>Que dado é pessoal?</b> Três perguntas por atributo: identifica pessoa? É sensível (LGPD art. 5º, II, lista fechada)? Tem finalidade declarada? Sem finalidade, é candidato a sair. "Cadastro" não é finalidade, é lugar.',
    '<b>O histórico diz o que a pessoa pensa</b>: "quem leu o quê, e quando" é mais sensível que nome e CPF.',
    '<b>Guarde a resposta, não o dado</b>: se a data de nascimento só serve para saber se é menor, guarde <code>e_menor</code> (booleano). Princípio da necessidade, LGPD art. 6º, III.',
  ],
  licoes: [
    {
      id: 'u15l1',
      titulo: 'Herança e agregação',
      exercicios: [
        {
          id: 'u15e01', concept: 'generalizacao', type: 'mc',
          prompt: 'LIVRO, EQUIPAMENTO e ESPAÇO têm <code>codigo</code>, <code>situacao</code> e <code>data_aquisicao</code> iguais, e atributos próprios diferentes. O que fazer?',
          opcoes: [
            { t: 'Generalizar: ITEM_EMPRESTAVEL com o comum; as filhas ficam com o próprio', ok: true, por: 'O comum sobe, o próprio desce.' },
            { t: 'Uma entidade só com campo "tipo"', por: 'Deixa colunas vazias e permite sala com ISBN.' },
            { t: 'Três entidades soltas, cada uma com seu empréstimo', por: 'Três vezes a mesma estrutura de empréstimo.' },
            { t: 'Juntar tudo num JSON', por: 'Perde as regras do modelo.' },
          ],
        },
        {
          id: 'u15e02', concept: 'generalizacao', type: 'mc',
          prompt: 'USUÁRIO especializa em ALUNO e PROFESSOR, e existe o visitante, que não é nenhum dos dois. A especialização é...',
          opcoes: [
            { t: 'Parcial', ok: true, por: 'Pode haver pai "puro" (o visitante).' },
            { t: 'Total', por: 'Total exigiria que todo usuário fosse aluno ou professor.' },
            { t: 'Sobreposta', por: 'A pergunta é sobre existir pai puro, não sobre ser os dois.' },
            { t: 'Agregação', por: 'Agregação é outro mecanismo.' },
          ],
        },
        {
          id: 'u15e03', concept: 'generalizacao', type: 'mc',
          prompt: 'PESSOA especializa em ALUNO e FUNCIONÁRIO, e o bolsista é os dois ao mesmo tempo. A especialização é...',
          opcoes: [
            { t: 'Sobreposta', ok: true, por: 'Uma ocorrência pode estar em mais de uma filha.' },
            { t: 'Exclusiva', por: 'Exclusiva seria "ou um, ou outro".' },
            { t: 'Parcial', por: 'A pergunta é sobre ser os dois, não sobre pai puro.' },
            { t: 'Impossível de modelar', por: 'É só declarar sobreposta.' },
          ],
        },
        {
          id: 'u15e04', concept: 'generalizacao', type: 'mc',
          prompt: 'Proposta: LIVRO → LIVRO_NOVO e LIVRO_USADO, sem nenhum atributo ou relacionamento próprio. E aí?',
          opcoes: [
            { t: 'Reprova: vira um atributo situacao em LIVRO', ok: true, por: 'Especialização sem nada próprio não é especialização.' },
            { t: 'Aprova: toda categoria vira filha', por: 'Sem atributo ou relacionamento próprio, é só um campo.' },
            { t: 'Vira agregação', por: 'Não há relacionamento a agregar.' },
            { t: 'Vira N:N', por: 'Não tem relação.' },
          ],
        },
        {
          id: 'u15e05', concept: 'agregacao', type: 'mc',
          prompt: 'De quem é a MULTA por atraso?',
          opcoes: [
            { t: 'Do empréstimo: nasce da relação entre usuário e exemplar', ok: true, por: 'Por isso usamos agregação (ou EMPRÉSTIMO como entidade).' },
            { t: 'Do usuário', por: 'O usuário sozinho não diz qual devolução atrasou.' },
            { t: 'Do exemplar', por: 'O exemplar sozinho não diz quem atrasou.' },
            { t: 'Da biblioteca', por: 'Não identifica o fato que gerou a multa.' },
          ],
        },
        {
          id: 'u15e06', concept: 'agregacao', type: 'mc',
          prompt: 'Quando a agregação <b>não</b> é necessária?',
          opcoes: [
            { t: 'Quando o relacionamento já foi promovido a entidade própria', ok: true, por: 'Se EMPRÉSTIMO é entidade, a MULTA se liga a ele direto.' },
            { t: 'Quando há N:N', por: 'N:N não tem relação com isso.' },
            { t: 'Nunca é necessária', por: 'É necessária quando um relacionamento precisa se ligar a outra entidade.' },
            { t: 'Quando há herança', por: 'São mecanismos independentes.' },
          ],
        },
        {
          id: 'u15e07', concept: 'generalizacao', type: 'sql',
          prompt: 'No banco de treino, o perfil do usuário (aluno, professor, visitante) é um atributo, não uma herança. Conte os usuários por <code>perfil</code> (colunas <code>perfil</code>, <code>total</code>), ordenado por perfil.',
          starter: 'SELECT perfil, \nFROM usuario\n',
          solution: 'SELECT perfil, COUNT(*) AS total\nFROM usuario\nGROUP BY perfil\nORDER BY perfil;',
          ordered: true,
          hint: 'COUNT(*) AS total ... GROUP BY perfil ORDER BY perfil',
          exp: 'Enquanto os perfis não tiverem atributos ou relacionamentos próprios, um campo resolve. Se o aluno passar a "cursar CURSO", aí a especialização se justifica.',
        },
      ],
    },
    {
      id: 'u15l2',
      titulo: 'Dicionário e LGPD',
      exercicios: [
        {
          id: 'u15e08', concept: 'dicionario', type: 'mc',
          prompt: 'No dicionário de dados <b>conceitual</b>, qual é o tipo certo para <code>LIVRO.isbn</code>?',
          opcoes: [
            { t: 'texto', ok: true, por: 'Tipo conceitual: texto, número, data, booleano. VARCHAR(13) é decisão física.' },
            { t: 'VARCHAR(13)', por: 'É tipo do SGBD: fica para o modelo físico.' },
            { t: 'número', por: 'ISBN pode ter X e não se faz conta com ele.' },
            { t: '(vazio)', por: 'O dicionário cobre 100% do modelo, sem vazios.' },
          ],
        },
        {
          id: 'u15e09', concept: 'dicionario', type: 'mc',
          prompt: 'Por que <code>idade</code> não deveria estar no dicionário como atributo armazenado?',
          opcoes: [
            { t: 'Porque é derivada: se calcula da data de nascimento', ok: true, por: 'Guardada, envelhece errado.' },
            { t: 'Porque idade é dado sensível', por: 'Não está na lista do art. 5º, II.' },
            { t: 'Porque o dicionário só tem chaves', por: 'O dicionário cobre todos os atributos.' },
            { t: 'Porque idade é texto', por: 'Não é esse o motivo.' },
          ],
        },
        {
          id: 'u15e10', concept: 'lgpd', type: 'mc',
          prompt: 'O que é mais sensível: o cadastro do usuário (nome, CPF, telefone) ou o histórico de empréstimos?',
          opcoes: [
            { t: 'O histórico: diz o que a pessoa lê, e o que lê diz o que ela pensa', ok: true, por: 'Quem leu o quê, e quando, revela muito mais que o CPF.' },
            { t: 'O cadastro, porque tem CPF', por: 'CPF identifica, mas o histórico revela opiniões e interesses.' },
            { t: 'São iguais', por: 'O histórico expõe mais.' },
            { t: 'Nenhum é dado pessoal', por: 'Os dois são.' },
          ],
        },
        {
          id: 'u15e11', concept: 'lgpd', type: 'mc',
          prompt: 'A biblioteca guarda <code>data_nascimento</code> só para saber se o usuário é menor de idade. O que fazer?',
          opcoes: [
            { t: 'Guardar a resposta: e_menor (booleano)', ok: true, por: 'A regra continua funcionando e o dado pessoal sai (necessidade, art. 6º, III).' },
            { t: 'Manter a data, por garantia', por: '"Por garantia" não é finalidade.' },
            { t: 'Guardar a data criptografada', por: 'Protege, mas continua guardando mais do que precisa.' },
            { t: 'Pedir o RG também', por: 'Piora: mais dado pessoal sem necessidade.' },
          ],
        },
        {
          id: 'u15e12', concept: 'lgpd', type: 'order',
          prompt: 'Ordene o caminho de decisão aplicado a cada atributo.',
          pieces: ['Identifica pessoa?', 'É sensível (art. 5º, II)?', 'Tem finalidade declarada?'],
          exp: 'Sem finalidade declarada, o atributo é candidato a sair do modelo.',
        },
        {
          id: 'u15e13', concept: 'lgpd', type: 'mc',
          prompt: '"Finalidade: cadastro." Qual o problema?',
          opcoes: [
            { t: '"Cadastro" não é finalidade, é lugar; finalidade diz para quê (ex.: avisar a devolução)', ok: true, por: 'Finalidade responde "o que quebra se eu apagar?".' },
            { t: 'Nenhum', por: 'É genérico demais para justificar o dado.' },
            { t: 'Deveria ser "sistema"', por: 'Continua sendo lugar, não propósito.' },
            { t: 'Finalidade não é obrigatória', por: 'A LGPD exige finalidade.' },
          ],
        },
        {
          id: 'u15e14', concept: 'lgpd', type: 'sql',
          prompt: 'Minimização na prática: crie a VIEW <code>vw_usuario_publico</code> só com <code>nome</code> e <code>municipio</code> (sem e-mail nem outros dados).',
          starter: 'CREATE VIEW vw_usuario_publico AS\nSELECT ',
          solution: 'CREATE VIEW vw_usuario_publico AS\nSELECT nome, municipio\nFROM usuario;',
          check: 'SELECT * FROM vw_usuario_publico ORDER BY nome;',
          ordered: true,
          erradas: ['CREATE VIEW vw_usuario_publico AS SELECT nome, email, municipio FROM usuario;'],
          hint: 'CREATE VIEW nome AS SELECT colunas FROM usuario;',
          exp: 'Quem consulta a VIEW não enxerga o e-mail. Mostrar só o necessário também é LGPD.',
        },
        {
          id: 'u15e15', concept: 'lgpd', type: 'sql',
          prompt: 'A gestão quer saber <b>quantos</b> usuários são menores, não <b>quem</b>. Responda numa coluna <code>menores</code>.',
          starter: 'SELECT \nFROM usuario;',
          solution: 'SELECT COUNT(*) AS menores\nFROM usuario\nWHERE e_menor;',
          alternativas: ['SELECT COUNT(*) FILTER (WHERE e_menor) AS menores FROM usuario;'],
          hint: 'COUNT(*) com WHERE e_menor',
          exp: 'Preciso do dado ou só da resposta? Aqui, só do número.',
        },
      ],
    },
  ],
};
