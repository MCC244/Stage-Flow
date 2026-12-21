import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GraduationCap, Pencil, Power, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { api } from '../lib/api.js';
import { fullName, isOpen, normalize, plural, STAGE_STATUS } from '../lib/format.js';
import { formValues, useAction, useLoad } from '../lib/hooks.js';
import { Person } from '../components/Avatar.jsx';
import { Badge, StatusBadge } from '../components/Badge.jsx';
import Field from '../components/Field.jsx';
import { Empty, ErrorNote, Skeleton } from '../components/feedback.jsx';
import { ConfirmButton, Modal } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';

const COPY = {
  ETUDIANT: { title: 'Étudiants', lede: 'Comptes des étudiants en stage ou à placer.', one: 'étudiant', add: 'Ajouter un étudiant', speciality: 'Filière', icon: GraduationCap },
  ENSEIGNANT: { title: 'Enseignants', lede: 'Enseignants pouvant encadrer des stages.', one: 'enseignant', add: 'Ajouter un enseignant', speciality: 'Spécialité', icon: Users },
};

const STATES = [
  ['tous', 'Tous', () => true],
  ['actifs', 'Actifs', (a) => a.actif],
  ['desactives', 'Désactivés', (a) => !a.actif],
];

export default function Accounts({ role }) {
  const copy = COPY[role];
  const toast = useToast();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [state, setState] = useState('tous');
  const [editing, setEditing] = useState(null); // null | 'new' | account
  const { data, error, loading, reload } = useLoad(() => Promise.all([api.get(`/admin/comptes/${role}`), api.get('/stages')]), [role]);

  const [accounts, stages] = data ?? [[], []];
  const stagesOf = (a) => stages.filter((s) => (role === 'ETUDIANT' ? s.etudiant.id : s.enseignant?.id) === a.id);

  const rows = useMemo(() => {
    const q = normalize(query.trim());
    const keep = STATES.find(([k]) => k === state)[2];
    return accounts.filter((a) => keep(a) && (!q || normalize([fullName(a), a.email, a.matricule, a.specialite].join(' ')).includes(q)));
  }, [accounts, query, state]);

  const toggle = (a) => () =>
    api
      .put(`/admin/comptes/${role}/${a.id}`, { nom: a.nom, prenom: a.prenom, email: a.email, matricule: a.matricule, specialite: a.specialite, actif: !a.actif })
      .then(() => {
        reload();
        toast(a.actif ? 'Compte désactivé.' : 'Compte réactivé.');
      });

  const activeCount = accounts.filter((a) => a.actif).length;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{copy.title}</h1>
          <p className="muted">{data ? `${copy.lede} ${plural(activeCount, 'compte actif', 'comptes actifs')} sur ${accounts.length}.` : copy.lede}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          <UserPlus size={18} aria-hidden="true" /> {copy.add}
        </button>
      </header>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filtrer par état">
          {STATES.map(([k, label, keep]) => (
            <button key={k} type="button" className={`chip${state === k ? ' active' : ''}`} aria-pressed={state === k} onClick={() => setState(k)}>
              {label} <span className="chip-count">{data ? accounts.filter(keep).length : ''}</span>
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder="Nom, e-mail, matricule" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      {loading && !data ? (
        <div className="panel">
          <Skeleton lines={6} />
        </div>
      ) : error ? (
        <ErrorNote error={error} />
      ) : rows.length === 0 ? (
        <Empty icon={copy.icon} title={query ? 'Aucun résultat' : `Aucun ${copy.one}`}>
          {query ? 'Essayez une autre recherche.' : `Ajoutez le premier compte ${copy.one}.`}
        </Empty>
      ) : (
        <div className="table-wrap">
          <table className="table table-cards">
            <thead>
              <tr>
                <th scope="col">Nom</th>
                {role === 'ETUDIANT' && <th scope="col">Matricule</th>}
                <th scope="col">{copy.speciality}</th>
                <th scope="col">{role === 'ETUDIANT' ? 'Stage' : 'Encadrement'}</th>
                <th scope="col">État</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const own = stagesOf(a);
                const current = own.find(isOpen) ?? own[0];
                return (
                  <tr key={a.id} className={a.actif ? undefined : 'row-muted'}>
                    <td className="col-subject">
                      <Person person={a} sub={a.email} size={32} />
                    </td>
                    {role === 'ETUDIANT' && <td className="nowrap" data-label="Matricule">{a.matricule}</td>}
                    <td data-label={copy.speciality}>{a.specialite ?? <span className="muted">Non renseignée</span>}</td>
                    <td data-label={role === 'ETUDIANT' ? 'Stage' : 'Encadrement'}>
                      {role === 'ETUDIANT' ? (
                        current ? (
                          <Link to={`/stages/${current.id}`} className="stack-link">
                            <StatusBadge map={STAGE_STATUS} value={current.statut} />
                            <span className="ellipsis">{current.entreprise.nom}</span>
                          </Link>
                        ) : (
                          <span className="muted">Sans stage</span>
                        )
                      ) : (
                        <span>{plural(own.filter(isOpen).length, 'stage ouvert', 'stages ouverts')}</span>
                      )}
                    </td>
                    <td data-label="État">{a.actif ? <Badge tone="olive">Actif</Badge> : <Badge tone="ink">Désactivé</Badge>}</td>
                    <td className="row-actions">
                      <button type="button" className="icon-btn" onClick={() => setEditing(a)} aria-label={`Modifier ${fullName(a)}`} title="Modifier">
                        <Pencil size={17} />
                      </button>
                      <ConfirmButton
                        className="icon-btn"
                        tone={a.actif ? 'brick' : 'primary'}
                        label={<Power size={17} />}
                        ariaLabel={a.actif ? `Désactiver ${fullName(a)}` : `Réactiver ${fullName(a)}`}
                        title={a.actif ? 'Désactiver le compte' : 'Réactiver le compte'}
                        message={
                          a.actif
                            ? `${fullName(a)} ne pourra plus se connecter. L’historique de ses stages est conservé.`
                            : `${fullName(a)} pourra de nouveau se connecter.`
                        }
                        confirmLabel={a.actif ? 'Désactiver' : 'Réactiver'}
                        onConfirm={toggle(a)}
                      />
                      <ConfirmButton
                        className="icon-btn danger"
                        label={<Trash2 size={17} />}
                        ariaLabel={`Supprimer ${fullName(a)}`}
                        title="Supprimer le compte"
                        message={
                          own.length > 0
                            ? `${fullName(a)} est lié à ${plural(own.length, 'stage')} : le compte ne peut pas être supprimé. Désactivez-le plutôt.`
                            : `Le compte de ${fullName(a)} sera supprimé définitivement.`
                        }
                        confirmLabel="Supprimer"
                        onConfirm={() =>
                          api.del(`/admin/comptes/${role}/${a.id}`).then(() => {
                            reload();
                            toast('Compte supprimé.');
                          })
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? copy.add : `Modifier ${editing ? fullName(editing) : ''}`}
        onClose={() => setEditing(null)}
        width="min(640px, 96vw)"
      >
        {editing !== null && (
          <AccountForm
            role={role}
            account={editing === 'new' ? null : editing}
            speciality={copy.speciality}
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

function AccountForm({ role, account, speciality, onSaved, onCancel }) {
  const { busy, error, run } = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const body = { ...formValues(e.currentTarget), actif: account ? account.actif : true };
    const ok = await run(() => (account ? api.put(`/admin/comptes/${role}/${account.id}`, body) : api.post(`/admin/comptes/${role}`, body)));
    if (ok) onSaved(account ? 'Compte mis à jour.' : 'Compte créé.');
  };
  const f = error?.fields ?? {};
  return (
    <form className="form-grid" onSubmit={submit}>
      <Field label="Prénom" error={f.prenom}>
        <input name="prenom" required maxLength={100} defaultValue={account?.prenom} autoComplete="off" />
      </Field>
      <Field label="Nom" error={f.nom}>
        <input name="nom" required maxLength={100} defaultValue={account?.nom} autoComplete="off" />
      </Field>
      <Field label="Adresse e-mail" wide error={f.email} hint="Sert d’identifiant de connexion.">
        <input name="email" type="email" required maxLength={254} defaultValue={account?.email} autoComplete="off" />
      </Field>
      {role === 'ETUDIANT' && (
        <Field label="Matricule" error={f.matricule}>
          <input name="matricule" required maxLength={50} defaultValue={account?.matricule} placeholder="IIT-2026-001" />
        </Field>
      )}
      <Field label={speciality} error={f.specialite}>
        <input name="specialite" maxLength={120} defaultValue={account?.specialite} />
      </Field>
      <Field
        label={account ? 'Nouveau mot de passe' : 'Mot de passe initial'}
        wide
        error={f.password}
        hint={account ? 'Laisser vide pour conserver le mot de passe actuel.' : '8 caractères minimum, à communiquer à la personne.'}
      >
        <input name="password" type="password" minLength={8} maxLength={72} required={!account} autoComplete="new-password" />
      </Field>
      <ErrorNote error={error} />
      <div className="form-actions field-wide">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Annuler
        </button>
        <button className="btn btn-primary" disabled={busy}>
          {account ? 'Enregistrer' : 'Créer le compte'}
        </button>
      </div>
    </form>
  );
}
