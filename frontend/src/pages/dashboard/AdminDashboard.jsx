import { Link } from 'react-router-dom';
import { Briefcase, Building2, CalendarClock, CircleCheck, Flag, GraduationCap, Hourglass, Plus, TriangleAlert, UserRoundX, Users } from 'lucide-react';
import { api } from '../../lib/api.js';
import { daysLeft, fmtDate, fmtToday, fullName, isOpen, parseDate, plural, scheduleHealth } from '../../lib/format.js';
import { useLoad } from '../../lib/hooks.js';
import { StageCalendar, StatTile, StatusBar } from '../../components/charts.jsx';
import { ErrorNote, PageSkeleton } from '../../components/feedback.jsx';
import Attention from './Attention.jsx';

/** Everything the internship office should look at, most urgent first. */
function watchList(stages) {
  const today = new Date();
  const items = [];
  for (const s of stages) {
    const who = fullName(s.etudiant);
    if (isOpen(s) && !s.enseignant)
      items.push({ key: `t${s.id}`, rank: 0, tone: 'brick', icon: UserRoundX, to: `/stages/${s.id}`, title: `${who} : pas d’encadrant`, detail: s.sujet });
    if (s.statut === 'PLANIFIE' && parseDate(s.dateDebut) <= today)
      items.push({ key: `s${s.id}`, rank: 1, tone: 'amber', icon: Hourglass, to: `/stages/${s.id}`, title: `${who} : stage à démarrer`, detail: `Début prévu le ${fmtDate(s.dateDebut)}` });
    const health = scheduleHealth(s);
    if (health?.level === 'late')
      items.push({ key: `l${s.id}`, rank: 2, tone: 'brick', icon: TriangleAlert, to: `/stages/${s.id}`, title: `${who} : en retard`, detail: `${s.avancementValide} % validés pour ${s.avancementValide + health.gap} % de la période` });
    if (s.statut === 'EN_COURS' && s.avancementValide === 100)
      items.push({ key: `c${s.id}`, rank: 3, tone: 'olive', icon: CircleCheck, to: `/stages/${s.id}`, title: `${who} : prêt à clôturer`, detail: 'Validé à 100 %' });
    else if (s.statut === 'EN_COURS' && daysLeft(s) >= 0 && daysLeft(s) <= 21)
      items.push({ key: `e${s.id}`, rank: 4, tone: 'amber', icon: CalendarClock, to: `/stages/${s.id}`, title: `${who} : fin dans ${plural(daysLeft(s), 'jour')}`, detail: `${s.avancementValide} % validés` });
  }
  return items.sort((a, b) => a.rank - b.rank);
}

export default function AdminDashboard() {
  const { data, error, loading } = useLoad(() => Promise.all([api.get('/admin/statistiques'), api.get('/stages')]));
  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorNote error={error} />;
  const [stats, stages] = data;

  const open = stages.filter(isOpen);
  const placed = new Set(open.map((s) => s.etudiant.id)).size;
  const supervising = new Set(open.filter((s) => s.enseignant).map((s) => s.enseignant.id)).size;
  const hosting = new Set(open.map((s) => s.entreprise.id)).size;
  const watch = watchList(stages);
  const today = fmtToday();

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow-date">{today.charAt(0).toUpperCase() + today.slice(1)}</p>
          <h1>Vue d’ensemble</h1>
        </div>
        <Link className="btn btn-primary" to="/stages?nouveau=1">
          <Plus size={18} aria-hidden="true" /> Créer un stage
        </Link>
      </header>

      <div className="stats">
        <StatTile icon={Briefcase} label="Stages ouverts" value={open.length} hint={`sur ${stats.stages} au total`} to="/stages" />
        <StatTile icon={GraduationCap} label="Étudiants" value={stats.etudiants} hint={`${stats.etudiants - placed} sans stage ouvert`} to="/etudiants" />
        <StatTile icon={Users} label="Enseignants" value={stats.enseignants} hint={`${supervising} encadrent actuellement`} to="/enseignants" />
        <StatTile icon={Building2} label="Entreprises" value={stats.entreprises} hint={`${hosting} accueillent un stage ouvert`} to="/entreprises" />
        <StatTile icon={Flag} label="Étapes à valider" value={stats.validationsEnAttente} hint="en attente des encadrants" tone="amber" />
      </div>

      <div className="two-col">
        <section className="panel">
          <div className="panel-head">
            <h2>Répartition par statut</h2>
            <Link to="/stages" className="small">
              Tous les stages
            </Link>
          </div>
          <StatusBar counts={stats.parStatut} total={stats.stages} />
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>À surveiller</h2>
            {watch.length > 0 && <span className="muted small">{plural(watch.length, 'point')}</span>}
          </div>
          <Attention items={watch.slice(0, 6)} empty="Rien à signaler : tous les stages suivent leur cours." />
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Calendrier des stages</h2>
          <Link to="/stages?vue=calendrier" className="small">
            Ouvrir en grand
          </Link>
        </div>
        <StageCalendar stages={stages.filter((s) => s.statut !== 'ANNULE')} />
      </section>
    </>
  );
}
