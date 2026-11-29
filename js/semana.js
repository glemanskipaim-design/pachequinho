// XP da semana para o ranking: a semana começa na segunda-feira (horário local), como no date_trunc('week') do PostgreSQL.

export function dataLocal(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function inicioDaSemana(agora = new Date()) {
  const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const desdeSegunda = (d.getDay() + 6) % 7; // domingo = 6
  d.setDate(d.getDate() - desdeSegunda);
  return dataLocal(d);
}

// { semana: 'AAAA-MM-DD' da segunda-feira, xp: soma de segunda até hoje }
export function xpDaSemana(xpPorDia, agora = new Date()) {
  const semana = inicioDaSemana(agora);
  const hoje = dataLocal(agora);
  let xp = 0;
  for (const [dia, valor] of Object.entries(xpPorDia || {})) {
    if (dia >= semana && dia <= hoje) xp += Number(valor) || 0;
  }
  return { semana, xp };
}
