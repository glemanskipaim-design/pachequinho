// Normalização
const CHAVES_AUTOR_EMAIL = `SELECT kcu.column_name, tc.constraint_type
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON kcu.constraint_name = tc.constraint_name AND kcu.table_name = tc.table_name
WHERE tc.table_name = 'autor_email' AND tc.constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY')
ORDER BY 2, 1;`;

export default {
  id: 'u01',
  titulo: 'Normalização',
  cor: '#6aa36f',
  conceitos: {
    anomalias: 'As três anomalias',
    df: 'Dependência funcional',
    fn1: '1FN',
    fn2: '2FN',
    fn3: '3FN e BCNF',
    desnorm: 'Desnormalização e valor histórico',
  },
  guia: [
    '<b>Normalização é remédio, não etiqueta</b>: serve para tirar a redundância que gera falhas de integridade.',
    '<b>As três anomalias</b> (tabela alocacao com projeto + colaborador): <b>atualização</b> (Gabriel muda de categoria e é preciso alterar várias linhas; esquecer uma deixa o banco inconsistente), <b>inserção</b> (não dá para cadastrar um projeto sem colaborador alocado), <b>exclusão</b> (apagar a última alocação de MAN023 apaga a existência do projeto).',
    '<b>Dependência funcional X → Y</b>: conhecendo X, Y fica determinado de forma única. <code>cod_colab → nome</code> vale; <code>nome → cod_colab</code> não vale (homônimos). DF é regra do mundo real, <b>não coincidência da amostra</b>.',
    '<b>1FN</b>: cada célula guarda um valor atômico. Multivalorado (<code>telefones = "55 9999-1111, 55 9888-2222"</code>) vira tabela própria (dono + valor). <code>telefone1, telefone2, telefone3</code> é a solução errada.',
    '<b>2FN</b>: 1FN + nenhum atributo não-chave depende de <b>parte</b> da chave composta (dependência parcial). Com PK de uma coluna só, não há dependência parcial.',
    '<b>3FN</b>: 2FN + nenhum não-chave depende de outro não-chave (dependência transitiva, "nada de dois saltos"): <code>cod_colab → categoria → salario</code> pede a tabela <code>plano_cargos(categoria, salario)</code>.',
    '<b>BCNF</b>: para toda DF X → Y não trivial, X é superchave (todo determinante é chave candidata). É uma 3FN mais rígida.',
    '<b>Valor histórico</b> (dilema da <code>multa_dia</code>): o valor cobrado num empréstimo de junho (R$ 0,50) mora no próprio fato; ler da política vigente (R$ 1,00) alteraria o passado.',
    '<b>Desnormalizar só documentado</b> (ADR): por quê (qual requisito de desempenho, histórico ou auditoria), custo (onde surge redundância) e sincronização (que mecanismo/gatilho mantém a consistência).',
  ],
  licoes: [
    {
      id: 'u01l1',
      titulo: 'Anomalias e DFs',
      exercicios: [
        {
          id: 'u01e01', concept: 'anomalias', type: 'mc',
          prompt: 'Na tabela <code>alocacao(projeto, tipo, colab, nome, categoria, salario)</code>, Gabriel aparece em duas linhas. A categoria dele muda e alguém atualiza só uma das linhas. Que anomalia é essa?',
          opcoes: [
            { t: 'Anomalia de atualização', ok: true, por: 'O mesmo fato está em várias linhas; mudar uma e esquecer outra deixa o banco contraditório.' },
            { t: 'Anomalia de inserção', por: 'Inserção é não conseguir cadastrar um fato sem outro (ex.: projeto sem colaborador).' },
            { t: 'Anomalia de exclusão', por: 'Exclusão é perder um fato ao apagar outro (ex.: o projeto some com a última alocação).' },
            { t: 'Nenhuma: repetir linha é só deselegante', por: 'Repetir não é só estética, gera risco real de inconsistência.' },
          ],
        },
        {
          id: 'u01e02', concept: 'anomalias', type: 'mc',
          prompt: 'O projeto <code>DEV099</code> foi aprovado, mas não dá para cadastrá-lo porque ainda não há colaborador alocado (a PK é <code>(projeto, colab)</code>). Que anomalia é essa?',
          opcoes: [
            { t: 'Inserção', ok: true, por: 'Um fato (o projeto) depende de outro (a alocação) para poder existir.' },
            { t: 'Atualização', por: 'Atualização é ter de mudar o mesmo dado em várias linhas.' },
            { t: 'Exclusão', por: 'Exclusão aparece quando você apaga, não quando tenta cadastrar.' },
            { t: 'Violação de FK', por: 'Não há FK envolvida: é a própria estrutura da tabela que mistura dois fatos.' },
          ],
        },
        {
          id: 'u01e03', concept: 'anomalias', type: 'mc',
          prompt: 'Removeram a última alocação do projeto <code>MAN023</code> e, junto, sumiu do banco o tipo do projeto ("Manutenção"). Que anomalia é essa?',
          opcoes: [
            { t: 'Exclusão', ok: true, por: 'Apagar um fato (a alocação) levou junto outro fato independente (o projeto).' },
            { t: 'Inserção', por: 'Inserção é a dificuldade de cadastrar, não de apagar.' },
            { t: 'Atualização', por: 'Nada foi atualizado; houve perda por DELETE.' },
            { t: 'CASCADE', por: 'CASCADE é uma opção de FK. Aqui o problema é a tabela misturar dois assuntos.' },
          ],
        },
        {
          id: 'u01e04', concept: 'df', type: 'mc',
          prompt: 'Qual dependência funcional é válida no caso <code>alocacao(projeto, tipo, colab, nome, categoria, salario)</code>?',
          opcoes: [
            { t: '<code>colab → nome</code>', ok: true, por: 'Conhecendo o código do colaborador, o nome está determinado.' },
            { t: '<code>nome → colab</code>', por: 'Homônimos podem existir: dois "Gabriel" teriam códigos diferentes.' },
            { t: '<code>tipo → projeto</code>', por: 'Vários projetos podem ser do mesmo tipo; a seta está invertida.' },
            { t: '<code>salario → colab</code>', por: 'Vários colaboradores podem ganhar o mesmo salário.' },
          ],
        },
        {
          id: 'u01e05', concept: 'df', type: 'mc',
          prompt: 'Nos dados de hoje, todo livro com 300 páginas é da Pearson. Então <code>paginas → editora</code> é uma DF?',
          opcoes: [
            { t: 'Não: DF é regra do mundo real, não coincidência da amostra', ok: true, por: 'Amanhã entra um livro de 300 páginas da Rocco. A DF precisa valer sempre.' },
            { t: 'Sim, os dados comprovam', por: 'É exatamente a armadilha: regra que só parece verdadeira na amostra.' },
            { t: 'Sim, se a tabela tiver mais de 100 linhas', por: 'Volume não transforma coincidência em regra de negócio.' },
            { t: 'Só se houver índice em paginas', por: 'Índice é físico; DF é uma restrição do domínio.' },
          ],
        },
        {
          id: 'u01e06', concept: 'df', type: 'fill',
          prompt: 'Complete a notação: "conhecendo o código do colaborador, o nome fica determinado" se escreve <code>cod_colab ___ nome</code>.',
          answers: ['→', '->'],
          placeholder: 'símbolo',
          exp: 'X → Y lê-se "X determina Y". No teclado, vale escrever ->.',
        },
      ],
    },
    {
      id: 'u01l2',
      titulo: '1FN, 2FN e 3FN',
      exercicios: [
        {
          id: 'u01e07', concept: 'fn1', type: 'mc',
          prompt: 'A coluna <code>telefones</code> guarda <code>"55 9999-1111, 55 9888-2222"</code>. Qual a solução de 1FN?',
          opcoes: [
            { t: 'Tabela <code>usuario_telefone(id_usuario, telefone)</code> com PK composta', ok: true, por: 'Multivalorado vira tabela própria: o dono + o valor formam a chave.' },
            { t: 'Colunas <code>telefone1, telefone2, telefone3</code>', por: 'É a "solução errada" clássica: limita a 3, gera nulos e continua sendo grupo repetido.' },
            { t: 'Guardar como JSON na mesma coluna', por: 'JSON/ARRAY não servem para fugir da modelagem; a célula continua não atômica.' },
            { t: 'Trocar a vírgula por ponto e vírgula', por: 'O separador não importa: a célula ainda guarda vários valores.' },
          ],
        },
        {
          id: 'u01e08', concept: 'fn1', type: 'sql',
          prompt: 'Um autor pode ter vários e-mails. Crie a tabela <code>autor_email</code> com <code>id_autor</code> (FK para <code>autor</code>) e <code>email VARCHAR(120)</code>, com <b>PK composta</b> pelas duas colunas.',
          starter: 'CREATE TABLE autor_email (\n  \n);',
          solution: 'CREATE TABLE autor_email (\n  id_autor INTEGER REFERENCES autor (id_autor),\n  email VARCHAR(120),\n  PRIMARY KEY (id_autor, email)\n);',
          check: CHAVES_AUTOR_EMAIL,
          ordered: true,
          hint: 'Padrão: PRIMARY KEY (dono, valor) e REFERENCES na coluna do dono.',
          exp: 'A conferência lê o information_schema: a PK tem as duas colunas e a FK está em id_autor.',
        },
        {
          id: 'u01e09', concept: 'fn2', type: 'mc',
          prompt: '<code>alocacao(cod_projeto, cod_colab, nome_colab, horas)</code>, PK <code>(cod_projeto, cod_colab)</code>. Qual o problema?',
          opcoes: [
            { t: '<code>nome_colab</code> depende só de <code>cod_colab</code>: dependência parcial, viola a 2FN', ok: true, por: 'Depender de uma fração da chave composta é a definição de dependência parcial.' },
            { t: 'Dependência transitiva, viola a 3FN', por: 'Transitiva é não-chave → não-chave. Aqui o nome depende de parte da chave.' },
            { t: 'Viola a 1FN', por: 'Todos os valores são atômicos; o problema é de dependência.' },
            { t: 'Nenhum: horas depende da chave inteira', por: 'horas está ok, mas nome_colab não.' },
          ],
        },
        {
          id: 'u01e10', concept: 'fn2', type: 'mc',
          prompt: 'Uma tabela em 1FN cuja PK tem <b>uma coluna só</b> pode violar a 2FN?',
          opcoes: [
            { t: 'Não: dependência parcial só existe com chave composta', ok: true, por: 'Não há "parte" de uma chave de uma coluna. Ela já está em 2FN (mas pode violar a 3FN).' },
            { t: 'Sim, sempre que houver mais de 3 colunas', por: 'O número de colunas não define a forma normal.' },
            { t: 'Sim, se houver dependência transitiva', por: 'Transitiva viola a 3FN, não a 2FN.' },
            { t: 'Depende do SGBD', por: 'Formas normais são teoria do modelo relacional, não do SGBD.' },
          ],
        },
        {
          id: 'u01e11', concept: 'fn3', type: 'mc',
          prompt: '<code>colaborador(cod_colab, nome, categoria, salario)</code> com <code>categoria → salario</code>. Como levar à 3FN?',
          opcoes: [
            { t: 'Criar <code>plano_cargos(categoria, salario)</code>; colaborador fica com categoria', ok: true, por: 'Exatamente a decomposição para a 3FN: o salário passa a depender da chave da própria tabela.' },
            { t: 'Mover salario para alocacao', por: 'Espalharia o salário por todas as alocações: mais redundância.' },
            { t: 'Apagar a coluna categoria', por: 'Perde informação; a regra categoria → salário some.' },
            { t: 'Criar um índice em categoria', por: 'Índice acelera busca, não tira redundância.' },
          ],
        },
        {
          id: 'u01e12', concept: 'fn3', type: 'mc',
          prompt: 'Qual frase define a <b>BCNF</b>?',
          opcoes: [
            { t: 'Em toda DF X → Y não trivial, X é superchave', ok: true, por: 'Todo determinante precisa ser chave candidata. É a 3FN "sem exceções".' },
            { t: 'Não há atributos multivalorados', por: 'Essa é a 1FN.' },
            { t: 'Não há dependência parcial', por: 'Essa é a 2FN.' },
            { t: 'Toda tabela tem PK numérica', por: 'Tipo de chave não tem relação com forma normal.' },
          ],
        },
        {
          id: 'u01e13', concept: 'fn3', type: 'order',
          prompt: 'Coloque os passos da normalização na ordem.',
          pieces: ['Valores atômicos (1FN)', 'Sem dependência parcial (2FN)', 'Sem dependência transitiva (3FN)', 'Todo determinante é chave (BCNF)'],
        },
        {
          id: 'u01e14', concept: 'fn3', type: 'mc',
          prompt: 'Que tipo de dependência é <code>cod_colab → categoria → salario</code>?',
          opcoes: [
            { t: 'Transitiva', ok: true, por: 'O salário depende do colaborador só "através" da categoria: dois saltos.' },
            { t: 'Parcial', por: 'Parcial envolve parte de uma chave composta.' },
            { t: 'Multivalorada', por: 'Não há vários valores numa célula.' },
            { t: 'Trivial', por: 'Trivial é X → Y com Y contido em X.' },
          ],
        },
      ],
    },
    {
      id: 'u01l3',
      titulo: 'Valor histórico e ADR',
      exercicios: [
        {
          id: 'u01e15', concept: 'desnorm', type: 'mc',
          prompt: 'A multa era R$ 0,50/dia até 30/06 e passou a R$ 1,00/dia em 01/07. Onde deve ficar o valor cobrado de um empréstimo de junho?',
          opcoes: [
            { t: 'No próprio empréstimo/multa, como valor histórico do fato', ok: true, por: 'O fato registra o que valia quando aconteceu; a política vigente não pode reescrever o passado.' },
            { t: 'Sempre lido da tabela de política vigente', por: 'É a armadilha: alteraria os empréstimos retroativos.' },
            { t: 'Calculado na aplicação na hora de mostrar', por: 'Daria R$ 1,00 para junho também.' },
            { t: 'Não precisa guardar', por: 'Sem guardar, ninguém comprova o que foi cobrado.' },
          ],
        },
        {
          id: 'u01e16', concept: 'desnorm', type: 'mc',
          prompt: 'Quando quebrar a 3FN é aceitável?',
          opcoes: [
            { t: 'Quando a decisão é documentada (ADR): por quê, custo e sincronização', ok: true, por: '"Manter em 3FN é a regra; desnormalizar exige justificativa técnica formal."' },
            { t: 'Sempre que a consulta tiver JOIN', por: 'JOIN não é motivo por si só.' },
            { t: 'Nunca', por: 'É aceitável, mas só documentada.' },
            { t: 'Quando a tabela tiver muitas colunas', por: 'Número de colunas não justifica nada.' },
          ],
        },
        {
          id: 'u01e17', concept: 'desnorm', type: 'mc',
          prompt: 'Num ADR de desnormalização, o item <b>sincronização</b> responde a qual pergunta?',
          opcoes: [
            { t: 'Que mecanismo (ex.: trigger) mantém a cópia redundante consistente?', ok: true, por: 'Se o dado existe duas vezes, alguém precisa garantir que as duas cópias concordam.' },
            { t: 'Qual requisito motivou a quebra?', por: 'Esse é o item "por quê".' },
            { t: 'Onde surge redundância?', por: 'Esse é o item "custo".' },
            { t: 'Quando o backup roda?', por: 'Backup não faz parte do ADR de normalização.' },
          ],
        },
        {
          id: 'u01e18', concept: 'fn1', type: 'sql',
          prompt: 'O banco de treino já tem uma tabela de telefones (1FN aplicada). Liste <code>nome</code> do usuário e <code>telefone</code>, ordenados por nome e depois por telefone.',
          starter: 'SELECT \nFROM usuario u\nJOIN usuario_telefone t ON ',
          solution: 'SELECT u.nome, t.telefone\nFROM usuario u\nJOIN usuario_telefone t ON t.id_usuario = u.id_usuario\nORDER BY u.nome, t.telefone;',
          ordered: true,
          hint: 'A tabela usuario_telefone tem (id_usuario, telefone). Junte pelo id_usuario.',
        },
      ],
    },
  ],
};
