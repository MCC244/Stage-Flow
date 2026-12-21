import { scheduleHealth } from '../lib/format.js';

export function Badge({ tone = 'ink', plain, children, title }) {
  return (
    <span className={`badge tone-${tone}${plain ? ' plain' : ''}`} title={title}>
      {children}
    </span>
  );
}

/** Badge for an enum value, using one of the maps from lib/format.js. */
export function StatusBadge({ map, value }) {
  const s = map[value] ?? { label: value, tone: 'ink' };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** "Dans les temps / À surveiller / En retard" for a running internship, nothing otherwise. */
export function HealthBadge({ stage }) {
  const h = scheduleHealth(stage);
  if (!h) return null;
  const title =
    h.gap > 0
      ? `Validé ${stage.avancementValide} %, ${stage.avancementValide + h.gap} % de la période écoulée`
      : `Validé ${stage.avancementValide} %, en avance sur la période`;
  return (
    <Badge tone={h.tone} title={title}>
      {h.label}
    </Badge>
  );
}
