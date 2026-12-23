// plan : [{ code, add, cumul }] dans l'ordre de pesée. `index` : la pesée qui a dépassé.
// `reading` : poids affiché par la balance. Les pesées précédentes sont supposées justes.
export function correctOverpour(plan, index, reading) {
  const step = plan[index];
  const excess = reading - step.cumul;
  if (!(excess > 0.05)) return null;

  const target = {};
  const poured = {};
  plan.forEach((p, i) => {
    target[p.code] = (target[p.code] ?? 0) + p.add;
    if (i <= index) poured[p.code] = (poured[p.code] ?? 0) + p.add;
  });
  poured[step.code] += excess;
  // Facteur d'agrandissement : 1 si un ajout ultérieur de la même teinte absorbe l'excès.
  const k = Math.max(1, poured[step.code] / target[step.code]);

  const done = [...plan.slice(0, index), { ...step, add: step.add + excess, cumul: reading }];
  let cumul = reading;
  const pending = Object.keys(target)
    .map((code) => ({ code, add: target[code] * k - (poured[code] ?? 0) }))
    .filter((p) => p.add > 0.005)
    .map((p) => ({ ...p, cumul: (cumul += p.add) }));

  return { plan: [...done, ...pending], done: done.length, k, total: cumul };
}
