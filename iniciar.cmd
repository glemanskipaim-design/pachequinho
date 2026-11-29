@echo off
rem Abre o Pachequinho no navegador. Deixe esta janela aberta enquanto estuda.
cd /d "%~dp0"
if not exist node_modules\@electric-sql\pglite (
  echo Instalando o PostgreSQL do navegador ^(PGlite^), so na primeira vez...
  call npm install
)
node servidor.mjs
pause
