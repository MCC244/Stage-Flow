import { useState } from 'react';
import { api } from '../../lib/api.js';
import { daysBetween, fullName, plural } from '../../lib/format.js';
import { formValues, useAction, useLoad } from '../../lib/hooks.js';
import Field from '../../components/Field.jsx';
import { ErrorNote, Skeleton } from '../../components/feedback.jsx';

/** Creates (no `stage`) or edits a stage. Calls onSaved(stageView). Administration only. */
export default function StageForm({ stage, onSaved, onCancel }) {
  const refs = useLoad(() =>
    Promise.all([api.get('/admin/comptes/ETUDIANT'), api.get('/admin/comptes/ENSEIGNANT'), api.get('/admin/entreprises')]),
  );
  const { busy, error, run } = useAction();
  const [period, setPeriod] = useState({ debut: stage?.dateDebut ?? '', fin: stage?.dateFin ?? '' });

  if (refs.loading && !refs.data) return <Skeleton lines={6} />;
  if (refs.error) return <ErrorNote error={refs.error} />;
  const [students, teachers, companies] = refs.data;
  const keep = (a) => a.actif || a.id === stage?.etudiant?.id || a.id === stage?.enseignant?.id;

  const submit = async (e) => {
    e.preventDefault();
    const v = formValues(e.currentTarget);
    const body = {
      ...v,
      etudiantId: Number(v.etudiantId),
      entrepriseId: Number(v.entrepriseId),
      enseignantId: v.enseignantId ? Number(v.enseignantId) : null,
    };
    let saved;
    if (await run(async () => (saved = stage ? await api.put(`/stages/${stage.id}`, body) : await api.post('/stages', body)))) onSaved(saved);
  };
  const fields = error?.fields ?? {};
  const days = period.debut && period.fin ? daysBetween(period.debut, period.fin) : null;
  const periodError = days !== null && days <= 0 ? 'La date de fin doit suivre la date de début.' : null;

  if (students.length === 0 || companies.length === 0)
    return (
      <p className="muted">
        Il faut au moins un étudiant et une entreprise d’accueil pour créer un stage. Ajoutez-les depuis les pages Étudiants et Entreprises.
      </p>
    );

  return (
    <form className="form-grid" onSubmit={submit}>
      <Field label="Sujet" wide error={fields.sujet}>
        <input name="sujet" required maxLength={200} defaultValue={stage?.sujet} />
      </Field>
      <Field label="Description" wide error={fields.description}>
        <textarea name="description" required maxLength={4000} rows={4} defaultValue={stage?.description} />
      </Field>
      <Field label="Début" error={fields.dateDebut}>
        <input name="dateDebut" type="date" required value={period.debut} onChange={(e) => setPeriod((p) => ({ ...p, debut: e.target.value }))} />
      </Field>
      <Field
        label="Fin"
        error={fields.dateFin ?? periodError}
        hint={days > 0 ? `Durée : ${days >= 14 ? plural(Math.round(days / 7), 'semaine') : plural(days, 'jour')}` : undefined}
      >
        <input
          name="dateFin"
          type="date"
          required
          min={period.debut || undefined}
          value={period.fin}
          onChange={(e) => setPeriod((p) => ({ ...p, fin: e.target.value }))}
        />
      </Field>
      <Field label="Étudiant" error={fields.etudiantId}>
        <select name="etudiantId" required defaultValue={stage?.etudiant?.id ?? ''}>
          <option value="" disabled>
            Choisir un étudiant
          </option>
          {students.filter(keep).map((a) => (
            <option key={a.id} value={a.id}>
              {fullName(a)} ({a.matricule})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Entreprise d’accueil" error={fields.entrepriseId}>
        <select name="entrepriseId" required defaultValue={stage?.entreprise?.id ?? ''}>
          <option value="" disabled>
            Choisir une entreprise
          </option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nom}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Enseignant encadrant" hint="Facultatif à la création, obligatoire pour démarrer le stage." wide error={fields.enseignantId}>
        <select name="enseignantId" defaultValue={stage?.enseignant?.id ?? ''}>
          <option value="">Pas encore d’encadrant</option>
          {teachers.filter(keep).map((a) => (
            <option key={a.id} value={a.id}>
              {fullName(a)}
              {a.specialite ? `, ${a.specialite}` : ''}
            </option>
          ))}
        </select>
      </Field>
      <ErrorNote error={error} />
      <div className="form-actions field-wide">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Annuler
        </button>
        <button className="btn btn-primary" disabled={busy || Boolean(periodError)}>
          {busy ? 'Enregistrement…' : stage ? 'Enregistrer les modifications' : 'Créer le stage'}
        </button>
      </div>
    </form>
  );
}
