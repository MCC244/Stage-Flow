import { elapsedPercent, PROGRESS_STATUS } from '../lib/format.js';

/**
 * The internship rail: validated progress fills the track, every declared step sits at its percentage
 * (validated, pending or refused), and a thin marker shows how much of the internship period has elapsed.
 * `size="small"` is the inline variant used in lists (pending step shown as a tick, no step markers).
 */
export default function Rail({ stage, progressions = [], size = 'small', legend = size === 'large' }) {
  const elapsed = stage.statut === 'EN_COURS' ? elapsedPercent(stage) : null;
  const pending = progressions.find((p) => p.statut === 'EN_ATTENTE');
  const steps = size === 'large' ? progressions : [];
  const summary = [
    `${stage.avancementValide} % validés`,
    pending && `étape en attente à ${pending.pourcentage} %`,
    elapsed !== null && `${elapsed} % de la période écoulée`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className={`rail rail-${size}`}>
      <div className="rail-track" role="img" aria-label={summary}>
        <div className="rail-fill" style={{ width: `${stage.avancementValide}%` }} />
        {pending && size === 'small' && <div className="rail-pending" style={{ left: `${pending.pourcentage}%` }} />}
        {steps.map((p) => (
          <span
            key={p.id}
            className={`rail-step step-${p.statut.toLowerCase()}`}
            style={{ left: `${p.pourcentage}%` }}
            title={`${p.etape} : ${p.pourcentage} % (${PROGRESS_STATUS[p.statut].label.toLowerCase()})`}
          />
        ))}
        {elapsed !== null && <span className="rail-today" style={{ left: `${elapsed}%` }} title={`Aujourd’hui : ${elapsed} % de la période`} />}
      </div>
      {legend && (
        <div className="rail-legend">
          <span>
            <strong>{stage.avancementValide} %</strong> validés
          </span>
          {pending && (
            <span className="legend-pending">
              {pending.etape} à {pending.pourcentage} %, en attente de validation
            </span>
          )}
          {elapsed !== null && <span className="legend-today">Aujourd’hui, {elapsed} % de la période</span>}
        </div>
      )}
    </div>
  );
}
