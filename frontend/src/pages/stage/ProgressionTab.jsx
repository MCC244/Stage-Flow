import { useState } from 'react';
import { Flag, ThumbsDown, ThumbsUp } from 'lucide-react';
import { api } from '../../lib/api.js';
import { fmtDate, PROGRESS_STATUS } from '../../lib/format.js';
import { formValues, useAction } from '../../lib/hooks.js';
import { StatusBadge } from '../../components/Badge.jsx';
import Field from '../../components/Field.jsx';
import { Empty, ErrorNote } from '../../components/feedback.jsx';

export default function ProgressionTab({ me, s, detail, after }) {
  const steps = [...detail.progressions].sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  const pending = steps.find((p) => p.statut === 'EN_ATTENTE');
  const canDeclare = me.role === 'ETUDIANT' && s.statut === 'EN_COURS' && !pending && s.avancementValide < 100;

  return (
    <div className="tab-grid">
      <div>
        {steps.length === 0 ? (
          <Empty icon={Flag} title="Aucune étape déclarée">
            {me.role === 'ETUDIANT'
              ? s.statut === 'EN_COURS'
                ? 'Déclarez votre première étape : votre encadrant la validera.'
                : 'Les étapes pourront être déclarées une fois le stage démarré.'
              : 'L’étudiant n’a encore déclaré aucune étape.'}
          </Empty>
        ) : (
          <ol className="timeline">
            {steps.map((p) => (
              <li key={p.id} className={`tl-item step-${p.statut.toLowerCase()}`}>
                <div className="tl-head">
                  <h3>{p.etape}</h3>
                  <span className="tl-pct">{p.pourcentage} %</span>
                  <StatusBadge map={PROGRESS_STATUS} value={p.statut} />
                </div>
                <p>{p.description}</p>
                <p className="muted small">
                  Déclarée le {fmtDate(p.creeLe)}
                  {p.dateDecision && `, décision le ${fmtDate(p.dateDecision)}`}
                </p>
                {p.commentaireValidation && <blockquote>{p.commentaireValidation}</blockquote>}
                {me.role === 'ENSEIGNANT' && s.statut === 'EN_COURS' && p.statut === 'EN_ATTENTE' && (
                  <DecisionForm stage={s} progression={p} after={after} />
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
      {me.role === 'ETUDIANT' && (
        <aside className="side-form">
          {canDeclare ? (
            <DeclareForm stage={s} after={after} />
          ) : (
            <>
              <h2>Déclarer une étape</h2>
              <p className="muted">
                {pending
                  ? `« ${pending.etape} » attend la décision de votre encadrant. Vous pourrez déclarer l’étape suivante ensuite.`
                  : s.statut === 'EN_COURS'
                    ? 'Votre stage est validé à 100 %. L’administration peut maintenant le clôturer.'
                    : 'Le stage n’est pas en cours : la déclaration d’étapes est fermée.'}
              </p>
            </>
          )}
        </aside>
      )}
    </div>
  );
}

function DeclareForm({ stage, after }) {
  const { busy, error, run } = useAction();
  const [percent, setPercent] = useState('');
  const submit = async (e) => {
    const form = e.currentTarget;
    e.preventDefault();
    const v = formValues(form);
    if (await run(() => api.post(`/stages/${stage.id}/progressions`, { ...v, pourcentage: Number(v.pourcentage) }))) {
      form.reset();
      setPercent('');
      after('Étape déclarée, en attente de validation.')();
    }
  };
  const f = error?.fields ?? {};
  const preview = Number(percent) > stage.avancementValide && Number(percent) <= 100 ? Number(percent) : null;
  return (
    <form onSubmit={submit}>
      <h2>Déclarer une étape</h2>
      <Field label="Étape" error={f.etape}>
        <input name="etape" required maxLength={150} placeholder="Ex. Conception de la base de données" />
      </Field>
      <Field label="Travail réalisé" error={f.description}>
        <textarea name="description" required maxLength={4000} rows={4} />
      </Field>
      <Field label="Avancement atteint (%)" hint={`Doit dépasser les ${stage.avancementValide} % déjà validés.`} error={f.pourcentage}>
        <input
          name="pourcentage"
          type="number"
          required
          min={stage.avancementValide + 1}
          max={100}
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
        />
      </Field>
      {preview !== null && (
        <div className="declare-preview" aria-hidden="true">
          <div className="rail-track">
            <div className="rail-fill" style={{ width: `${stage.avancementValide}%` }} />
            <div className="rail-proposed" style={{ left: `${stage.avancementValide}%`, width: `${preview - stage.avancementValide}%` }} />
          </div>
          <small className="muted">+{preview - stage.avancementValide} points proposés</small>
        </div>
      )}
      <ErrorNote error={error} />
      <button className="btn btn-primary btn-block" disabled={busy}>
        Déclarer l’étape
      </button>
    </form>
  );
}

function DecisionForm({ stage, progression, after }) {
  const { busy, error, run, setError } = useAction();
  const [comment, setComment] = useState('');
  const decide = (valide) => async () => {
    if (!valide && !comment.trim()) {
      setError(new Error('Indiquez le motif du refus pour que l’étudiant puisse corriger.'));
      return;
    }
    const ok = await run(() =>
      api.patch(`/stages/${stage.id}/progressions/${progression.id}/decision`, { valide, commentaire: comment.trim() || null }),
    );
    if (ok) after(valide ? 'Étape validée.' : 'Étape refusée.')();
  };
  return (
    <div className="decision">
      <Field label="Commentaire" hint="Obligatoire en cas de refus.">
        <textarea rows={2} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      <ErrorNote error={error} />
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={decide(false)}>
          <ThumbsDown size={16} aria-hidden="true" /> Refuser
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={decide(true)}>
          <ThumbsUp size={16} aria-hidden="true" /> Valider {progression.pourcentage} %
        </button>
      </div>
    </div>
  );
}
