// Labels, tones and date helpers shared by every page.

export const STAGE_STATUS = {
  PLANIFIE: { label: 'Planifié', tone: 'sky', color: 'var(--st-planifie)' },
  EN_COURS: { label: 'En cours', tone: 'olive', color: 'var(--st-en-cours)' },
  TERMINE: { label: 'Terminé', tone: 'violet', color: 'var(--st-termine)' },
  ANNULE: { label: 'Annulé', tone: 'brick', color: 'var(--st-annule)' },
};

export const STAGE_ORDER = ['PLANIFIE', 'EN_COURS', 'TERMINE', 'ANNULE'];

export const PROGRESS_STATUS = {
  EN_ATTENTE: { label: 'En attente', tone: 'amber' },
  VALIDE: { label: 'Validée', tone: 'olive' },
  REFUSE: { label: 'Refusée', tone: 'brick' },
};

export const MEETING_STATUS = {
  PLANIFIEE: { label: 'Planifiée', tone: 'sky' },
  REALISEE: { label: 'Réalisée', tone: 'olive' },
  ANNULEE: { label: 'Annulée', tone: 'brick' },
};

export const ROLE_LABEL = { ADMIN: 'Administration', ENSEIGNANT: 'Enseignant', ETUDIANT: 'Étudiant' };

const DAY = 86400000;
const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const shortDateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const dateTimeFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
const longDateFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const relFmt = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' });

/** Parses a LocalDate ("2026-03-01") as a local calendar day, anything else with Date. */
export function parseDate(value) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

export const fmtDate = (v) => (v ? dateFmt.format(parseDate(v)) : '—');
export const fmtShortDate = (v) => (v ? shortDateFmt.format(parseDate(v)) : '—');
export const fmtDateTime = (v) => (v ? dateTimeFmt.format(parseDate(v)) : '—');
export const fmtTime = (v) => (v ? timeFmt.format(parseDate(v)) : '');
export const fmtToday = () => longDateFmt.format(new Date());

/** "il y a 3 jours", "demain", "dans 2 semaines". */
export function fmtRelative(v) {
  const days = Math.round((startOfDay(parseDate(v)) - startOfDay(new Date())) / DAY);
  if (Math.abs(days) < 14) return relFmt.format(days, 'day');
  if (Math.abs(days) < 60) return relFmt.format(Math.round(days / 7), 'week');
  return relFmt.format(Math.round(days / 30), 'month');
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const fullName = (a) => (a ? `${a.prenom} ${a.nom}` : '');
export const initials = (a) => (a ? `${a.prenom?.[0] ?? ''}${a.nom?.[0] ?? ''}`.toUpperCase() : '?');

/** "2026-03-01T14:30" for <input type="datetime-local"> from a LocalDateTime string. */
export const toInputDateTime = (v) => (v ? v.slice(0, 16) : '');

export const daysBetween = (from, to) => Math.round((parseDate(to) - parseDate(from)) / DAY);
export const isOpen = (stage) => stage.statut === 'PLANIFIE' || stage.statut === 'EN_COURS';
export const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

/** Lower-case, accent-free text for searching. */
export const normalize = (s) =>
  (s ?? '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// ---------------------------------------------------------------- schedule

/** Share of the internship period already elapsed, 0..100. */
export function elapsedPercent(stage) {
  const total = daysBetween(stage.dateDebut, stage.dateFin);
  if (total <= 0) return 100;
  const done = Math.round((startOfDay(new Date()) - parseDate(stage.dateDebut)) / DAY);
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

/** Whole days from today to a date (negative when past). */
export const daysUntil = (value) => Math.round((parseDate(value) - startOfDay(new Date())) / DAY);
export const daysLeft = (stage) => daysUntil(stage.dateFin);

/**
 * Compares validated progress with elapsed time for a running internship.
 * gap = elapsed % - validated % ; "late" from 25 points, "watch" from 10.
 */
export function scheduleHealth(stage) {
  if (stage.statut !== 'EN_COURS') return null;
  const gap = elapsedPercent(stage) - stage.avancementValide;
  if (gap >= 25) return { level: 'late', gap, label: 'En retard', tone: 'brick' };
  if (gap >= 10) return { level: 'watch', gap, label: 'À surveiller', tone: 'amber' };
  return { level: 'ok', gap, label: 'Dans les temps', tone: 'olive' };
}
