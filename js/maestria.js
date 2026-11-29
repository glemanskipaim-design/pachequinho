// Modelo de maestria por conceito (contrato em ~/.claude/skills/_shared/conventions/mastery-model.md).
// Política de transição (intervalos curtos, bons para estudo intensivo):
// - acerto só sobe de nível quando o conceito já "venceu" (dueAt), então acertar 5 vezes seguidas
//   na mesma lição não conta como dominar: a consolidação precisa de tempo entre os acertos;
// - erro derruba 2 níveis e traz o conceito de volta em 5 minutos.

const MIN = 60 * 1000;
const HORA = 60 * MIN;
// Intervalo até a próxima revisão, por nível alcançado.
export const INTERVALOS = [5 * MIN, 10 * MIN, HORA, 6 * HORA, 20 * HORA, 3 * 24 * HORA];
export const NIVEL_MAX = INTERVALOS.length - 1;

export function estadoDoNivel(registro) {
  if (!registro || !registro.seen) return 'nao-introduzido';
  if (registro.nivel >= 4) return 'dominado';
  if (registro.nivel >= 2) return 'praticado';
  return 'aprendendo';
}

export function novoRegistro() {
  return { state: 'nao-introduzido', seen: 0, correct: 0, streak: 0, nivel: 0, lastAt: 0, dueAt: 0 };
}

// Devolve um registro novo (não altera o recebido).
export function recordResult(registroAtual, { correct, at }) {
  const r = { ...novoRegistro(), ...(registroAtual || {}) };
  const primeiraVez = r.seen === 0;
  r.seen += 1;
  if (correct) {
    r.correct += 1;
    r.streak += 1;
    const venceu = primeiraVez || at >= r.dueAt;
    if (venceu) {
      r.nivel = Math.min(r.nivel + 1, NIVEL_MAX);
      r.dueAt = at + INTERVALOS[r.nivel];
    }
  } else {
    r.streak = 0;
    r.nivel = Math.max(0, r.nivel - 2);
    r.dueAt = at + INTERVALOS[0];
  }
  r.lastAt = at;
  r.state = estadoDoNivel(r);
  return r;
}

export function dueConcepts(masteryByConcept, now) {
  return Object.entries(masteryByConcept || {})
    .filter(([, r]) => r.seen > 0 && r.dueAt <= now)
    .sort((a, b) => a[1].nivel - b[1].nivel || a[1].dueAt - b[1].dueAt)
    .map(([id]) => id);
}

export function proximaRevisao(masteryByConcept, now) {
  let menor = Infinity;
  for (const r of Object.values(masteryByConcept || {})) {
    if (r.seen > 0 && r.dueAt > now && r.dueAt < menor) menor = r.dueAt;
  }
  return menor === Infinity ? null : menor;
}
