// Conta, ranking e sincronização com o Supabase. O app continua 100% local sem isto:
// a biblioteca só é baixada quando alguém abre a aba Amigos ou já tem sessão salva.
import * as config from './config.js';
import { xpDaSemana } from './semana.js';
import { mesclar } from './mesclar.js';

const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/+esm';
const CHAVE_SESSAO = 'pachequinho-sessao';
const REGRA_USUARIO = /^[a-z0-9_]{3,20}$/;
const LIMITE = { xpTotal: 1000000, xpSemana: 50000, sequencia: 10000 };
const COLUNAS = 'id,usuario,nome,avatar,xp_total,xp_semana,sequencia,seguidores';

let cliente = null;
let perfil = null;

export const configurada = () => Boolean(config.SUPABASE_URL && config.SUPABASE_CHAVE);
export const perfilAtual = () => perfil;

export function temSessaoSalva() {
  try {
    return Boolean(localStorage.getItem(CHAVE_SESSAO));
  } catch {
    return false;
  }
}

async function sb() {
  if (!configurada()) throw new Error('A nuvem ainda não foi configurada neste site.');
  if (!cliente) {
    let mod;
    try {
      mod = await import(SUPABASE_JS);
    } catch {
      throw new Error('Sem internet: não deu para falar com a nuvem.');
    }
    cliente = mod.createClient(config.SUPABASE_URL, config.SUPABASE_CHAVE, {
      auth: { storageKey: CHAVE_SESSAO, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }
  return cliente;
}

export function normalizarUsuario(texto) {
  const u = String(texto ?? '').trim().replace(/^@/, '').toLowerCase();
  if (!REGRA_USUARIO.test(u)) throw new Error('O @usuario precisa ter de 3 a 20 letras minúsculas, números ou _.');
  return u;
}

function traduzir(erro) {
  const m = erro?.message || String(erro);
  if (/invalid login credentials/i.test(m)) return new Error('@usuario ou senha errados.');
  if (/already registered|already exists/i.test(m)) return new Error('Esse @usuario já existe. Escolha outro.');
  if (/password.*(at least|characters)/i.test(m)) return new Error('A senha precisa de pelo menos 6 caracteres.');
  if (/failed to fetch|network/i.test(m)) return new Error('Sem internet: não deu para falar com a nuvem.');
  if (/rate limit/i.test(m)) return new Error('Muitas tentativas seguidas. Espere um pouco e tente de novo.');
  return erro instanceof Error ? erro : new Error(m);
}

async function exigir(promessa) {
  const { data, error } = await promessa;
  if (error) throw traduzir(error);
  return data;
}

function numeros(st, sequencia) {
  const { semana, xp } = xpDaSemana(st.xpPorDia);
  const limitar = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  return {
    xp_total: limitar(st.xp, LIMITE.xpTotal),
    xp_semana: limitar(xp, LIMITE.xpSemana),
    semana,
    sequencia: limitar(sequencia, LIMITE.sequencia),
  };
}

async function carregarPerfil(id) {
  const c = await sb();
  return exigir(c.from('perfil').select('id,usuario,nome,avatar').eq('id', id).maybeSingle());
}

// Perfil de quem está logado (null se ninguém).
export async function usuarioAtual() {
  if (perfil) return perfil;
  const c = await sb();
  const { data } = await c.auth.getSession();
  if (!data.session) return null;
  perfil = await carregarPerfil(data.session.user.id);
  if (!perfil) perfil = await criarPerfil(data.session.user, null);
  return perfil;
}

async function criarPerfil(user, nome) {
  const c = await sb();
  const usuario = user.user_metadata?.usuario || String(user.email).split('@')[0];
  return exigir(c.from('perfil').insert({ id: user.id, usuario, nome: (nome || usuario).slice(0, 30) })
    .select('id,usuario,nome,avatar').single());
}

export async function cadastrar({ usuario, nome, senha }) {
  const u = normalizarUsuario(usuario);
  const n = String(nome ?? '').trim();
  if (!n || n.length > 30) throw new Error('O nome precisa ter de 1 a 30 caracteres.');
  const c = await sb();
  const data = await exigir(c.auth.signUp({
    email: `${u}@${config.DOMINIO_LOGIN}`, password: senha, options: { data: { usuario: u } },
  }));
  if (!data.session) throw new Error('A conta foi criada, mas o projeto pede confirmação de e-mail. Desligue "Confirm email" no Supabase.');
  perfil = await criarPerfil(data.user, n);
  return perfil;
}

export async function entrar({ usuario, senha }) {
  const u = normalizarUsuario(usuario);
  const c = await sb();
  const data = await exigir(c.auth.signInWithPassword({ email: `${u}@${config.DOMINIO_LOGIN}`, password: senha }));
  perfil = (await carregarPerfil(data.user.id)) || (await criarPerfil(data.user, null));
  return perfil;
}

export async function sair() {
  perfil = null;
  if (cliente) await cliente.auth.signOut();
}

// Traz o progresso da nuvem e junta com o local. Devolve o estado mesclado (ou o local, se a nuvem está vazia).
export async function puxarEMesclar(estadoLocal) {
  if (!perfil) return estadoLocal;
  const c = await sb();
  const linha = await exigir(c.from('progresso').select('dados').eq('id', perfil.id).maybeSingle());
  const nuvem = linha?.dados || (perfil.avatar && Object.keys(perfil.avatar).length ? { avatar: perfil.avatar } : {});
  return mesclar(estadoLocal, nuvem);
}

export async function enviar(st, sequencia) {
  if (!perfil) return;
  const c = await sb();
  await exigir(c.from('perfil').update({ ...numeros(st, sequencia), avatar: st.avatar || {} }).eq('id', perfil.id));
  await exigir(c.from('progresso').upsert({ id: perfil.id, dados: st, atualizado_em: new Date().toISOString() }));
  perfil = { ...perfil, avatar: st.avatar };
}

// Envio com espera: várias gravações seguidas (fim de lição, avatar) viram um envio só.
let timer = null;
let ultimoErro = null;
export const erroDeEnvio = () => ultimoErro;
export function agendarEnvio(pegarEstado, pegarSequencia, espera = 1500) {
  if (!perfil) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      await enviar(pegarEstado(), pegarSequencia());
      ultimoErro = null;
    } catch (e) {
      ultimoErro = e; // offline: o próximo salvamento tenta de novo
    }
  }, espera);
}

export async function seguindo() {
  if (!perfil) return new Set();
  const c = await sb();
  const linhas = await exigir(c.from('segue').select('seguido').eq('seguidor', perfil.id));
  return new Set(linhas.map((l) => l.seguido));
}

export async function seguir(id) {
  const c = await sb();
  await exigir(c.from('segue').insert({ seguidor: perfil.id, seguido: id }));
}

export async function deixarDeSeguir(id) {
  const c = await sb();
  await exigir(c.from('segue').delete().eq('seguidor', perfil.id).eq('seguido', id));
}

// Busca por começo do @usuario (só a-z, 0-9 e _; o _ é escapado para não virar curinga do LIKE).
export async function buscar(texto) {
  const prefixo = String(texto ?? '').trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
  if (prefixo.length < 2) return [];
  const c = await sb();
  return exigir(c.from('ranking').select(COLUNAS).ilike('usuario', `${prefixo.replace(/_/g, '\\_')}%`).order('usuario').limit(10));
}

// periodo: 'semana' | 'total'; filtro: 'todos' | 'seguindo'.
export async function ranking({ periodo = 'semana', filtro = 'todos' } = {}) {
  const c = await sb();
  const coluna = periodo === 'total' ? 'xp_total' : 'xp_semana';
  let consulta = c.from('ranking').select(COLUNAS).order(coluna, { ascending: false }).order('usuario').limit(50);
  if (filtro === 'seguindo') consulta = consulta.in('id', [...(await seguindo()), perfil.id]);
  const linhas = await exigir(consulta);
  let eu = linhas.findIndex((l) => l.id === perfil.id);
  let minhaLinha = linhas[eu] || null;
  if (eu === -1) {
    minhaLinha = await exigir(c.from('ranking').select(COLUNAS).eq('id', perfil.id).maybeSingle());
    const { count, error } = await c.from('ranking').select('id', { count: 'exact', head: true }).gt(coluna, minhaLinha?.[coluna] ?? 0);
    if (error) throw traduzir(error);
    eu = count;
  }
  return { linhas, coluna, posicao: eu + 1, minhaLinha };
}
