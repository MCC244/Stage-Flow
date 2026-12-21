import { Link } from 'react-router-dom';
import { CalendarDays, Flag, GraduationCap, TriangleAlert } from 'lucide-react';
import { api } from '../../lib/api.js';
import { fmtRelative, fmtTime, fullName, isOpen, parseDate, plural, scheduleHealth, STAGE_STATUS } from '../../lib/format.js';
import { useLoad } from '../../lib/hooks.js';
import { Person } from '../../components/Avatar.jsx';
import { Badge, HealthBadge, StatusBadge } from '../../components/Badge.jsx';
import { StatTile } from '../../components/charts.jsx';
import { Empty, ErrorNote, PageSkeleton } from '../../components/feedback.jsx';
import Rail from '../../components/Rail.jsx';
import Attention from './Attention.jsx';

const dayFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric' });
const monFmt = new Intl.DateTimeFormat('fr-FR', { month: 'short' });

export default function TeacherDashboard({ me }) {
  const { data, error, loading } = useLoad(async () => {
    const stages = await api.get('/stages');
    const details = await Promise.all(stages.filter(isOpen).map((s) => api.get(`/stages/${s.id}`)));
    return { stages, details };
  });
  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorNote error={error} />;
  const { stages, details } = data;

  const now = new Date();
  const inAWeek = new Date(now.getTime() + 7 * 86400000);
  const byStage = Object.fromEntries(details.map((d) => [d.stage.id, d]));
  const pending = details.flatMap((d) => d.progressions.filter((p) => p.statut === 'EN_ATTENTE').map((p) => ({ p, s: d.stage })));
  const meetings = details
    .flatMap((d) => d.reunions.filter((r) => r.statut === 'PLANIFIEE').map((r) => ({ r, s: d.stage })))
    .sort((a, b) => a.r.dateReunion.localeCompare(b.r.dateReunion));
  const soon = meetings.filter(({ r }) => parseDate(r.dateReunion) <= inAWeek).length;
  const late = stages.filter((s) => scheduleHealth(s)?.level === 'late').length;

  const todo = pending.map(({ p, s }) => ({
    key: p.id,
    tone: 'amber',
    icon: Flag,
    to: `/stages/${s.id}`,
    title: `${fullName(s.etudiant)} : ${p.etape}`,
    detail: `Déclarée ${fmtRelative(p.creeLe)}, à ${p.pourcentage} % (validé : ${s.avancementValide} %)`,
  }));

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Bonjour {me.prenom}</h1>
          <p className="muted">
            {stages.length === 0
              ? 'Aucun étudiant ne vous est encore affecté.'
              : `${plural(stages.length, 'étudiant encadré', 'étudiants encadrés')}, ${plural(pending.length, 'étape', 'étapes')} à valider.`}
          </p>
        </div>
      </header>

      <div className="stats">
        <StatTile icon={GraduationCap} label="Étudiants encadrés" value={stages.filter(isOpen).length} hint={`${stages.length} au total`} to="/stages" />
        <StatTile icon={Flag} label="Étapes à valider" value={pending.length} tone="amber" hint="déclarées par vos étudiants" />
        <StatTile icon={CalendarDays} label="Réunions sous 7 jours" value={soon} hint={`${meetings.length} planifiée${meetings.length > 1 ? 's' : ''} au total`} />
        <StatTile icon={TriangleAlert} label="Stages en retard" value={late} tone={late > 0 ? 'brick' : undefined} hint="avancement < temps écoulé" />
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>Étapes à valider</h2>
          <Attention items={todo} empty="Rien à valider pour le moment." />
        </section>
        <section className="panel">
          <h2>Agenda</h2>
          {meetings.length === 0 ? (
            <p className="muted attention-empty">Aucune réunion planifiée.</p>
          ) : (
            <ul className="agenda">
              {meetings.slice(0, 6).map(({ r, s }) => {
                const d = parseDate(r.dateReunion);
                const overdue = d < now;
                return (
                  <li key={r.id} className={overdue ? 'overdue' : undefined}>
                    <span className="agenda-date" aria-hidden="true">
                      <strong>{dayFmt.format(d)}</strong>
                      {monFmt.format(d)}
                    </span>
                    <span className="agenda-text">
                      <Link to={`/stages/${s.id}?onglet=reunions`}>{r.objet}</Link>
                      <small className="muted">
                        {fullName(s.etudiant)}, {fmtTime(r.dateReunion)}, {r.lieu}
                      </small>
                    </span>
                    {overdue ? <Badge tone="amber">À clôturer</Badge> : <span className="muted small nowrap">{fmtRelative(r.dateReunion)}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2 className="section-title">Mes étudiants</h2>
        {stages.length === 0 ? (
          <Empty icon={GraduationCap} title="Pas encore d’étudiant">
            L’administration vous affecte les stages à encadrer.
          </Empty>
        ) : (
          <ul className="student-cards">
            {stages.map((s) => {
              const d = byStage[s.id];
              const next = d?.reunions.filter((r) => r.statut === 'PLANIFIEE').sort((a, b) => a.dateReunion.localeCompare(b.dateReunion))[0];
              const waiting = d?.progressions.some((p) => p.statut === 'EN_ATTENTE');
              return (
                <li key={s.id}>
                  <Link to={`/stages/${s.id}`} className="student-card">
                    <span className="student-card-head">
                      <Person person={s.etudiant} sub={s.etudiant.matricule} size={40} />
                      <StatusBadge map={STAGE_STATUS} value={s.statut} />
                    </span>
                    <span className="student-card-subject">{s.sujet}</span>
                    <span className="muted small">{s.entreprise.nom}</span>
                    <Rail stage={s} progressions={d?.progressions} />
                    <span className="student-card-foot">
                      <span>
                        <strong>{s.avancementValide} %</strong> validés
                      </span>
                      <span className="student-card-tags">
                        {waiting && <Badge tone="amber">Étape à valider</Badge>}
                        <HealthBadge stage={s} />
                      </span>
                    </span>
                    <span className="student-card-next muted small">
                      <CalendarDays size={14} aria-hidden="true" />
                      {next ? `Prochaine réunion ${fmtRelative(next.dateReunion)} : ${next.objet}` : isOpen(s) ? 'Aucune réunion planifiée' : 'Stage clôturé'}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
