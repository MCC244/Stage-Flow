import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Building2, CalendarDays, Flag, History, Mail, MapPin, MessageSquareText, Paperclip } from 'lucide-react';
import { api } from '../../lib/api.js';
import {
  daysBetween,
  daysUntil,
  elapsedPercent,
  fmtDate,
  fmtDateTime,
  fmtRelative,
  STAGE_STATUS,
} from '../../lib/format.js';
import { useLoad } from '../../lib/hooks.js';
import { useMe } from '../../lib/session.js';
import { Person } from '../../components/Avatar.jsx';
import { HealthBadge, StatusBadge } from '../../components/Badge.jsx';
import { ErrorNote, PageSkeleton } from '../../components/feedback.jsx';
import Rail from '../../components/Rail.jsx';
import { useCrumb } from '../../components/Shell.jsx';
import { useToast } from '../../components/Toast.jsx';
import ActivityTab from './ActivityTab.jsx';
import AdminActions from './AdminActions.jsx';
import DeliverablesTab from './DeliverablesTab.jsx';
import MeetingsTab from './MeetingsTab.jsx';
import ObservationsTab from './ObservationsTab.jsx';
import ProgressionTab from './ProgressionTab.jsx';

const TABS = [
  { key: 'progression', label: 'Progression', icon: Flag, count: (d) => d.progressions.length, Panel: ProgressionTab },
  { key: 'reunions', label: 'Réunions', icon: CalendarDays, count: (d) => d.reunions.length, Panel: MeetingsTab },
  { key: 'observations', label: 'Observations', icon: MessageSquareText, count: (d) => d.observations.length, Panel: ObservationsTab },
  { key: 'livrables', label: 'Livrables', icon: Paperclip, count: (d) => d.livrables.length, Panel: DeliverablesTab },
  { key: 'journal', label: 'Journal', icon: History, count: () => null, Panel: ActivityTab },
];

/**
 * The stage file. Used as a page (/stages/:id) and as the student's home (`id` + `home`).
 */
export default function StageDetail({ id: embeddedId, home = false }) {
  const params = useParams();
  const id = embeddedId ?? params.id;
  const me = useMe();
  const toast = useToast();
  const [search, setSearch] = useSearchParams();
  const tab = TABS.find((t) => t.key === search.get('onglet')) ?? TABS[0];
  const { data: detail, error, loading, reload } = useLoad(() => api.get(`/stages/${id}`), [id]);
  useCrumb(detail && !home ? detail.stage.sujet : null);

  if (loading && !detail) return <PageSkeleton />;
  if (error)
    return (
      <>
        <ErrorNote error={error} />
        <Link to="/stages">Retour aux stages</Link>
      </>
    );

  const s = detail.stage;
  /** After a successful action: refresh the stage and confirm with a toast. */
  const after = (message) => () => {
    reload();
    toast(message);
  };
  const openTab = (key) => setSearch({ onglet: key }, { replace: true });
  const ctx = { me, s, detail, after, reload, openTab };

  return (
    <>
      <header className="stage-head">
        <div className="stage-title">
          <div className="stage-badges">
            <StatusBadge map={STAGE_STATUS} value={s.statut} />
            <HealthBadge stage={s} />
          </div>
          <h1>{s.sujet}</h1>
          <p className="stage-desc">{s.description}</p>
        </div>
        {me.role === 'ADMIN' && <AdminActions {...ctx} />}
      </header>

      <Overview stage={s} detail={detail} />
      <People stage={s} />
      <InBrief {...ctx} />

      <div className="tabs" role="tablist" aria-label="Suivi du stage">
        {TABS.map((t) => {
          const count = t.count(detail);
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={tab.key === t.key}
              aria-controls="tab-panel"
              className={tab.key === t.key ? 'active' : undefined}
              onClick={() => openTab(t.key)}
            >
              <t.icon size={16} aria-hidden="true" />
              {t.label}
              {count !== null && <span className="count">{count}</span>}
            </button>
          );
        })}
      </div>
      <div className="tab-panel" role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab.key}`}>
        <tab.Panel {...ctx} />
      </div>
    </>
  );
}

/** Rail and the three numbers that matter: validated, elapsed, remaining. */
function Overview({ stage: s, detail }) {
  const weeks = Math.round(daysBetween(s.dateDebut, s.dateFin) / 7);
  const left = daysUntil(s.dateFin);
  const startsIn = daysUntil(s.dateDebut);
  let remaining;
  if (s.statut === 'TERMINE') remaining = { value: '✓', label: `terminé, ${weeks} semaines` };
  else if (s.statut === 'ANNULE') remaining = { value: '—', label: 'stage annulé' };
  else if (s.statut === 'PLANIFIE') remaining = { value: Math.max(startsIn, 0), label: startsIn > 0 ? 'jours avant le début' : 'début dépassé' };
  else remaining = { value: Math.max(left, 0), label: left >= 0 ? `jours restants sur ${weeks} semaines` : 'date de fin dépassée' };

  return (
    <section className="overview" aria-label="Avancement du stage">
      <div className="overview-rail">
        <Rail stage={s} progressions={detail.progressions} size="large" />
        <p className="overview-dates muted small">
          <span>Début {fmtDate(s.dateDebut)}</span>
          <span>Fin {fmtDate(s.dateFin)}</span>
        </p>
      </div>
      <dl className="overview-figures">
        <div>
          <dt>validés</dt>
          <dd className="accent">{s.avancementValide} %</dd>
        </div>
        <div>
          <dt>de la période écoulée</dt>
          <dd>{s.statut === 'EN_COURS' ? `${elapsedPercent(s)} %` : '—'}</dd>
        </div>
        <div>
          <dt>{remaining.label}</dt>
          <dd>{remaining.value}</dd>
        </div>
      </dl>
    </section>
  );
}

function People({ stage: s }) {
  return (
    <div className="people">
      <div className="person-card">
        <span className="person-role">Étudiant</span>
        <Person person={s.etudiant} sub={s.etudiant.matricule} size={40} />
        <a href={`mailto:${s.etudiant.email}`} className="person-mail">
          <Mail size={14} aria-hidden="true" /> {s.etudiant.email}
        </a>
      </div>
      <div className="person-card">
        <span className="person-role">Encadrant</span>
        {s.enseignant ? (
          <>
            <Person person={s.enseignant} sub={s.enseignant.specialite ?? 'Enseignant'} size={40} />
            <a href={`mailto:${s.enseignant.email}`} className="person-mail">
              <Mail size={14} aria-hidden="true" /> {s.enseignant.email}
            </a>
          </>
        ) : (
          <p className="muted">Pas encore affecté.</p>
        )}
      </div>
      <div className="person-card">
        <span className="person-role">Entreprise d’accueil</span>
        <span className="person">
          <span className="company-mark" aria-hidden="true">
            <Building2 size={18} />
          </span>
          <span className="person-text">
            <span className="person-name">{s.entreprise.nom}</span>
            <small className="muted">{s.entreprise.secteur}</small>
          </span>
        </span>
        <span className="person-mail muted">
          <MapPin size={14} aria-hidden="true" /> {s.entreprise.adresse}
        </span>
      </div>
    </div>
  );
}

/** Next meeting, step awaiting a decision and latest observation, each opening its tab. */
function InBrief({ me, detail, openTab }) {
  const next = detail.reunions.filter((r) => r.statut === 'PLANIFIEE').sort((a, b) => a.dateReunion.localeCompare(b.dateReunion))[0];
  const pending = detail.progressions.find((p) => p.statut === 'EN_ATTENTE');
  const note = [...detail.observations].sort((a, b) => b.creeLe.localeCompare(a.creeLe))[0];
  if (!next && !pending && !note) return null;
  return (
    <div className="brief">
      {next && (
        <button type="button" className="brief-item" onClick={() => openTab('reunions')}>
          <CalendarDays size={18} aria-hidden="true" />
          <span>
            <small>Prochaine réunion, {fmtRelative(next.dateReunion)}</small>
            <strong>{next.objet}</strong>
            <span className="muted small">
              {fmtDateTime(next.dateReunion)}, {next.lieu}
            </span>
          </span>
        </button>
      )}
      {pending && (
        <button type="button" className="brief-item is-pending" onClick={() => openTab('progression')}>
          <Flag size={18} aria-hidden="true" />
          <span>
            <small>{me.role === 'ENSEIGNANT' ? 'Étape à valider' : 'En attente de validation'}</small>
            <strong>{pending.etape}</strong>
            <span className="muted small">
              Déclarée {fmtRelative(pending.creeLe)}, à {pending.pourcentage} %
            </span>
          </span>
        </button>
      )}
      {note && (
        <button type="button" className="brief-item" onClick={() => openTab('observations')}>
          <MessageSquareText size={18} aria-hidden="true" />
          <span>
            <small>Dernière observation, {fmtRelative(note.creeLe)}</small>
            <strong className="clamp-2">{note.observation}</strong>
            <span className="muted small">{note.auteur}</span>
          </span>
        </button>
      )}
    </div>
  );
}

