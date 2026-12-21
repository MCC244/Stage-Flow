import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ban, CircleCheck, Pencil, Play, Trash2, UserCheck } from 'lucide-react';
import { api } from '../../lib/api.js';
import { isOpen, plural } from '../../lib/format.js';
import { formValues, useAction, useLoad } from '../../lib/hooks.js';
import Avatar from '../../components/Avatar.jsx';
import { ErrorNote, Skeleton } from '../../components/feedback.jsx';
import { ConfirmButton, Modal } from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import StageForm from './StageForm.jsx';

/** Administration of one stage: start, close, cancel, assign, edit, delete — each only when allowed. */
export default function AdminActions({ s, detail, after }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const pending = detail.progressions.some((p) => p.statut === 'EN_ATTENTE');
  const editable = s.statut === 'PLANIFIE' && detail.reunions.length === 0 && detail.observations.length === 0;
  const deletable =
    s.statut === 'PLANIFIE' && [detail.reunions, detail.progressions, detail.observations, detail.livrables].every((l) => l.length === 0);
  const setStatus = (statut, message) => () => api.patch(`/stages/${s.id}/statut`, { statut }).then(after(message));

  return (
    <div className="actions">
      {s.statut === 'PLANIFIE' && (
        <ConfirmButton
          className="btn btn-primary"
          tone="primary"
          label={
            <>
              <Play size={16} aria-hidden="true" /> Démarrer
            </>
          }
          title="Démarrer le stage"
          message={
            s.enseignant
              ? `Le stage passe en cours : ${s.etudiant.prenom} pourra déclarer ses étapes et déposer ses livrables.`
              : 'Affectez d’abord un encadrant : un stage ne peut pas démarrer sans lui.'
          }
          confirmLabel="Démarrer"
          onConfirm={setStatus('EN_COURS', 'Stage démarré.')}
        />
      )}
      {s.statut === 'EN_COURS' && (
        <ConfirmButton
          className="btn btn-primary"
          tone="primary"
          label={
            <>
              <CircleCheck size={16} aria-hidden="true" /> Clôturer
            </>
          }
          title="Clôturer le stage"
          message={
            s.avancementValide === 100 && !pending
              ? 'Toutes les étapes sont validées. Le stage sera marqué comme terminé.'
              : `L’avancement validé est de ${s.avancementValide} %${pending ? ' et une étape attend une décision' : ''}. Un stage se clôture une fois validé à 100 %.`
          }
          confirmLabel="Clôturer"
          onConfirm={setStatus('TERMINE', 'Stage terminé.')}
        />
      )}
      {isOpen(s) && (
        <button type="button" className="btn" onClick={() => setAssigning(true)}>
          <UserCheck size={16} aria-hidden="true" /> {s.enseignant ? 'Changer d’encadrant' : 'Affecter un encadrant'}
        </button>
      )}
      {editable && (
        <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
          <Pencil size={16} aria-hidden="true" /> Modifier
        </button>
      )}
      {isOpen(s) && (
        <ConfirmButton
          label={
            <>
              <Ban size={16} aria-hidden="true" /> Annuler
            </>
          }
          title="Annuler le stage"
          message="Le stage sera marqué comme annulé et son suivi sera figé. Cette action est définitive."
          confirmLabel="Annuler le stage"
          onConfirm={setStatus('ANNULE', 'Stage annulé.')}
        />
      )}
      {deletable && (
        <ConfirmButton
          className="icon-btn danger"
          label={<Trash2 size={18} />}
          ariaLabel="Supprimer le stage"
          title="Supprimer le stage"
          message="Le stage n’a encore aucun historique : il sera supprimé définitivement."
          confirmLabel="Supprimer"
          onConfirm={async () => {
            await api.del(`/stages/${s.id}`);
            toast('Stage supprimé.');
            navigate('/stages');
          }}
        />
      )}

      <Modal open={editing} title="Modifier le stage" onClose={() => setEditing(false)} width="min(720px, 96vw)">
        {editing && (
          <StageForm
            stage={s}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              after('Stage mis à jour.')();
            }}
          />
        )}
      </Modal>
      <Modal
        open={assigning}
        title="Affecter un encadrant"
        description="Le nombre de stages ouverts aide à répartir l’encadrement."
        onClose={() => setAssigning(false)}
        width="min(520px, 94vw)"
      >
        {assigning && (
          <AssignForm
            stage={s}
            onCancel={() => setAssigning(false)}
            onDone={() => {
              setAssigning(false);
              after('Encadrant affecté.')();
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function AssignForm({ stage, onDone, onCancel }) {
  const { data, error: loadError } = useLoad(() => Promise.all([api.get('/admin/comptes/ENSEIGNANT'), api.get('/stages')]));
  const { busy, error, run } = useAction();
  if (!data && !loadError) return <Skeleton lines={4} />;
  if (loadError) return <ErrorNote error={loadError} />;
  const [teachers, stages] = data;
  const load = (id) => stages.filter((s) => isOpen(s) && s.enseignant?.id === id).length;
  const active = teachers.filter((t) => t.actif).sort((a, b) => load(a.id) - load(b.id));
  if (active.length === 0) return <p className="muted">Aucun enseignant actif. Créez un compte depuis la page Enseignants.</p>;

  const submit = async (e) => {
    e.preventDefault();
    const { enseignantId } = formValues(e.currentTarget);
    if (await run(() => api.patch(`/stages/${stage.id}/affectation`, { enseignantId: Number(enseignantId) }))) onDone();
  };
  return (
    <form onSubmit={submit}>
      <fieldset className="choice-list">
        <legend className="sr-only">Enseignant</legend>
        {active.map((t) => (
          <label key={t.id} className="choice">
            <input type="radio" name="enseignantId" value={t.id} required defaultChecked={stage.enseignant?.id === t.id} />
            <Avatar person={t} />
            <span className="choice-text">
              <strong>
                {t.prenom} {t.nom}
              </strong>
              <small className="muted">{t.specialite ?? 'Spécialité non renseignée'}</small>
            </span>
            <span className="choice-meta muted small">{plural(load(t.id), 'stage ouvert', 'stages ouverts')}</span>
          </label>
        ))}
      </fieldset>
      <ErrorNote error={error} />
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Annuler
        </button>
        <button className="btn btn-primary" disabled={busy}>
          Affecter
        </button>
      </div>
    </form>
  );
}
