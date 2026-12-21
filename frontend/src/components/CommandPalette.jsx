import { useEffect, useMemo, useRef, useState } from 'react';
import { useLoad } from '../lib/hooks.js';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Building2, CornerDownLeft, GraduationCap, Plus, Search, Users } from 'lucide-react';
import { api } from '../lib/api.js';
import { fullName, normalize, STAGE_STATUS } from '../lib/format.js';

const PER_GROUP = 6;
/** Without a query, only pages, actions and stages are listed. */
const BROWSE_HIDDEN = new Set(['Étudiants', 'Enseignants', 'Entreprises']);

async function loadSources(role) {
  const stages = await api.get('/stages');
  if (role !== 'ADMIN') return { stages, students: [], teachers: [], companies: [] };
  const [students, teachers, companies] = await Promise.all([
    api.get('/admin/comptes/ETUDIANT'),
    api.get('/admin/comptes/ENSEIGNANT'),
    api.get('/admin/entreprises'),
  ]);
  return { stages, students, teachers, companies };
}

function buildItems(me, nav, sources) {
  const items = nav.map((n) => ({ group: 'Pages', icon: n.icon, label: n.label, to: n.to }));
  if (me.role === 'ADMIN') items.push({ group: 'Actions', icon: Plus, label: 'Créer un stage', to: '/stages?nouveau=1' });
  if (!sources) return items;
  for (const s of sources.stages)
    items.push({
      group: 'Stages',
      icon: Briefcase,
      label: s.sujet,
      hint: `${fullName(s.etudiant)}, ${STAGE_STATUS[s.statut].label.toLowerCase()}`,
      to: `/stages/${s.id}`,
    });
  for (const a of sources.students)
    items.push({ group: 'Étudiants', icon: GraduationCap, label: fullName(a), hint: a.matricule, to: `/etudiants?q=${encodeURIComponent(a.email)}` });
  for (const a of sources.teachers)
    items.push({ group: 'Enseignants', icon: Users, label: fullName(a), hint: a.email, to: `/enseignants?q=${encodeURIComponent(a.email)}` });
  for (const c of sources.companies)
    items.push({ group: 'Entreprises', icon: Building2, label: c.nom, hint: c.secteur, to: `/entreprises?q=${encodeURIComponent(c.nom)}` });
  return items;
}

/** Ctrl+K search over pages, stages and (for the administration) people and companies. */
export default function CommandPalette({ open, onClose, me, nav }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="palette"
      aria-label="Recherche rapide"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      {open && <PaletteBody me={me} nav={nav} onClose={onClose} />}
    </dialog>
  );
}

/** Mounted on each opening, so the query and selection start fresh. */
function PaletteBody({ me, nav, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const { data: sources } = useLoad(() => loadSources(me.role).catch(() => null), [me.role]);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    const all = buildItems(me, nav, sources);
    const matched = q ? all.filter((i) => normalize(`${i.label} ${i.hint ?? ''}`).includes(q)) : all.filter((i) => !BROWSE_HIDDEN.has(i.group));
    const perGroup = {};
    const kept = matched.filter((i) => (perGroup[i.group] = (perGroup[i.group] ?? 0) + 1) <= PER_GROUP);
    return kept.map((item, i) => ({ ...item, header: i === 0 || kept[i - 1].group !== item.group ? item.group : null }));
  }, [query, sources, me, nav]);

  const go = (item) => {
    onClose();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      go(results[active]);
    }
  };

  return (
    <div className="palette-body">
      <div className="palette-input">
        <Search size={18} aria-hidden="true" />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Rechercher un stage, une personne, une page…"
          aria-label="Rechercher"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={results[active] ? `palette-${active}` : undefined}
        />
        <kbd>Échap</kbd>
      </div>
      <ul className="palette-list" id="palette-list" role="listbox">
        {results.length === 0 && <li className="palette-empty">Aucun résultat pour « {query} ».</li>}
        {results.map((item, i) => {
          const Icon = item.icon;
          return (
            <li key={`${item.group}-${item.to}-${i}`} role="presentation">
              {item.header && <div className="palette-group">{item.header}</div>}
              <div
                id={`palette-${i}`}
                role="option"
                aria-selected={i === active}
                className={`palette-item${i === active ? ' active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(item)}
              >
                <Icon size={17} aria-hidden="true" />
                <span className="palette-label ellipsis">{item.label}</span>
                {item.hint && <span className="palette-hint ellipsis">{item.hint}</span>}
                {i === active && <CornerDownLeft size={15} className="palette-enter" aria-hidden="true" />}
              </div>
            </li>
          );
        })}
      </ul>
      <footer className="palette-foot">
        <span>
          <kbd>↑</kbd> <kbd>↓</kbd> naviguer
        </span>
        <span>
          <kbd>Entrée</kbd> ouvrir
        </span>
      </footer>
    </div>
  );
}
