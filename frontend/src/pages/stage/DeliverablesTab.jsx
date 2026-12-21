import { ExternalLink, FileText, Paperclip } from 'lucide-react';
import { api } from '../../lib/api.js';
import { fmtDate } from '../../lib/format.js';
import { formValues, useAction } from '../../lib/hooks.js';
import Field from '../../components/Field.jsx';
import { Empty, ErrorNote } from '../../components/feedback.jsx';

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

export default function DeliverablesTab({ me, s, detail, after }) {
  const canAdd = me.role === 'ETUDIANT' && s.statut === 'EN_COURS';
  const items = [...detail.livrables].sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  return (
    <div className="tab-grid">
      <div>
        {items.length === 0 ? (
          <Empty icon={Paperclip} title="Aucun livrable">
            {canAdd ? 'Déposez un rapport, une présentation ou un lien vers votre dépôt de code.' : 'Les livrables de l’étudiant apparaîtront ici.'}
          </Empty>
        ) : (
          <ul className="files">
            {items.map((l) => (
              <li key={l.id} className="file">
                <span className="file-icon" aria-hidden="true">
                  <FileText size={20} />
                </span>
                <span className="file-text">
                  <span className="file-head">
                    <strong>{l.titre}</strong>
                    <small className="muted">{fmtDate(l.creeLe)}</small>
                  </span>
                  <span className="muted">{l.description}</span>
                  {l.lien && (
                    <a href={l.lien} target="_blank" rel="noopener noreferrer" className="ext-link">
                      {hostOf(l.lien)} <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {canAdd && (
        <aside className="side-form">
          <DeliverableForm stage={s} after={after} />
        </aside>
      )}
    </div>
  );
}

function DeliverableForm({ stage, after }) {
  const { busy, error, run } = useAction();
  const submit = async (e) => {
    const form = e.currentTarget;
    e.preventDefault();
    if (await run(() => api.post(`/stages/${stage.id}/livrables`, formValues(form)))) {
      form.reset();
      after('Livrable déposé.')();
    }
  };
  const f = error?.fields ?? {};
  return (
    <form onSubmit={submit}>
      <h2>Déposer un livrable</h2>
      <Field label="Titre" error={f.titre}>
        <input name="titre" required maxLength={150} placeholder="Ex. Rapport intermédiaire" />
      </Field>
      <Field label="Description" error={f.description}>
        <textarea name="description" required maxLength={4000} rows={3} />
      </Field>
      <Field label="Lien" hint="Adresse http(s) : Drive, GitHub, OneDrive…" error={f.lien}>
        <input name="lien" type="url" maxLength={2048} placeholder="https://" />
      </Field>
      <ErrorNote error={error} />
      <button className="btn btn-primary btn-block" disabled={busy}>
        Déposer
      </button>
    </form>
  );
}
