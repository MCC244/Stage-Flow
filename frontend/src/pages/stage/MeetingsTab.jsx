import { useState } from 'react';
import { CalendarCheck, CalendarDays, CalendarPlus, MapPin, Pencil, Trash2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { fmtDate, fmtDateTime, fmtRelative, isOpen, MEETING_STATUS, parseDate, toInputDateTime } from '../../lib/format.js';
import { formValues, useAction } from '../../lib/hooks.js';
import { Badge, StatusBadge } from '../../components/Badge.jsx';
import Field from '../../components/Field.jsx';
import { Empty, ErrorNote } from '../../components/feedback.jsx';
import { ConfirmButton, Modal } from '../../components/Modal.jsx';

export default function MeetingsTab({ me, s, detail, after }) {
  const [editing, setEditing] = useState(null); // null | 'new' | meeting
  const [closing, setClosing] = useState(null);
  const manage = me.role === 'ENSEIGNANT' && isOpen(s);
  const now = new Date();
  const upcoming = detail.reunions.filter((r) => r.statut === 'PLANIFIEE').sort((a, b) => a.dateReunion.localeCompare(b.dateReunion));
  const past = detail.reunions.filter((r) => r.statut !== 'PLANIFIEE').sort((a, b) => b.dateReunion.localeCompare(a.dateReunion));

  const card = (r) => {
    const overdue = r.statut === 'PLANIFIEE' && parseDate(r.dateReunion) < now;
    return (
      <li key={r.id} className="card meeting">
        <div className="card-head">
          <h3>{r.objet}</h3>
          {overdue ? <Badge tone="amber">Date passée, à clôturer</Badge> : <StatusBadge map={MEETING_STATUS} value={r.statut} />}
        </div>
        <p className="meeting-meta muted">
          <span>
            <CalendarDays size={15} aria-hidden="true" /> {fmtDateTime(r.dateReunion)}
            {r.statut === 'PLANIFIEE' && !overdue && ` (${fmtRelative(r.dateReunion)})`}
          </span>
          <span>
            <MapPin size={15} aria-hidden="true" /> {r.lieu}
          </span>
        </p>
        {r.compteRendu && (
          <div className="report">
            <strong>{r.statut === 'ANNULEE' ? 'Motif' : 'Compte rendu'}</strong>
            <p>{r.compteRendu}</p>
          </div>
        )}
        {manage && r.statut === 'PLANIFIEE' && (
          <div className="card-actions">
            <button type="button" className="btn btn-small" onClick={() => setClosing(r)}>
              <CalendarCheck size={15} aria-hidden="true" /> Clôturer
            </button>
            <button type="button" className="btn btn-small btn-ghost" onClick={() => setEditing(r)}>
              <Pencil size={15} aria-hidden="true" /> Modifier
            </button>
            <ConfirmButton
              className="btn btn-small btn-ghost"
              label={
                <>
                  <Trash2 size={15} aria-hidden="true" /> Supprimer
                </>
              }
              title="Supprimer la réunion"
              message={`« ${r.objet} » sera retirée du planning.`}
              confirmLabel="Supprimer"
              onConfirm={() => api.del(`/stages/${s.id}/reunions/${r.id}`).then(after('Réunion supprimée.'))}
            />
          </div>
        )}
      </li>
    );
  };

  return (
    <>
      {manage && (
        <div className="tab-actions">
          <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
            <CalendarPlus size={17} aria-hidden="true" /> Planifier une réunion
          </button>
        </div>
      )}
      {detail.reunions.length === 0 ? (
        <Empty icon={CalendarDays} title="Aucune réunion">
          {manage ? 'Planifiez une première réunion de suivi avec l’étudiant.' : 'L’encadrant n’a pas encore planifié de réunion.'}
        </Empty>
      ) : (
        <div className="meeting-groups">
          {upcoming.length > 0 && (
            <section>
              <h3 className="group-title">À venir</h3>
              <ul className="cards">{upcoming.map(card)}</ul>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h3 className="group-title">Historique</h3>
              <ul className="cards">{past.map(card)}</ul>
            </section>
          )}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Planifier une réunion' : 'Modifier la réunion'}
        onClose={() => setEditing(null)}
        width="min(520px, 94vw)"
      >
        {editing !== null && (
          <MeetingForm
            stage={s}
            meeting={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={(message) => {
              setEditing(null);
              after(message)();
            }}
          />
        )}
      </Modal>
      <Modal open={closing !== null} title="Clôturer la réunion" description={closing?.objet} onClose={() => setClosing(null)} width="min(520px, 94vw)">
        {closing && (
          <CloseMeetingForm
            stage={s}
            meeting={closing}
            onCancel={() => setClosing(null)}
            onSaved={(message) => {
              setClosing(null);
              after(message)();
            }}
          />
        )}
      </Modal>
    </>
  );
}

function MeetingForm({ stage, meeting, onSaved, onCancel }) {
  const { busy, error, run } = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const body = formValues(e.currentTarget);
    const ok = await run(() =>
      meeting ? api.put(`/stages/${stage.id}/reunions/${meeting.id}`, body) : api.post(`/stages/${stage.id}/reunions`, body),
    );
    if (ok) onSaved(meeting ? 'Réunion modifiée.' : 'Réunion planifiée.');
  };
  const f = error?.fields ?? {};
  return (
    <form onSubmit={submit}>
      <Field label="Objet" error={f.objet}>
        <input name="objet" required maxLength={150} defaultValue={meeting?.objet} placeholder="Ex. Revue de mi-parcours" />
      </Field>
      <Field label="Date et heure" hint={`Entre le ${fmtDate(stage.dateDebut)} et le ${fmtDate(stage.dateFin)}.`} error={f.dateReunion}>
        <input
          name="dateReunion"
          type="datetime-local"
          required
          min={`${stage.dateDebut}T00:00`}
          max={`${stage.dateFin}T23:59`}
          defaultValue={toInputDateTime(meeting?.dateReunion)}
        />
      </Field>
      <Field label="Lieu" error={f.lieu}>
        <input name="lieu" required maxLength={250} defaultValue={meeting?.lieu} placeholder="Salle, entreprise ou visioconférence" />
      </Field>
      <ErrorNote error={error} />
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Annuler
        </button>
        <button className="btn btn-primary" disabled={busy}>
          {meeting ? 'Enregistrer' : 'Planifier'}
        </button>
      </div>
    </form>
  );
}

function CloseMeetingForm({ stage, meeting, onSaved, onCancel }) {
  const { busy, error, run } = useAction();
  const [statut, setStatut] = useState('REALISEE');
  const submit = async (e) => {
    e.preventDefault();
    const { compteRendu } = formValues(e.currentTarget);
    const ok = await run(() => api.patch(`/stages/${stage.id}/reunions/${meeting.id}/statut`, { statut, compteRendu }));
    if (ok) onSaved(statut === 'REALISEE' ? 'Réunion marquée comme réalisée.' : 'Réunion annulée.');
  };
  return (
    <form onSubmit={submit}>
      <fieldset className="segmented">
        <legend>Issue de la réunion</legend>
        <label>
          <input type="radio" name="statut" checked={statut === 'REALISEE'} onChange={() => setStatut('REALISEE')} /> Réalisée
        </label>
        <label>
          <input type="radio" name="statut" checked={statut === 'ANNULEE'} onChange={() => setStatut('ANNULEE')} /> Annulée
        </label>
      </fieldset>
      <Field label={statut === 'REALISEE' ? 'Compte rendu' : 'Motif (facultatif)'} hint={statut === 'REALISEE' ? 'Visible par l’étudiant.' : undefined}>
        <textarea name="compteRendu" rows={5} maxLength={4000} required={statut === 'REALISEE'} />
      </Field>
      <ErrorNote error={error} />
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Retour
        </button>
        <button className="btn btn-primary" disabled={busy}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}
