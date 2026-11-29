// supabase/schema.sql rodando no PGlite com um "auth" de mentira igual ao do Supabase (auth.users + auth.uid()
// lendo o JWT da sessão), para conferir o RLS: ninguém mexe no que é dos outros.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const ANA = '11111111-1111-1111-1111-111111111111';
const BETO = '22222222-2222-2222-2222-222222222222';
let db;

before(async () => {
  db = await PGlite.create();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    insert into auth.users values ('${ANA}'), ('${BETO}');
  `);
  await db.exec(readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  // o Supabase dá estes privilégios por padrão no schema public; o RLS é que filtra
  await db.exec(`
    grant usage on schema public to authenticated, anon;
    grant select, insert, update, delete on public.perfil, public.segue, public.progresso to authenticated;
  `);
});
after(() => db?.close());

// Roda como um usuário logado (ou anônimo) e volta a ser superusuário no fim.
async function como(uid, sql, params = []) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid || ''}', false); set role ${uid ? 'authenticated' : 'anon'};`);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec('reset role');
  }
}

const falha = (p) => assert.rejects(p);

test('o schema aplica de novo sem erro (idempotente)', async () => {
  await db.exec(readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
});

test('cada um cria só o próprio perfil', async () => {
  await como(ANA, `insert into perfil (id, usuario, nome) values ($1, 'ana', 'Ana')`, [ANA]);
  await falha(como(ANA, `insert into perfil (id, usuario, nome) values ($1, 'beto', 'Beto')`, [BETO]));
  await como(BETO, `insert into perfil (id, usuario, nome) values ($1, 'beto', 'Beto')`, [BETO]);
});

test('@usuario só com minúsculas, números e _ (3 a 20)', async () => {
  for (const ruim of ['Ab', 'com espaço', 'x'.repeat(21), 'ana<script>']) {
    await falha(db.query(`insert into auth.users values (gen_random_uuid()) returning id`).then(({ rows }) =>
      db.query(`insert into perfil (id, usuario, nome) values ($1, $2, 'X')`, [rows[0].id, ruim])));
  }
});

test('não dá para editar o perfil de outra pessoa', async () => {
  const r = await como(ANA, `update perfil set xp_total = 999 where id = $1`, [BETO]);
  assert.equal(r.affectedRows, 0);
  const { rows } = await db.query('select xp_total from perfil where id = $1', [BETO]);
  assert.equal(rows[0].xp_total, 0);
});

test('o @usuario não pode ser trocado', async () => {
  await falha(como(ANA, `update perfil set usuario = 'ana2' where id = $1`, [ANA]));
});

test('limites de XP barram exageros', async () => {
  await falha(como(ANA, `update perfil set xp_semana = 999999 where id = $1`, [ANA]));
  await falha(como(ANA, `update perfil set xp_total = -1 where id = $1`, [ANA]));
});

test('seguir só em nome próprio, e não dá para seguir a si mesmo', async () => {
  await como(ANA, `insert into segue (seguidor, seguido) values ($1, $2)`, [ANA, BETO]);
  await falha(como(ANA, `insert into segue (seguidor, seguido) values ($1, $2)`, [BETO, ANA]));
  await falha(como(ANA, `insert into segue (seguidor, seguido) values ($1, $1)`, [ANA]));
  const r = await como(BETO, `delete from segue where seguidor = $1`, [ANA]);
  assert.equal(r.affectedRows, 0, 'Beto apagou um "seguir" da Ana');
});

test('progresso é privado', async () => {
  await como(ANA, `insert into progresso (id, dados) values ($1, '{"xp": 10}')`, [ANA]);
  const { rows } = await como(BETO, `select * from progresso`);
  assert.equal(rows.length, 0);
  await falha(como(BETO, `insert into progresso (id, dados) values ($1, '{}')`, [ANA]));
});

test('sem login não se vê nada', async () => {
  await falha(como(null, `select * from perfil`));
  await falha(como(null, `select * from ranking`));
});

test('ranking: XP da semana só conta na semana atual e conta seguidores', async () => {
  await db.exec(`update perfil set xp_semana = 40, xp_total = 100,
    semana = date_trunc('week', now() at time zone 'America/Sao_Paulo')::date where usuario = 'ana'`);
  await db.exec(`update perfil set xp_semana = 90, xp_total = 300, semana = date '2020-01-06' where usuario = 'beto'`);
  const { rows } = await como(ANA, `select usuario, xp_semana, xp_total, seguidores from ranking order by usuario`);
  assert.deepEqual(rows.map((r) => [r.usuario, r.xp_semana, r.xp_total, Number(r.seguidores)]),
    [['ana', 40, 100, 0], ['beto', 0, 300, 1]]);
});
