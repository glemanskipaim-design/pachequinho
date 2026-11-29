// Junta dois progressos (o deste navegador e o da nuvem) sem perder estudo de nenhum dos lados.
// Regras: XP por dia fica com o maior valor de cada dia; listas viram união; registros por id ficam com o mais
// recente. É idempotente: mesclar(mesclar(a, b), b) dá o mesmo que mesclar(a, b).
// O avatar vem da nuvem (é a identidade da conta); o som é preferência deste navegador.

const objeto = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const lista = (v) => (Array.isArray(v) ? v : []);

function porChave(a, b, escolher) {
  const saida = { ...objeto(a) };
  for (const [k, vb] of Object.entries(objeto(b))) saida[k] = k in saida ? escolher(saida[k], vb) : vb;
  return saida;
}

const maisRecente = (campoData, desempate) => (x, y) => {
  const dx = x?.[campoData] || 0;
  const dy = y?.[campoData] || 0;
  if (dx !== dy) return dx > dy ? x : y;
  return (y?.[desempate] || 0) > (x?.[desempate] || 0) ? y : x;
};

export function mesclar(localBruto, nuvemBruto) {
  const a = objeto(localBruto);
  const b = objeto(nuvemBruto);
  const xpPorDia = porChave(a.xpPorDia, b.xpPorDia, (x, y) => Math.max(Number(x) || 0, Number(y) || 0));
  const somaDias = Object.values(xpPorDia).reduce((s, v) => s + (Number(v) || 0), 0);
  const simulados = new Map();
  for (const s of [...lista(a.simulados), ...lista(b.simulados)]) if (s && !simulados.has(s.at)) simulados.set(s.at, s);
  return {
    ...b,
    ...a,
    xp: Math.max(Number(a.xp) || 0, Number(b.xp) || 0, somaDias),
    xpPorDia,
    diasAtivos: [...new Set([...lista(a.diasAtivos), ...lista(b.diasAtivos)])].sort(),
    licoes: porChave(a.licoes, b.licoes, (x, y) => ({
      concluida: Boolean(x?.concluida || y?.concluida),
      melhor: Math.max(x?.melhor || 0, y?.melhor || 0),
      vezes: Math.max(x?.vezes || 0, y?.vezes || 0),
    })),
    exercicios: porChave(a.exercicios, b.exercicios, maisRecente('ultimoAt', 'vistos')),
    masteryByConcept: porChave(a.masteryByConcept, b.masteryByConcept, maisRecente('lastAt', 'seen')),
    simulados: [...simulados.values()].sort((x, y) => x.at - y.at),
    testes: porChave(a.testes, b.testes, (x, y) => {
      const recente = (y?.at || 0) > (x?.at || 0) ? y : x;
      return { ...recente, passou: Boolean(x?.passou || y?.passou) };
    }),
    ultimaLicao: a.ultimaLicao ?? b.ultimaLicao ?? null,
    som: 'som' in a ? a.som : b.som,
    avatar: b.avatar ?? a.avatar ?? null,
  };
}
