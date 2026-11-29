// Sistemas de dados: por que um SGBD, evolução dos modelos e níveis de abstração
export default {
  id: 'u12',
  titulo: 'Sistemas de dados e SGBD',
  cor: '#5aa9a0',
  conceitos: {
    sgbd: 'Por que um SGBD',
    evolucao: 'Evolução dos modelos',
    niveis: 'Níveis de abstração',
  },
  guia: [
    '<b>E se não existisse banco de dados?</b> Uma rede social com 1 milhão de usuários: onde ficam as fotos? Dois postam ao mesmo tempo? O servidor cai no meio do upload? Achar 1 foto entre 50 milhões?',
    '<b>Arquivo solto × SGBD</b>: três pessoas editam junto e a última gravação vence (arquivo) × acesso controlado, ninguém sobrescreve ninguém (SGBD). Falhou, perdeu × volta ao último estado válido. Buscar = ler tudo × busca direta por índice.',
    '<b>Os quatro problemas</b> que o SGBD resolve: <b>concorrência</b> (muitos ao mesmo tempo), <b>integridade</b> (dado sempre válido), <b>recuperação</b> (falhou, não perdeu) e <b>performance</b> (achar rápido, sempre).',
    'Um SGBD não é um lugar de guardar: é um <b>conjunto de garantias</b>.',
    '<b>Cada geração resolveu uma dor</b>: 1960 arquivos sequenciais (achar um registro = ler todos → índices e acesso direto) · 1970 modelo relacional de Codd (programa preso à estrutura física → <b>independência de dados</b>) · 1990 objeto-relacional (tipos customizados) · 2000 NoSQL (escala global → documentos flexíveis) · 2020 bancos vetoriais (busca por similaridade, IA).',
    '<b>Três níveis de abstração</b>: <b>externo</b> (a tela do usuário, o que cada aplicação enxerga) · <b>lógico</b> (tabelas e relações) · <b>físico</b> (bytes no disco). A separação permite <b>mudar embaixo sem quebrar em cima</b>.',
    'Na prática, o nível externo aparece como <b>VIEW</b>: uma consulta com nome, que mostra a cada um só o que ele precisa.',
  ],
  licoes: [
    {
      id: 'u12l1',
      titulo: 'Arquivo × SGBD',
      exercicios: [
        {
          id: 'u12e01', concept: 'sgbd', type: 'mc',
          prompt: 'Três pessoas editam a mesma planilha da biblioteca e "a última gravação vence". Qual dos quatro problemas é esse?',
          opcoes: [
            { t: 'Concorrência', ok: true, por: 'Muitos ao mesmo tempo: sem controle, um sobrescreve o trabalho do outro.' },
            { t: 'Integridade', por: 'Integridade é o dado ser válido; aqui o problema é o acesso simultâneo.' },
            { t: 'Recuperação', por: 'Recuperação é voltar a um estado válido depois de uma falha.' },
            { t: 'Performance', por: 'Performance é achar rápido.' },
          ],
        },
        {
          id: 'u12e02', concept: 'sgbd', type: 'mc',
          prompt: 'Na planilha, o mesmo livro aparece como "Dom Casmurro", "dom casmurro" e "Dom Casmurro " e o CPF aparece com ponto, sem ponto e faltando. Que problema é esse?',
          opcoes: [
            { t: 'Integridade', ok: true, por: 'O dado não é confiável: o mesmo fato escrito de vários jeitos, campo obrigatório vazio.' },
            { t: 'Concorrência', por: 'Não há acesso simultâneo envolvido.' },
            { t: 'Performance', por: 'O problema não é velocidade.' },
            { t: 'Recuperação', por: 'Nada falhou; o dado já entrou errado.' },
          ],
        },
        {
          id: 'u12e03', concept: 'sgbd', type: 'mc',
          prompt: 'A luz caiu no meio de uma transferência de R$ 1000. O que um SGBD garante?',
          opcoes: [
            { t: 'Volta ao último estado válido: ou a transferência inteira, ou nada', ok: true, por: 'Recuperação: "falhou, não perdeu".' },
            { t: 'Fica metade feita, e alguém corrige à mão', por: 'É exatamente o que o SGBD evita.' },
            { t: 'Perde todos os dados do dia', por: 'O log de transações existe para não perder.' },
            { t: 'Depende do Excel', por: 'Planilha não oferece essa garantia.' },
          ],
        },
        {
          id: 'u12e04', concept: 'sgbd', type: 'mc',
          prompt: 'Achar um empréstimo entre milhões lendo a tabela inteira. Qual problema, e qual o remédio?',
          opcoes: [
            { t: 'Performance; remédio: índice (busca direta)', ok: true, por: 'Sem índice, buscar = ler tudo.' },
            { t: 'Integridade; remédio: CHECK', por: 'CHECK valida dado, não acelera busca.' },
            { t: 'Concorrência; remédio: transação', por: 'Não há disputa de acesso.' },
            { t: 'Recuperação; remédio: backup', por: 'Backup não acelera consultas.' },
          ],
        },
        {
          id: 'u12e05', concept: 'sgbd', type: 'fill',
          prompt: 'Complete: um SGBD não é um lugar de guardar, é um conjunto de ________.',
          answers: ['garantias', 'garantia'],
          exp: 'Concorrência, integridade, recuperação e performance.',
        },
        {
          id: 'u12e06', concept: 'sgbd', type: 'sql',
          prompt: 'Seu primeiro SELECT no banco da biblioteca: liste <code>titulo</code> e <code>ano_publicacao</code> de todos os livros, em ordem de título.',
          starter: 'SELECT \nFROM livro\nORDER BY titulo;',
          solution: 'SELECT titulo, ano_publicacao\nFROM livro\nORDER BY titulo;',
          ordered: true,
          hint: 'SELECT coluna1, coluna2 FROM tabela ORDER BY coluna;  (o botão Tabelas mostra as colunas)',
        },
        {
          id: 'u12e07', concept: 'sgbd', type: 'sql',
          prompt: 'Quantos exemplares (cópias físicas) a biblioteca tem? Uma coluna chamada <code>total</code>.',
          starter: 'SELECT \nFROM exemplar;',
          solution: 'SELECT COUNT(*) AS total\nFROM exemplar;',
          hint: 'COUNT(*) conta linhas. Dê o nome com AS total.',
        },
      ],
    },
    {
      id: 'u12l2',
      titulo: 'Gerações e níveis',
      exercicios: [
        {
          id: 'u12e08', concept: 'evolucao', type: 'order',
          prompt: 'Coloque as gerações de bancos de dados em ordem cronológica.',
          pieces: ['Arquivos sequenciais (1960)', 'Modelo relacional de Codd (1970)', 'Objeto-relacional (1990)', 'NoSQL (2000)', 'Bancos vetoriais (2020)'],
        },
        {
          id: 'u12e09', concept: 'evolucao', type: 'mc',
          prompt: 'Que dor o modelo relacional (Codd, 1970) resolveu?',
          opcoes: [
            { t: 'Programa preso à estrutura física: trouxe independência de dados', ok: true, por: 'O programa pede o dado pela estrutura lógica, sem saber como ele está gravado.' },
            { t: 'Escala global', por: 'Essa foi a dor que levou ao NoSQL.' },
            { t: 'Busca por similaridade', por: 'Essa é a dos bancos vetoriais.' },
            { t: 'Ler o arquivo inteiro para achar um registro', por: 'Isso foi resolvido antes, com índices e acesso direto.' },
          ],
        },
        {
          id: 'u12e10', concept: 'evolucao', type: 'mc',
          prompt: 'Por que surgiram os bancos NoSQL (anos 2000)?',
          opcoes: [
            { t: 'A escala global quebrou o modelo: vieram documentos flexíveis', ok: true, por: 'Muitos dados, muito distribuídos, estrutura que muda.' },
            { t: 'Porque SQL foi proibido', por: 'SQL continua aí; NoSQL é complemento.' },
            { t: 'Para buscar por similaridade', por: 'Isso é dos vetoriais (2020).' },
            { t: 'Para ter tipos customizados', por: 'Isso é o objeto-relacional (1990).' },
          ],
        },
        {
          id: 'u12e11', concept: 'evolucao', type: 'mc',
          prompt: 'Um sistema de IA precisa achar "textos parecidos com este". Que geração de banco atende melhor?',
          opcoes: [
            { t: 'Banco vetorial', ok: true, por: 'Guarda vetores e busca por similaridade.' },
            { t: 'Arquivo sequencial', por: 'Teria de ler tudo e nem saberia o que é "parecido".' },
            { t: 'Relacional puro com LIKE', por: 'LIKE compara texto literal, não significado.' },
            { t: 'Planilha', por: 'Não é um banco.' },
          ],
        },
        {
          id: 'u12e12', concept: 'niveis', type: 'mc',
          prompt: 'A tela que o leitor da biblioteca vê (só título, autor e se está disponível) pertence a que nível de abstração?',
          opcoes: [
            { t: 'Externo', ok: true, por: 'O que cada aplicação/usuário enxerga.' },
            { t: 'Lógico', por: 'O lógico é o conjunto de tabelas e relações.' },
            { t: 'Físico', por: 'O físico são os bytes no disco.' },
            { t: 'Conceitual', por: 'Conceitual é o MER, sem tecnologia; a pergunta é sobre a arquitetura de três níveis.' },
          ],
        },
        {
          id: 'u12e13', concept: 'niveis', type: 'mc',
          prompt: 'Para que serve separar externo, lógico e físico?',
          opcoes: [
            { t: 'Mudar embaixo sem quebrar em cima (independência de dados)', ok: true, por: 'Trocar o disco ou criar um índice não quebra as telas.' },
            { t: 'Deixar o banco mais rápido', por: 'Não é esse o objetivo da separação.' },
            { t: 'Economizar espaço', por: 'Não tem relação com espaço.' },
            { t: 'Cumprir a LGPD', por: 'Ajuda a mostrar menos dados, mas o objetivo é a independência.' },
          ],
        },
        {
          id: 'u12e14', concept: 'niveis', type: 'order',
          prompt: 'Do mais próximo do usuário ao mais próximo do disco:',
          pieces: ['Externo (telas)', 'Lógico (tabelas e relações)', 'Físico (bytes no disco)'],
        },
        {
          id: 'u12e15', concept: 'niveis', type: 'sql',
          prompt: 'O nível externo na prática: crie a VIEW <code>vw_catalogo</code> com <code>titulo</code> e <code>ano_publicacao</code> dos livros (o que o leitor enxerga).',
          starter: 'CREATE VIEW vw_catalogo AS\nSELECT ',
          solution: 'CREATE VIEW vw_catalogo AS\nSELECT titulo, ano_publicacao\nFROM livro;',
          check: 'SELECT * FROM vw_catalogo ORDER BY titulo;',
          ordered: true,
          hint: 'CREATE VIEW nome AS SELECT colunas FROM tabela;',
          exp: 'A VIEW esconde ISBN, editora e categoria: o leitor vê só o que precisa. Se a tabela mudar por baixo, a VIEW pode continuar igual.',
        },
      ],
    },
  ],
};
