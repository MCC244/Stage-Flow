import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, Briefcase, ChartGantt, List, Plus, Search } from 'lucide-react';
import { api } from '../lib/api.js';
import { fmtDate, fullName, normalize, plural, STAGE_ORDER, STAGE_STATUS } from '../lib/format.js';
import { useLoad } from '../lib/hooks.js';
import { useMe } from '../lib/session.js';
import { Person } from '../components/Avatar.jsx';
import { HealthBadge, StatusBadge } from '../components/Badge.jsx';
import { StageCalendar } from '../components/charts.jsx';
import { Empty, ErrorNote, Skeleton } from '../components/feedback.jsx';
import { Modal } from '../components/Modal.jsx';
import Rail from '../components/Rail.jsx';
import { useToast } from '../components/Toast.jsx';
import StageForm from './stage/StageForm.jsx';

const TITLES = {
  ADMIN: ['Stages', 'Tous les stages de l’institut.'],
  ENSEIGNANT: ['Mes étudiants', 'Les stages dont vous êtes l’encadrant.'],
  ETUDIANT: ['Historique', 'Vos stages, en cours et passés.'],
};

const SORTS = {
  sujet: (s) => normalize(s.sujet),
  etudiant: (s) => normalize(`${s.etudiant.nom} ${s.etudiant.prenom}`),
  debut: (s) => s.dateDebut,
  avancement: (s) => s.avancementValide,
};

function SortHeader({ label, k, sort, onSort, className }) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
  return (
    <th scope="col" className={className} aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="th-sort" onClick={() => onSort(k)}>
        {label}
        <Icon size={13} aria-hidden="true" />
      </button>
    </th>
  );
}

export default function Stages() {
  const me = useMe();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const statut = params.get('statut') ?? '';
  const view = params.get('vue') === 'calendrier' ? 'calendrier' : 'liste';
  const creating = params.get('nouveau') === '1';
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'debut', dir: -1 });
  const { data, error, loading } = useLoad(() => api.get('/stages'));

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const counts = useMemo(() => Object.fromEntries(STAGE_ORDER.map((k) => [k, (data ?? []).filter((s) => s.statut === k).length])), [data]);

  const rows = useMemo(() => {
    const q = normalize(query.trim());
    const filtered = (data ?? []).filter(
      (s) =>
        (!statut || s.statut === statut) &&
        (!q || normalize([s.sujet, fullName(s.etudiant), s.etudiant.matricule, s.entreprise.nom, fullName(s.enseignant)].join(' ')).includes(q)),
    );
    const key = SORTS[sort.key];
    return filtered.sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * sort.dir);
  }, [data, query, statut, sort]);

  const onSort = (k) => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : 1 }));
  const [title, lede] = TITLES[me.role];

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">{data ? `${lede} ${plural(data.length, 'stage')} au total.` : lede}</p>
        </div>
        {me.role === 'ADMIN' && (
          <button type="button" className="btn btn-primary" onClick={() => setParam('nouveau', '1')}>
            <Plus size={18} aria-hidden="true" /> Créer un stage
          </button>
        )}
      </header>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filtrer par statut">
          <button type="button" className={`chip${statut === '' ? ' active' : ''}`} aria-pressed={statut === ''} onClick={() => setParam('statut', '')}>
            Tous <span className="chip-count">{data?.length ?? ''}</span>
          </button>
          {STAGE_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              className={`chip${statut === key ? ' active' : ''}`}
              aria-pressed={statut === key}
              onClick={() => setParam('statut', key)}
            >
              <span className="swatch" style={{ background: STAGE_STATUS[key].color }} aria-hidden="true" />
              {STAGE_STATUS[key].label} <span className="chip-count">{data ? counts[key] : ''}</span>
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <input type="search" placeholder="Sujet, étudiant, entreprise" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <div className="view-toggle" role="group" aria-label="Affichage">
            <button type="button" aria-pressed={view === 'liste'} onClick={() => setParam('vue', '')} title="Liste">
              <List size={17} aria-hidden="true" />
              <span className="sr-only">Liste</span>
            </button>
            <button type="button" aria-pressed={view === 'calendrier'} onClick={() => setParam('vue', 'calendrier')} title="Calendrier">
              <ChartGantt size={17} aria-hidden="true" />
              <span className="sr-only">Calendrier</span>
            </button>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="panel">
          <Skeleton lines={6} />
        </div>
      ) : error ? (
        <ErrorNote error={error} />
      ) : rows.length === 0 ? (
        <Empty icon={Briefcase} title={query || statut ? 'Aucun stage ne correspond' : 'Aucun stage pour le moment'}>
          {query || statut ? 'Modifiez la recherche ou le filtre de statut.' : me.role === 'ADMIN' ? 'Créez le premier stage pour démarrer le suivi.' : null}
        </Empty>
      ) : view === 'calendrier' ? (
        <section className="panel">
          <StageCalendar stages={rows} showStudent={me.role !== 'ETUDIANT'} />
        </section>
      ) : (
        <div className="table-wrap">
          <table className="table table-cards">
            <thead>
              <tr>
                <SortHeader label="Sujet" k="sujet" sort={sort} onSort={onSort} />
                {me.role !== 'ETUDIANT' && <SortHeader label="Étudiant" k="etudiant" sort={sort} onSort={onSort} />}
                {me.role !== 'ENSEIGNANT' && <th scope="col">Encadrant</th>}
                <SortHeader label="Période" k="debut" sort={sort} onSort={onSort} />
                <th scope="col">Statut</th>
                <SortHeader label="Avancement" k="avancement" sort={sort} onSort={onSort} className="col-rail" />
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="col-subject">
                    <Link to={`/stages/${s.id}`} className="row-link">
                      {s.sujet}
                    </Link>
                    <small className="block muted">{s.entreprise.nom}</small>
                  </td>
                  {me.role !== 'ETUDIANT' && (
                    <td data-label="Étudiant">
                      <Person person={s.etudiant} sub={s.etudiant.matricule} size={30} />
                    </td>
                  )}
                  {me.role !== 'ENSEIGNANT' && (
                    <td data-label="Encadrant">{s.enseignant ? fullName(s.enseignant) : <span className="badge tone-amber plain">À affecter</span>}</td>
                  )}
                  <td className="nowrap" data-label="Période">
                    {fmtDate(s.dateDebut)}
                    <small className="block muted">au {fmtDate(s.dateFin)}</small>
                  </td>
                  <td data-label="Statut">
                    <span className="stack">
                      <StatusBadge map={STAGE_STATUS} value={s.statut} />
                      <HealthBadge stage={s} />
                    </span>
                  </td>
                  <td className="col-rail">
                    <span className="rail-cell">
                      <Rail stage={s} />
                      <strong>{s.avancementValide} %</strong>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {me.role === 'ADMIN' && (
        <Modal
          open={creating}
          title="Créer un stage"
          description="Le stage démarre au statut « planifié »."
          onClose={() => setParam('nouveau', '')}
          width="min(720px, 96vw)"
        >
          {creating && (
            <StageForm
              onCancel={() => setParam('nouveau', '')}
              onSaved={(s) => {
                toast('Stage créé.');
                navigate(`/stages/${s.id}`);
              }}
            />
          )}
        </Modal>
      )}
    </>
  );
}
