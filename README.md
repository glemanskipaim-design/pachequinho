# Pachequinho: Banco de Dados no estilo Duolingo

Trilha de estudo de Banco de Dados, do zero ao SQL avançado. Meio teoria (múltipla escolha, lacuna, ordenar), meio
prática: SQL num PostgreSQL de verdade (o PGlite), rodando dentro do navegador, sobre um banco de biblioteca.

## Abrir

- **Online, em qualquer PC:** https://glemanskipaim-design.github.io/pachequinho/
- **Instalar como app:** no Chrome ou no Edge, ícone de instalar na barra de endereço (ou aba Progresso →
  Instalar o Pachequinho). Abre em janela própria, com ícone, e funciona sem internet (só o ranking precisa de rede).
- **Local:** dois cliques em `iniciar.cmd` (servidor em http://127.0.0.1:8091; deixe a janela preta aberta).
  Abrir o `index.html` direto não funciona: o PGlite precisa de HTTP.

O progresso fica no navegador (localStorage, separado por endereço). Para levar de um lugar para outro, entre na
sua conta (aba Amigos) ou use Exportar/Importar na aba Progresso.

## O que tem

| Aba | Para quê |
|---|---|
| Trilha | 4 seções e 16 unidades, cada uma com 📖 Guia (resumo) e 2–3 lições. Cada seção tem **Pular com teste** (12 questões; 80% conclui a seção) |
| Revisão | conceitos vencidos na repetição espaçada (5 min, 10 min, 1 h, 6 h, 20 h, 3 dias) |
| Erros | o que você errou e ainda não acertou de primeira |
| Simulado | 20 questões sorteadas de tudo, sem dica, gabarito comentado no fim |
| Console SQL | PostgreSQL livre com o banco da biblioteca |
| Amigos | conta (@usuario + senha), seguir pessoas, ranking da semana e total (todos ou só quem você segue) |
| Progresso | maestria por conceito, instalar como app, backup (exportar/importar) do progresso |

| Seção | Unidades |
|---|---|
| 1. Fundamentos | Sistemas de dados e SGBD · Requisitos e arquiteturas · Modelo ER · Generalização, agregação e LGPD · Álgebra relacional |
| 2. Projeto relacional | DDL e mapeamento · Normalização · Tipos e constraints |
| 3. SQL | DML · Transações e ACID · SELECT · Agregação e JOINs · Subconsultas, CTE e janelas |
| 4. SQL avançado | Functions, procedures e triggers · Índices e EXPLAIN · Dados temporais |

**Avatar:** clique no avatar no topo. 10 categorias (pele, cabelo, cor do cabelo, expressão, óculos, barba, roupa,
cor da roupa, acessório, fundo), catálogo fechado em `js/avatar.js`.

Sons de acerto/erro gerados pelo navegador (botão 🔊 no topo). No Guia, **🔊 Ouvir o Pachequinho** lê o resumo com a voz
masculina do Windows (Microsoft Daniel), grave e com efeito estranho; os áudios ficam em `audio/` e são gerados por
`npm run vozes` (precisa da voz Daniel e do ffmpeg). Sem os áudios, cai na voz do navegador. Animações respeitam "reduzir movimento" do sistema.

## Nuvem (contas e ranking)

Supabase, plano grátis (o projeto pausa após 7 dias sem uso; reative no painel). Configuração em `js/config.js`
(URL + chave publishable, que é pública: quem protege os dados é o RLS).

- `supabase/schema.sql`: tabelas `perfil`, `segue`, `progresso` e a view `ranking`, tudo com RLS. Rode no SQL Editor;
  pode rodar de novo sem estragar nada.
- No painel: Authentication → Sign In / Providers → **Confirm email desligado** (o login usa um e-mail técnico
  `<usuario>@pachequinho.app` que nunca recebe nada; por isso não há recuperação de senha).
- Ao entrar, o progresso do navegador e o da conta se juntam (`js/mesclar.js`): nada se perde.
- O XP é enviado pelo navegador; os `check` do schema freiam exageros, mas não impedem trapaça de quem sabe mexer no navegador.

## Publicação

Push na `main` → GitHub Actions roda `npm test`, monta `_site/` (`tools/montar-site.mjs`, só o que está em
`js/arquivos-publicos.mjs`) e publica no GitHub Pages. `sw.js` deixa o app offline; ícones em `icones/`
(`npm run icones` regenera a partir de `icones/icone.svg`).

## Conteúdo

`js/conteudo/u*.js` (uma unidade por arquivo) e `js/conteudo/index.js` (ordem das seções).
Banco de treino: `banco/seed.sql` (datas fixas em 2026; `acesso_log` com 20.000 linhas para EXPLAIN e dados temporais).

## Testes

`npm test` roda todos os gabaritos de SQL no PGlite: cada gabarito passa na própria correção, o código inicial
não passa, as respostas erradas típicas (`erradas`) são recusadas, e o conteúdo continua genérico (sem
referência a calendário ou material de uma turma específica). Também testa o avatar, a mescla de progresso,
o XP da semana, o que vai para o site e o `supabase/schema.sql` com RLS (no PGlite, com um `auth` simulado).
