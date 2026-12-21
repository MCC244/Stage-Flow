import { MessageSquareText } from 'lucide-react';
import { api } from '../../lib/api.js';
import { fmtDate, isOpen } from '../../lib/format.js';
import { formValues, useAction } from '../../lib/hooks.js';
import Field from '../../components/Field.jsx';
import { Empty, ErrorNote } from '../../components/feedback.jsx';

export default function ObservationsTab({ me, s, detail, after }) {
  const canWrite = me.role === 'ENSEIGNANT' && isOpen(s);
  const notes = [...detail.observations].sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  return (
    <div className="tab-grid">
      <div>
        {notes.length === 0 ? (
          <Empty icon={MessageSquareText} title="Aucune observation">
            {canWrite ? 'Partagez un retour ou une recommandation avec l’étudiant.' : 'Les retours de l’encadrant apparaîtront ici.'}
          </Empty>
        ) : (
          <ul className="notes">
            {notes.map((o) => (
              <li key={o.id} className="note">
                <p>{o.observation}</p>
                {o.recommandation && (
                  <p className="recommendation">
                    <strong>Recommandation</strong>
                    {o.recommandation}
                  </p>
                )}
                <p className="muted small">
                  {o.auteur}, le {fmtDate(o.creeLe)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
      {canWrite && (
        <aside className="side-form">
          <ObservationForm stage={s} after={after} />
        </aside>
      )}
    </div>
  );
}

function ObservationForm({ stage, after }) {
  const { busy, error, run } = useAction();
  const submit = async (e) => {
    const form = e.currentTarget;
    e.preventDefault();
    if (await run(() => api.post(`/stages/${stage.id}/observations`, formValues(form)))) {
      form.reset();
      after('Observation publiée.')();
    }
  };
  const f = error?.fields ?? {};
  return (
    <form onSubmit={submit}>
      <h2>Nouvelle observation</h2>
      <Field label="Observation" error={f.observation}>
        <textarea name="observation" required maxLength={4000} rows={4} />
      </Field>
      <Field label="Recommandation" hint="Facultatif : ce que l’étudiant devrait faire ensuite." error={f.recommandation}>
        <textarea name="recommandation" maxLength={4000} rows={3} />
      </Field>
      <ErrorNote error={error} />
      <button className="btn btn-primary btn-block" disabled={busy}>
        Publier
      </button>
    </form>
  );
}
