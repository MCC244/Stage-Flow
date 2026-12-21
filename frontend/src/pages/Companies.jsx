import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { isOpen, normalize, plural } from '../lib/format.js';
import { formValues, useAction, useLoad } from '../lib/hooks.js';
import Field from '../components/Field.jsx';
import { Empty, ErrorNote, Skeleton } from '../components/feedback.jsx';
import { ConfirmButton, Modal } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';

export default function Companies() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [editing, setEditing] = useState(null); // null | 'new' | company
  const { data, error, loading, reload } = useLoad(() => Promise.all([api.get('/admin/entreprises'), api.get('/stages')]));
  const [companies, stages] = data ?? [[], []];

  const rows = useMemo(() => {
    const q = normalize(query.trim());
    return companies.filter((c) => !q || normalize([c.nom, c.secteur, c.adresse, c.email].join(' ')).includes(q));
  }, [companies, query]);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Entreprises d’accueil</h1>
          <p className="muted">Les organismes qui accueillent les stagiaires de l’institut.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={18} aria-hidden="true" /> Ajouter une entreprise
        </button>
      </header>

      <div className="toolbar">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder="Nom, secteur, ville" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {data && <span className="muted small">{plural(companies.length, 'entreprise')}</span>}
      </div>

      {loading && !data ? (
        <div className="panel">
          <Skeleton lines={5} />
        </div>
      ) : error ? (
        <ErrorNote error={error} />
      ) : rows.length === 0 ? (
        <Empty icon={Building2} title={query ? 'Aucun résultat' : 'Aucune entreprise'}>
          {query ? 'Essayez une autre recherche.' : 'Ajoutez une entreprise avant de créer un stage.'}
        </Empty>
      ) : (
        <ul className="company-grid">
          {rows.map((c) => {
            const hosted = stages.filter((s) => s.entreprise.id === c.id);
            const open = hosted.filter(isOpen).length;
            return (
              <li key={c.id} className="company-card">
                <div className="company-card-head">
                  <span className="company-mark" aria-hidden="true">
                    <Building2 size={18} />
                  </span>
                  <span className="person-text">
                    <strong>{c.nom}</strong>
                    <small className="muted">{c.secteur}</small>
                  </span>
                  <span className="company-actions">
                    <button type="button" className="icon-btn" onClick={() => setEditing(c)} aria-label={`Modifier ${c.nom}`} title="Modifier">
                      <Pencil size={16} />
                    </button>
                    <ConfirmButton
                      className="icon-btn danger"
                      label={<Trash2 size={16} />}
                      ariaLabel={`Supprimer ${c.nom}`}
                      title="Supprimer l’entreprise"
                      message={
                        hosted.length > 0
                          ? `${c.nom} est associée à ${plural(hosted.length, 'stage')} et ne peut pas être supprimée.`
                          : `${c.nom} sera supprimée définitivement.`
                      }
                      confirmLabel="Supprimer"
                      onConfirm={() =>
                        api.del(`/admin/entreprises/${c.id}`).then(() => {
                          reload();
                          toast('Entreprise supprimée.');
                        })
                      }
                    />
                  </span>
                </div>
                <ul className="company-lines muted small">
                  <li>
                    <MapPin size={14} aria-hidden="true" /> {c.adresse}
                  </li>
                  {c.email && (
                    <li>
                      <Mail size={14} aria-hidden="true" /> <a href={`mailto:${c.email}`}>{c.email}</a>
                    </li>
                  )}
                  {c.telephone && (
                    <li>
                      <Phone size={14} aria-hidden="true" /> {c.telephone}
                    </li>
                  )}
                </ul>
                <p className="company-foot small">
                  {hosted.length === 0 ? (
                    <span className="muted">Aucun stage accueilli</span>
                  ) : (
                    <>
                      <strong>{open}</strong> en cours ou planifié{open > 1 ? 's' : ''}, {plural(hosted.length, 'stage')} au total
                    </>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={editing !== null} title={editing === 'new' ? 'Ajouter une entreprise' : `Modifier ${editing?.nom ?? ''}`} onClose={() => setEditing(null)} width="min(640px, 96vw)">
        {editing !== null && (
          <CompanyForm
            company={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={(message) => {
              setEditing(null);
              reload();
              toast(message);
            }}
          />
        )}
      </Modal>
    </>
  );
}

function CompanyForm({ company, onSaved, onCancel }) {
  const { busy, error, run } = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const body = formValues(e.currentTarget);
    const ok = await run(() => (company ? api.put(`/admin/entreprises/${company.id}`, body) : api.post('/admin/entreprises', body)));
    if (ok) onSaved(company ? 'Entreprise mise à jour.' : 'Entreprise ajoutée.');
  };
  const f = error?.fields ?? {};
  return (
    <form className="form-grid" onSubmit={submit}>
      <Field label="Nom" wide error={f.nom}>
        <input name="nom" required maxLength={150} defaultValue={company?.nom} />
      </Field>
      <Field label="Secteur d’activité" error={f.secteur}>
        <input name="secteur" required maxLength={120} defaultValue={company?.secteur} />
      </Field>
      <Field label="Adresse" error={f.adresse}>
        <input name="adresse" required maxLength={250} defaultValue={company?.adresse} />
      </Field>
      <Field label="E-mail de contact" error={f.email}>
        <input name="email" type="email" maxLength={254} defaultValue={company?.email} />
      </Field>
      <Field label="Téléphone" error={f.telephone}>
        <input name="telephone" type="tel" maxLength={40} defaultValue={company?.telephone} />
      </Field>
      <ErrorNote error={error} />
      <div className="form-actions field-wide">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Annuler
        </button>
        <button className="btn btn-primary" disabled={busy}>
          {company ? 'Enregistrer' : 'Ajouter'}
        </button>
      </div>
    </form>
  );
}
