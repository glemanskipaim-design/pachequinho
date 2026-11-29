# Pachequinho: Banco de Dados no estilo Duolingo

Trilha de estudo de Banco de Dados, do zero ao SQL avançado. Meio teoria (múltipla escolha, lacuna, ordenar), meio
prática: SQL num PostgreSQL de verdade (o PGlite), rodando dentro do navegador, sobre um banco de biblioteca.

## Abrir

Dois cliques em `iniciar.cmd`. Ele sobe um servidor local em http://127.0.0.1:8091 e abre o navegador.
Deixe a janela preta aberta enquanto estuda. (Abrir o `index.html` direto não funciona: o PGlite precisa de HTTP.)

## O que tem

| Aba | Para quê |
|---|---|
| Trilha | 4 seções e 16 unidades, cada uma com 📖 Guia (resumo) e 2–3 lições. Cada seção tem **Pular com teste** (12 questões; 80% conclui a seção) |
| Revisão | conceitos vencidos na repetição espaçada (5 min, 10 min, 1 h, 6 h, 20 h, 3 dias) |
| Erros | o que você errou e ainda não acertou de primeira |
| Simulado | 20 questões sorteadas de tudo, sem dica, gabarito comentado no fim |
| Console SQL | PostgreSQL livre com o banco da biblioteca |
| Progresso | maestria por conceito, backup (exportar/importar) do progresso |

| Seção | Unidades |
|---|---|
| 1. Fundamentos | Sistemas de dados e SGBD · Requisitos e arquiteturas · Modelo ER · Generalização, agregação e LGPD · Álgebra relacional |
| 2. Projeto relacional | DDL e mapeamento · Normalização · Tipos e constraints |
| 3. SQL | DML · Transações e ACID · SELECT · Agregação e JOINs · Subconsultas, CTE e janelas |
| 4. SQL avançado | Functions, procedures e triggers · Índices e EXPLAIN · Dados temporais |

Sons de acerto/erro gerados pelo navegador (botão 🔊 no topo). No Guia, **🔊 Ouvir o Pachequinho** lê o resumo com a voz
masculina do Windows (Microsoft Daniel), grave e com efeito estranho; os áudios ficam em `audio/` e são gerados por
`npm run vozes` (precisa da voz Daniel e do ffmpeg). Sem os áudios, cai na voz do navegador. Animações respeitam "reduzir movimento" do sistema.
O progresso fica no localStorage do navegador (por isso a porta é fixa).

## Conteúdo

`js/conteudo/u*.js` (uma unidade por arquivo) e `js/conteudo/index.js` (ordem das seções).
Banco de treino: `banco/seed.sql` (datas fixas em 2026; `acesso_log` com 20.000 linhas para EXPLAIN e dados temporais).

## Testes

`npm test` roda todos os gabaritos de SQL no PGlite: cada gabarito passa na própria correção, o código inicial
não passa, as respostas erradas típicas (`erradas`) são recusadas, e o conteúdo continua genérico (sem
referência a calendário ou material de uma turma específica).
