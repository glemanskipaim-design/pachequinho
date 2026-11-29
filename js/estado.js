// Progresso do aluno, salvo no localStorage do navegador (só nesta máquina).
import { recordResult, dueConcepts, proximaRevisao } from './maestria.js';
import { normalizar as normalizarAvatar, aleatorio as avatarAleatorio } from './avatar.js';

const CHAVE = 'pachequinho-progresso-v1';
// Nome da chave usada pela primeira versão; o progresso dela é migrado na primeira carga.
const CHAVE_ANTIGA = 'pachequinho-' + 'a' + 'v2-v1';
export const META_DIARIA = 100;

function vazio() {
  return {
    xp: 0,
    xpPorDia: {},          // 'AAAA-MM-DD' -> xp
    diasAtivos: [],        // dias com pelo menos uma sessão concluída
    licoes: {},            // idLicao -> { concluida, melhor (0..1), vezes }
    exercicios: {},        // idEx -> { vistos, acertos, erros, ultimoAt, ultimoCerto (bool) }
    masteryByConcept: {},  // conceito -> registro de maestria
    simulados: [],         // { at, acertos, total, porUnidade }
    testes: {},            // idSecao -> { at, taxa, passou }
    som: true,
    ultimaLicao: null,
    avatar: null,          // ids do catálogo de js/avatar.js; sorteado na primeira carga
  };
}

const ouvintesSalvar = new Set();
let estado = comAvatar(carregar());
salvar(); // grava o avatar sorteado na primeira carga

function comAvatar(st) {
  st.avatar = normalizarAvatar(st.avatar || avatarAleatorio());
  return st;
}

function carregar() {
  try {
    let bruto = localStorage.getItem(CHAVE);
    if (!bruto) {
      bruto = localStorage.getItem(CHAVE_ANTIGA);
      if (bruto) {
        localStorage.setItem(CHAVE, bruto);
        localStorage.removeItem(CHAVE_ANTIGA);
      }
    }
    if (!bruto) return vazio();
    return { ...vazio(), ...JSON.parse(bruto) };
  } catch {
    return vazio();
  }
}

// Avisado a cada gravação (a nuvem usa para sincronizar).
export function aoSalvar(f) {
  ouvintesSalvar.add(f);
}

export function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {
    /* sem storage (aba privada): o progresso vale só até fechar */
  }
  ouvintesSalvar.forEach((f) => f());
}

// Troca o progresso inteiro (ex.: depois de mesclar com a nuvem).
export function substituir(novo) {
  estado = comAvatar({ ...vazio(), ...novo });
  salvar();
}

export const get = () => estado;

export function hoje(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function ganharXp(valor) {
  estado.xp += valor;
  const d = hoje();
  estado.xpPorDia[d] = (estado.xpPorDia[d] || 0) + valor;
}

export function xpHoje() {
  return estado.xpPorDia[hoje()] || 0;
}

export function marcarDiaAtivo() {
  const d = hoje();
  if (!estado.diasAtivos.includes(d)) estado.diasAtivos.push(d);
}

// Dias seguidos com sessão concluída, terminando hoje (ou ontem, se hoje ainda não estudou).
export function sequencia() {
  const dias = new Set(estado.diasAtivos);
  const cursor = new Date();
  if (!dias.has(hoje(cursor))) cursor.setDate(cursor.getDate() - 1);
  let n = 0;
  while (dias.has(hoje(cursor))) {
    n += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}

export function registrarResposta(ex, certo, at = Date.now()) {
  const r = estado.exercicios[ex.id] || { vistos: 0, acertos: 0, erros: 0, ultimoAt: 0, ultimoCerto: false };
  r.vistos += 1;
  if (certo) r.acertos += 1;
  else r.erros += 1;
  r.ultimoAt = at;
  r.ultimoCerto = certo;
  estado.exercicios[ex.id] = r;
  estado.masteryByConcept[ex.concept] = recordResult(estado.masteryByConcept[ex.concept], { correct: certo, at });
}

export function concluirLicao(idLicao, acerto) {
  const l = estado.licoes[idLicao] || { concluida: false, melhor: 0, vezes: 0 };
  l.concluida = true;
  l.vezes += 1;
  l.melhor = Math.max(l.melhor, acerto);
  estado.licoes[idLicao] = l;
  estado.ultimaLicao = idLicao;
}

// Teste de pular seção: guarda o resultado e, se passou, conclui todas as lições da seção.
export function registrarTesteSecao(idSecao, idsLicoes, taxa, minimo = 0.8) {
  const passou = taxa >= minimo;
  estado.testes[idSecao] = { at: Date.now(), taxa, passou };
  if (passou) {
    for (const id of idsLicoes) {
      const l = estado.licoes[id] || { concluida: false, melhor: 0, vezes: 0 };
      l.concluida = true;
      l.melhor = Math.max(l.melhor, taxa);
      estado.licoes[id] = l;
    }
  }
  return passou;
}

export function definirAvatar(cfg) {
  estado.avatar = normalizarAvatar(cfg);
  salvar();
}

export function alternarSom() {
  estado.som = !estado.som;
  salvar();
  return estado.som;
}

export function conceitosVencidos(now = Date.now()) {
  return dueConcepts(estado.masteryByConcept, now);
}

export function quandoProximaRevisao(now = Date.now()) {
  return proximaRevisao(estado.masteryByConcept, now);
}

export function errosAbertos() {
  return Object.entries(estado.exercicios)
    .filter(([, r]) => r.erros > 0 && !r.ultimoCerto)
    .map(([id]) => id);
}

export function registrarSimulado(resumo) {
  estado.simulados.push(resumo);
}

export function exportar() {
  return JSON.stringify(estado, null, 2);
}

export function importar(texto) {
  const novo = JSON.parse(texto);
  if (typeof novo !== 'object' || novo === null || typeof novo.xp !== 'number') throw new Error('Arquivo não parece um progresso do Pachequinho.');
  estado = comAvatar({ ...vazio(), ...novo });
  salvar();
}

export function zerar() {
  // zera o estudo, mas o avatar fica
  estado = { ...vazio(), avatar: estado.avatar };
  salvar();
}
