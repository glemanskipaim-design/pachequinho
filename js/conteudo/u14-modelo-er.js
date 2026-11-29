// Modelo Entidade-Relacionamento: entidades, atributos, relacionamentos, cardinalidades e níveis de modelo
export default {
  id: 'u14',
  titulo: 'Modelo Entidade-Relacionamento',
  cor: '#c7a14a',
  conceitos: {
    entidade: 'Entidade e atributos',
    relacionamento: 'Relacionamentos e cardinalidade',
    nivelmodelo: 'Conceitual, lógico e físico',
  },
  guia: [
    '<b>Antes "o que o sistema faz"; agora "o que ele guarda".</b>',
    '<b>Entidade é categoria, não ocorrência</b>: LIVRO, não "O Cortiço"; USUÁRIO, não "a Maria". A maior parte dos erros nasce de confundir as duas.',
    '<b>Quatro tipos de atributo</b>: simples (nome) · composto (endereço = rua, número, cidade) · multivalorado (telefones) · derivado (idade, que vem da data de nascimento).',
    '<b>Relacionamento</b> é o verbo que liga entidades (USUÁRIO <i>empresta</i> LIVRO) e também pode ter atributo ("data do empréstimo" mora no relacionamento).',
    '<b>Cardinalidade</b> 1:1, 1:N ou N:N, e ela é uma <b>regra de negócio</b>: descobre-se perguntando a quem trabalha no domínio.',
    '<b>Notação de Chen (1976)</b>: retângulo = entidade · elipse = atributo · losango = relacionamento · linha = conecta e leva a cardinalidade.',
    '<b>Conceitual → lógico → físico</b>: MER sem tecnologia · tabelas, chaves e relações · banco em produção, com tipos e índices.',
    '<b>Teste de realidade</b>: "a biblioteca tem 3 exemplares" separa LIVRO (a obra: título, autor, ISBN) de EXEMPLAR (a cópia que se empresta). Um LIVRO tem vários EXEMPLARES.',
    '<b>Verbo que guarda história vira substantivo</b>: EMPRÉSTIMO tem atributos próprios (data, devolução, multa), se relaciona com USUÁRIO e EXEMPLAR e precisa ser rastreado, então é entidade.',
  ],
  licoes: [
    {
      id: 'u14l1',
      titulo: 'Entidades e atributos',
      exercicios: [
        {
          id: 'u14e01', concept: 'entidade', type: 'mc',
          prompt: 'Qual destas é uma <b>entidade</b> no MER da biblioteca?',
          opcoes: [
            { t: 'LIVRO', ok: true, por: 'Uma categoria sobre a qual guardamos dados.' },
            { t: '"Dom Casmurro"', por: 'É uma ocorrência (uma linha), não a categoria.' },
            { t: 'Maria, a bibliotecária', por: 'Ocorrência de USUÁRIO/FUNCIONÁRIO.' },
            { t: 'emprestar', por: 'Verbo é relacionamento (a não ser que guarde história e vire entidade).' },
          ],
        },
        {
          id: 'u14e02', concept: 'entidade', type: 'mc',
          prompt: '<code>endereço</code> = rua + número + cidade. Que tipo de atributo?',
          opcoes: [
            { t: 'Composto', ok: true, por: 'Tem partes; no lógico, cada parte vira uma coluna.' },
            { t: 'Multivalorado', por: 'Multivalorado é ter vários valores (vários telefones).' },
            { t: 'Derivado', por: 'Derivado é calculado de outro (idade).' },
            { t: 'Simples', por: 'Simples não se divide.' },
          ],
        },
        {
          id: 'u14e03', concept: 'entidade', type: 'mc',
          prompt: 'Um usuário pode ter vários <code>telefones</code>. Que tipo de atributo?',
          opcoes: [
            { t: 'Multivalorado', ok: true, por: 'No lógico, vira tabela própria (dono + valor).' },
            { t: 'Composto', por: 'Composto tem partes; aqui são vários valores.' },
            { t: 'Derivado', por: 'Não é calculado.' },
            { t: 'Chave', por: 'Telefone não identifica o usuário.' },
          ],
        },
        {
          id: 'u14e04', concept: 'entidade', type: 'mc',
          prompt: '<code>idade</code>, quando já existe <code>data_nascimento</code>, é um atributo...',
          opcoes: [
            { t: 'Derivado: não se guarda, se calcula', ok: true, por: 'Guardado, ficaria errado no dia seguinte ao aniversário.' },
            { t: 'Composto', por: 'Não tem partes.' },
            { t: 'Multivalorado', por: 'É um valor só.' },
            { t: 'Chave candidata', por: 'Muita gente tem a mesma idade.' },
          ],
        },
        {
          id: 'u14e05', concept: 'entidade', type: 'mc',
          prompt: 'Na notação de Chen, o que é representado por um <b>losango</b>?',
          opcoes: [
            { t: 'Relacionamento', ok: true, por: 'Retângulo = entidade, elipse = atributo, losango = relacionamento.' },
            { t: 'Entidade', por: 'Entidade é o retângulo.' },
            { t: 'Atributo', por: 'Atributo é a elipse.' },
            { t: 'Chave primária', por: 'A chave é um atributo sublinhado.' },
          ],
        },
        {
          id: 'u14e06', concept: 'entidade', type: 'mc',
          prompt: '"A biblioteca tem 3 exemplares de Dom Casmurro." Quantas linhas isso dá em LIVRO e em EXEMPLAR?',
          opcoes: [
            { t: '1 em LIVRO e 3 em EXEMPLAR', ok: true, por: 'A obra é uma só; as cópias físicas são três.' },
            { t: '3 em LIVRO', por: 'Repetiria título, autor e ISBN três vezes.' },
            { t: '1 em LIVRO e nenhuma em EXEMPLAR', por: 'Aí não dá para saber qual cópia foi emprestada.' },
            { t: '3 e 3', por: 'A obra não se repete.' },
          ],
        },
        {
          id: 'u14e07', concept: 'entidade', type: 'sql',
          prompt: 'Veja o "teste dos 3 exemplares" no banco: liste <code>tombo</code> e <code>situacao</code> dos exemplares do livro <b>Dom Casmurro</b>, por tombo.',
          starter: 'SELECT x.tombo, x.situacao\nFROM exemplar x\nJOIN livro l ON \nWHERE ',
          solution: "SELECT x.tombo, x.situacao\nFROM exemplar x\nJOIN livro l ON l.id_livro = x.id_livro\nWHERE l.titulo = 'Dom Casmurro'\nORDER BY x.tombo;",
          ordered: true,
          hint: "JOIN livro l ON l.id_livro = x.id_livro WHERE l.titulo = 'Dom Casmurro'",
          exp: 'Um livro, três exemplares, cada um com sua situação: só dá para emprestar "qual dos três" porque EXEMPLAR é entidade.',
        },
      ],
    },
    {
      id: 'u14l2',
      titulo: 'Relacionamentos e níveis',
      exercicios: [
        {
          id: 'u14e08', concept: 'relacionamento', type: 'mc',
          prompt: 'USUÁRIO e EMPRÉSTIMO: qual cardinalidade?',
          opcoes: [
            { t: '1:N (um usuário faz vários empréstimos; cada empréstimo é de um usuário)', ok: true, por: 'No lógico, a FK fica no lado N (emprestimo.id_usuario).' },
            { t: 'N:N', por: 'Cada empréstimo tem um único usuário.' },
            { t: '1:1', por: 'Um usuário pode pegar vários livros ao longo do tempo.' },
            { t: 'Não há relacionamento', por: 'Há: quem pegou.' },
          ],
        },
        {
          id: 'u14e09', concept: 'relacionamento', type: 'mc',
          prompt: 'LIVRO e AUTOR: qual cardinalidade?',
          opcoes: [
            { t: 'N:N', ok: true, por: 'Um livro pode ter vários autores e um autor, vários livros. No lógico vira tabela associativa.' },
            { t: '1:N', por: 'Livros com dois autores quebrariam o modelo.' },
            { t: '1:1', por: 'Machado de Assis tem vários livros.' },
            { t: 'Autor é atributo de livro', por: 'E o livro com quatro autores?' },
          ],
        },
        {
          id: 'u14e10', concept: 'relacionamento', type: 'mc',
          prompt: 'Onde mora a "data do empréstimo" no MER, se EMPRÉSTIMO ainda for só o losango entre USUÁRIO e EXEMPLAR?',
          opcoes: [
            { t: 'No relacionamento (atributo do relacionamento)', ok: true, por: 'Não é do usuário nem do exemplar: é do fato que liga os dois.' },
            { t: 'Em USUÁRIO', por: 'O usuário tem vários empréstimos, cada um com sua data.' },
            { t: 'Em EXEMPLAR', por: 'O exemplar é emprestado várias vezes.' },
            { t: 'Em lugar nenhum', por: 'É dado essencial.' },
          ],
        },
        {
          id: 'u14e11', concept: 'relacionamento', type: 'mc',
          prompt: 'Por que EMPRÉSTIMO costuma virar <b>entidade</b>, e não só relacionamento?',
          opcoes: [
            { t: 'Tem atributos próprios, se relaciona com outras coisas (multa, funcionário) e precisa ser rastreado', ok: true, por: '"Verbo que guarda história virou substantivo."' },
            { t: 'Porque todo verbo vira entidade', por: 'Só o que guarda história e se relaciona.' },
            { t: 'Porque o brModelo exige', por: 'É decisão de modelagem, não da ferramenta.' },
            { t: 'Para economizar tabelas', por: 'Não economiza nada.' },
          ],
        },
        {
          id: 'u14e12', concept: 'relacionamento', type: 'mc',
          prompt: 'Quem decide se USUÁRIO–RESERVA é 1:N ou N:N?',
          opcoes: [
            { t: 'O domínio: cardinalidade é regra de negócio, descobre-se perguntando', ok: true, por: 'É a bibliotecária que sabe se alguém reserva vários livros.' },
            { t: 'O SGBD', por: 'O SGBD só aplica o que você modelou.' },
            { t: 'O tamanho da tabela', por: 'Volume não muda a regra.' },
            { t: 'Tanto faz', por: 'Muda onde a FK mora e se há associativa.' },
          ],
        },
        {
          id: 'u14e13', concept: 'relacionamento', type: 'sql',
          prompt: 'O N:N no banco: quais livros têm <b>mais de um autor</b>? Colunas <code>titulo</code> e <code>autores</code> (quantidade), por título.',
          starter: 'SELECT l.titulo, COUNT(*) AS autores\nFROM livro l\nJOIN livro_autor la ON la.id_livro = l.id_livro\n',
          solution: 'SELECT l.titulo, COUNT(*) AS autores\nFROM livro l\nJOIN livro_autor la ON la.id_livro = l.id_livro\nGROUP BY l.id_livro, l.titulo\nHAVING COUNT(*) > 1\nORDER BY l.titulo;',
          ordered: true,
          hint: 'GROUP BY l.id_livro, l.titulo HAVING COUNT(*) > 1',
          exp: 'A tabela livro_autor é a associativa do N:N: cada linha é um par (livro, autor).',
        },
        {
          id: 'u14e14', concept: 'nivelmodelo', type: 'mc',
          prompt: '"ISBN é VARCHAR de 13 posições": em que nível de modelo está essa decisão?',
          opcoes: [
            { t: 'Físico', ok: true, por: 'Tipo concreto do SGBD é decisão de implementação; no conceitual, ISBN é só "texto".' },
            { t: 'Conceitual', por: 'O conceitual não tem tecnologia.' },
            { t: 'Externo', por: 'Externo é a visão do usuário.' },
            { t: 'Nenhum', por: 'É uma decisão de projeto, e do nível físico.' },
          ],
        },
        {
          id: 'u14e15', concept: 'nivelmodelo', type: 'order',
          prompt: 'Ordene as etapas do projeto de banco.',
          pieces: ['Conceitual (MER, sem tecnologia)', 'Lógico (tabelas, chaves, relações)', 'Físico (tipos, índices, banco em produção)'],
        },
      ],
    },
  ],
};
