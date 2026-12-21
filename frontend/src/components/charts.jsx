import { Link } from 'react-router-dom';
import { fmtDate, fmtShortDate, fullName, parseDate, STAGE_ORDER, STAGE_STATUS } from '../lib/format.js';

/** A headline number with its label; optional link, icon and hint line. */
export function StatTile({ icon: Icon, value, label, hint, tone, to }) {
  const body = (
    <>
      <span className="stat-top">
        {Icon && (
          <span className={`stat-icon${tone ? ` tone-${tone}` : ''}`} aria-hidden="true">
            <Icon size={18} />
          </span>
        )}
        <span className="stat-label">{label}</span>
      </span>
      <span className={`stat-value${tone === 'amber' && value > 0 ? ' is-alert' : ''}`}>{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  );
  return to ? (
    <Link className="stat stat-link" to={to}>
      {body}
    </Link>
  ) : (
    <div className="stat">{body}</div>
  );
}

/** One stacked bar of stages per status, with counts in the legend and a tooltip per segment. */
export function StatusBar({ counts, total }) {
  if (!total) return <p className="muted">Aucun stage enregistré.</p>;
  return (
    <div className="statusbar">
      <div className="statusbar-track">
        {STAGE_ORDER.map((k) =>
          counts[k] ? (
            <Link
              key={k}
              to={`/stages?statut=${k}`}
              className="statusbar-seg"
              style={{ flexGrow: counts[k], background: STAGE_STATUS[k].color }}
              aria-label={`${STAGE_STATUS[k].label} : ${counts[k]} sur ${total}`}
            >
              <span className="chart-tip" role="tooltip">
                <strong>{STAGE_STATUS[k].label}</strong>
                {counts[k]} stage{counts[k] > 1 ? 's' : ''}, {Math.round((counts[k] / total) * 100)} %
              </span>
            </Link>
          ) : null,
        )}
      </div>
      <ul className="chart-legend">
        {STAGE_ORDER.map((k) => (
          <li key={k}>
            <span className="swatch" style={{ background: STAGE_STATUS[k].color }} aria-hidden="true" />
            {STAGE_STATUS[k].label}
            <strong>{counts[k] ?? 0}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
const monthYearFmt = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' });
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Calendar (Gantt) of internships: one row per stage, the bar spans its period, the darker part is the
 * validated share, and a vertical line marks today. Each bar links to the stage and has a tooltip.
 */
export function StageCalendar({ stages, showStudent = true }) {
  if (stages.length === 0) return <p className="muted">Aucun stage à afficher.</p>;
  const rows = [...stages].sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
  const first = parseDate(rows.reduce((m, s) => (s.dateDebut < m ? s.dateDebut : m), rows[0].dateDebut));
  const last = parseDate(rows.reduce((m, s) => (s.dateFin > m ? s.dateFin : m), rows[0].dateFin));
  const start = new Date(first.getFullYear(), first.getMonth(), 1);
  const end = new Date(last.getFullYear(), last.getMonth() + 1, 1);
  const span = end - start;
  const pct = (d) => ((d - start) / span) * 100;

  const months = [];
  for (let d = new Date(start); d < end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(d);
  const multiYear = start.getFullYear() !== new Date(end - 1).getFullYear();
  const step = Math.ceil(months.length / 12);
  const today = new Date();
  const todayPct = today >= start && today < end ? pct(today) : null;
  const present = STAGE_ORDER.filter((k) => rows.some((s) => s.statut === k));

  return (
    <div className="gantt">
      <ul className="chart-legend gantt-legend">
        {present.map((k) => (
          <li key={k}>
            <span className="swatch" style={{ background: STAGE_STATUS[k].color }} aria-hidden="true" />
            {STAGE_STATUS[k].label}
          </li>
        ))}
        <li>
          <span className="swatch swatch-today" aria-hidden="true" />
          Aujourd’hui
        </li>
      </ul>
      <div className="gantt-grid">
        <div className="gantt-axis" aria-hidden="true">
          <span className="gantt-label-col" />
          <div className="gantt-months">
            {months.map((m, i) =>
              i % step === 0 ? (
                <span key={m.toISOString()} style={{ left: `${pct(m)}%` }}>
                  {capitalize((multiYear && (i === 0 || m.getMonth() === 0) ? monthYearFmt : monthFmt).format(m))}
                </span>
              ) : null,
            )}
          </div>
        </div>
        <ul className="gantt-rows">
          {rows.map((s) => {
            const left = pct(parseDate(s.dateDebut));
            const width = Math.max(pct(parseDate(s.dateFin)) - left, 1.2);
            const color = STAGE_STATUS[s.statut].color;
            return (
              <li key={s.id} className="gantt-row">
                <span className="gantt-label-col">
                  <Link to={`/stages/${s.id}`} className="gantt-name">
                    {showStudent ? fullName(s.etudiant) : s.sujet}
                  </Link>
                  <small className="muted ellipsis">{showStudent ? s.sujet : s.entreprise.nom}</small>
                </span>
                <div className="gantt-lane">
                  {months.map((m) => (
                    <span key={m.toISOString()} className="gantt-gridline" style={{ left: `${pct(m)}%` }} aria-hidden="true" />
                  ))}
                  {todayPct !== null && <span className="gantt-today" style={{ left: `${todayPct}%` }} aria-hidden="true" />}
                  <Link
                    to={`/stages/${s.id}`}
                    className={`gantt-bar st-${s.statut.toLowerCase()}`}
                    style={{ left: `${left}%`, width: `${width}%`, '--bar': color }}
                    aria-label={`${fullName(s.etudiant)}, ${s.sujet} : du ${fmtDate(s.dateDebut)} au ${fmtDate(s.dateFin)}, ${STAGE_STATUS[s.statut].label}, ${s.avancementValide} % validés`}
                  >
                    <span className="gantt-fill" style={{ width: `${s.avancementValide}%` }} />
                    <span className="chart-tip" role="tooltip">
                      <strong>{s.sujet}</strong>
                      {fullName(s.etudiant)}, {s.entreprise.nom}
                      <span>
                        {fmtShortDate(s.dateDebut)} → {fmtShortDate(s.dateFin)} · {STAGE_STATUS[s.statut].label} · {s.avancementValide} %
                      </span>
                    </span>
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
