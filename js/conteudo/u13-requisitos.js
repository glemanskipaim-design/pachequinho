// Requisitos e arquiteturas: RF × RNF, user story, MoSCoW, arquiteturas, OLTP × OLAP
export default {
  id: 'u13',
  titulo: 'Requisitos e arquiteturas',
  cor: '#8aa35a',
  conceitos: {
    rfrnf: 'Funcional × não-funcional',
    historia: 'User story e prioridade',
    arquitetura: 'Onde o banco mora',
    oltp: 'OLTP × OLAP',
  },
  guia: [
    '<b>Antes de modelar, entender.</b> Requisito <b>funcional</b> = o que o sistema faz ("registrar empréstimo de exemplar"). <b>Não-funcional</b> = quão bem faz ("registrar em menos de 3 segundos").',
    '<b>A régua</b>: "feito ou não feito" é funcional; "precisa de número para saber se está bom" é não-funcional. "O sistema deve ser rápido" não é verificável: falta o número.',
    '<b>Requisito sem persona é chute.</b> Bibliotecária, estudante e quem reserva 5 exemplares querem coisas incompatíveis: requisito nasce de conflito, não de lista de desejos.',
    '<b>User story</b>: <i>Como</i> (persona), <i>quero</i> (ação), <i>para</i> (valor) + <b>critério de aceite</b>. O "para" carrega o motivo: sem ele vira tarefa, e tarefa não se discute.',
    '<b>MoSCoW</b>: <b>M</b>ust (sem isso não abre) · <b>S</b>hould (dói, mas espera) · <b>C</b>ould (se sobrar tempo) · <b>W</b>on\'t have this time (agora não). A pergunta: "se isso não existir na inauguração, abre?"',
    '<b>Cinco dimensões de RNF</b>: segurança, performance, disponibilidade, acessibilidade e escalabilidade. Sistema raramente morre por falta de funcionalidade; morre por não aguentar.',
    '<b>Onde o banco mora</b>: centralizada (1 servidor; caiu a internet, para tudo; você cuida) · distribuída (um por unidade; a unidade opera sozinha; você cuida de vários) · cloud-native (serviço gerenciado; custo mensal; o provedor cuida). Não há arquitetura certa, há arquitetura <b>justificada</b>.',
    '<b>OLTP × OLAP</b>: OLTP = muitas operações pequenas, agora (registrar 1 empréstimo, ~0,01 s). OLAP = poucas consultas enormes (relatório anual). Otimizar um piora o outro: o relatório trava o balcão.',
  ],
  licoes: [
    {
      id: 'u13l1',
      titulo: 'Requisitos',
      exercicios: [
        {
          id: 'u13e01', concept: 'rfrnf', type: 'mc',
          prompt: '"O sistema deve registrar o empréstimo de um exemplar." Que tipo de requisito é?',
          opcoes: [
            { t: 'Funcional', ok: true, por: 'Diz o que o sistema faz: feito ou não feito.' },
            { t: 'Não-funcional', por: 'Não há medida de qualidade; é uma função.' },
            { t: 'Regra de banco', por: 'É um requisito do sistema.' },
            { t: 'Persona', por: 'Persona é para quem o sistema é.' },
          ],
        },
        {
          id: 'u13e02', concept: 'rfrnf', type: 'mc',
          prompt: '"O empréstimo deve ser registrado em menos de 3 segundos." Que tipo de requisito é?',
          opcoes: [
            { t: 'Não-funcional', ok: true, por: 'Precisa de número para saber se está bom: é quão bem o sistema faz.' },
            { t: 'Funcional', por: 'O registrar é funcional; o "em menos de 3 s" é a qualidade.' },
            { t: 'Critério de MoSCoW', por: 'MoSCoW é prioridade.' },
            { t: 'Não é requisito', por: 'É requisito, e verificável.' },
          ],
        },
        {
          id: 'u13e03', concept: 'rfrnf', type: 'mc',
          prompt: 'O que está errado em "o sistema deve ser rápido"?',
          opcoes: [
            { t: 'Não é verificável: falta o número (rápido quanto, sob que carga?)', ok: true, por: 'RNF precisa de medida para ser testado.' },
            { t: 'Nada, está ótimo', por: 'Ninguém consegue dizer se foi cumprido.' },
            { t: 'Deveria ser funcional', por: 'É não-funcional, mas mal escrito.' },
            { t: 'Rapidez não é requisito', por: 'É, desde que medida (performance).' },
          ],
        },
        {
          id: 'u13e04', concept: 'rfrnf', type: 'mc',
          prompt: '"O sistema cresce de 1 para 7 unidades sem precisar ser refeito." Que dimensão de RNF é essa?',
          opcoes: [
            { t: 'Escalabilidade', ok: true, por: 'Cresce sem quebrar.' },
            { t: 'Disponibilidade', por: 'Disponibilidade é estar de pé no horário.' },
            { t: 'Acessibilidade', por: 'Acessibilidade é ser usável por todos.' },
            { t: 'Segurança', por: 'Segurança é proteger o dado.' },
          ],
        },
        {
          id: 'u13e05', concept: 'historia', type: 'order',
          prompt: 'Monte a user story na ordem certa.',
          pieces: ['Como bibliotecária,', 'quero registrar empréstimo por código de barras,', 'para não digitar o título inteiro.', 'Aceite: confirma em menos de 3 s.'],
        },
        {
          id: 'u13e06', concept: 'historia', type: 'mc',
          prompt: 'Por que o "para" da user story importa?',
          opcoes: [
            { t: 'Carrega o motivo; sem ele vira tarefa, e tarefa não se discute', ok: true, por: 'Com o motivo, dá para propor uma solução melhor.' },
            { t: 'É só para ficar bonito', por: 'É a parte mais importante.' },
            { t: 'Define a persona', por: 'A persona vem no "como".' },
            { t: 'Define o prazo', por: 'Prazo não faz parte da história.' },
          ],
        },
        {
          id: 'u13e07', concept: 'historia', type: 'mc',
          prompt: 'No MoSCoW, "sem isso a biblioteca não abre" é...',
          opcoes: [
            { t: 'Must have', ok: true, por: 'Obrigatório para a inauguração.' },
            { t: 'Should have', por: 'Should dói, mas espera.' },
            { t: 'Could have', por: 'Could é se sobrar tempo.' },
            { t: "Won't have", por: "Won't é agora não." },
          ],
        },
        {
          id: 'u13e08', concept: 'historia', type: 'mc',
          prompt: 'Por que "requisito sem persona é chute"?',
          opcoes: [
            { t: 'Porque usuários diferentes querem coisas incompatíveis, e o requisito nasce desse conflito', ok: true, por: 'Bibliotecária, estudante e quem reserva 5 exemplares puxam para lados opostos.' },
            { t: 'Porque toda tela precisa de foto do usuário', por: 'Persona não é foto.' },
            { t: 'Porque a LGPD exige', por: 'Não tem relação.' },
            { t: 'Não é verdade', por: 'Sem saber para quem, você escreve o que imagina.' },
          ],
        },
      ],
    },
    {
      id: 'u13l2',
      titulo: 'Arquitetura, OLTP e OLAP',
      exercicios: [
        {
          id: 'u13e09', concept: 'arquitetura', type: 'mc',
          prompt: 'Rede com 7 bibliotecas e internet instável. Qual arquitetura deixa cada unidade operar mesmo sem internet?',
          opcoes: [
            { t: 'Distribuída (um banco por unidade)', ok: true, por: 'A unidade opera sozinha; o custo é cuidar de vários bancos.' },
            { t: 'Centralizada', por: 'Caiu a internet, para tudo.' },
            { t: 'Cloud-native', por: 'Também depende da internet para chegar ao serviço.' },
            { t: 'Planilha compartilhada', por: 'Não é arquitetura de banco.' },
          ],
        },
        {
          id: 'u13e10', concept: 'arquitetura', type: 'mc',
          prompt: 'Na arquitetura cloud-native, quem cuida da infraestrutura do banco?',
          opcoes: [
            { t: 'O provedor (serviço gerenciado), com custo mensal', ok: true, por: 'Bom quando há 1 analista de TI para tudo.' },
            { t: 'Você, sozinho', por: 'Isso é a centralizada ou a distribuída.' },
            { t: 'Ninguém', por: 'Alguém sempre cuida; aqui é o provedor.' },
            { t: 'O usuário final', por: 'Não.' },
          ],
        },
        {
          id: 'u13e11', concept: 'arquitetura', type: 'fill',
          prompt: 'Complete a frase: "Não há arquitetura certa. Há arquitetura ____________."',
          answers: ['justificada'],
          exp: 'A escolha vale pelo argumento contra as restrições reais (orçamento, internet, equipe).',
        },
        {
          id: 'u13e12', concept: 'oltp', type: 'mc',
          prompt: 'Registrar 1 empréstimo no balcão em ~0,01 s é um trabalho...',
          opcoes: [
            { t: 'OLTP', ok: true, por: 'Muitos, pequenos, agora.' },
            { t: 'OLAP', por: 'OLAP são poucas consultas enormes.' },
            { t: 'ETL', por: 'ETL é carga entre sistemas.' },
            { t: 'Backup', por: 'Não é processamento de transação.' },
          ],
        },
        {
          id: 'u13e13', concept: 'oltp', type: 'mc',
          prompt: 'Por que o relatório anual pode "travar o balcão"?',
          opcoes: [
            { t: 'OLAP e OLTP puxam o mesmo banco para lados opostos: a consulta pesada disputa recursos com as pequenas', ok: true, por: 'Otimizar um piora o outro; por isso às vezes o relatório roda numa cópia.' },
            { t: 'Porque o relatório apaga dados', por: 'Relatório só lê.' },
            { t: 'Porque relatório usa índice', por: 'Índice ajuda, não trava.' },
            { t: 'Não trava nunca', por: 'Trava, se dividir o mesmo servidor sem cuidado.' },
          ],
        },
        {
          id: 'u13e14', concept: 'oltp', type: 'sql',
          prompt: 'Consulta <b>OLTP</b>: o balcão precisa do status do empréstimo de id 17. Mostre <code>id_emprestimo</code> e <code>status</code>.',
          starter: 'SELECT id_emprestimo, status\nFROM emprestimo\n',
          solution: 'SELECT id_emprestimo, status\nFROM emprestimo\nWHERE id_emprestimo = 17;',
          hint: 'Uma linha só, pela chave: WHERE id_emprestimo = 17',
          exp: 'Pequena, pela PK, instantânea: o retrato do OLTP.',
        },
        {
          id: 'u13e15', concept: 'oltp', type: 'sql',
          prompt: 'Consulta <b>OLAP</b>: total de empréstimos por mês. Colunas <code>mes</code> (primeiro dia do mês, tipo DATE) e <code>total</code>, ordenadas por mês.',
          starter: "SELECT date_trunc('month', data_emprestimo)::date AS mes,\n       \nFROM emprestimo\n",
          solution: "SELECT date_trunc('month', data_emprestimo)::date AS mes,\n       COUNT(*) AS total\nFROM emprestimo\nGROUP BY 1\nORDER BY 1;",
          ordered: true,
          hint: 'COUNT(*) AS total ... GROUP BY 1 ORDER BY 1',
          exp: 'Lê a tabela toda e agrega: o retrato do OLAP.',
        },
      ],
    },
  ],
};
