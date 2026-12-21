import { CalendarCheck, CalendarDays, CalendarX2, CircleCheck, CircleX, Flag, History, MessageSquareText, Paperclip } from 'lucide-react';
import { fmtDateTime, fmtRelative, fullName } from '../../lib/format.js';
import { Empty } from '../../components/feedback.jsx';

/** Every event of the stage in one chronological feed, newest first. */
function events(stage, detail) {
  const student = fullName(stage.etudiant);
  const teacher = stage.enseignant ? fullName(stage.enseignant) : 'L’encadrant';
  const list = [];
  for (const p of detail.progressions) {
    list.push({ at: p.creeLe, icon: Flag, tone: 'amber', text: `${student} a déclaré « ${p.etape} » à ${p.pourcentage} %` });
    if (p.dateDecision)
      list.push({
        at: p.dateDecision,
        icon: p.statut === 'VALIDE' ? CircleCheck : CircleX,
        tone: p.statut === 'VALIDE' ? 'olive' : 'brick',
        text: `${teacher} a ${p.statut === 'VALIDE' ? 'validé' : 'refusé'} « ${p.etape} »`,
        quote: p.commentaireValidation,
      });
  }
  for (const r of detail.reunions) {
    const icon = r.statut === 'REALISEE' ? CalendarCheck : r.statut === 'ANNULEE' ? CalendarX2 : CalendarDays;
    const verb = r.statut === 'REALISEE' ? 'Réunion tenue' : r.statut === 'ANNULEE' ? 'Réunion annulée' : 'Réunion prévue';
    list.push({ at: r.dateReunion, icon, tone: r.statut === 'ANNULEE' ? 'brick' : 'sky', text: `${verb} : ${r.objet} (${r.lieu})`, quote: r.compteRendu });
  }
  for (const o of detail.observations)
    list.push({ at: o.creeLe, icon: MessageSquareText, tone: 'violet', text: `${o.auteur} a publié une observation`, quote: o.observation });
  for (const l of detail.livrables) list.push({ at: l.creeLe, icon: Paperclip, tone: 'ink', text: `${student} a déposé « ${l.titre} »` });
  return list.sort((a, b) => new Date(b.at) - new Date(a.at));
}

export default function ActivityTab({ s, detail }) {
  const feed = events(s, detail);
  if (feed.length === 0)
    return (
      <Empty icon={History} title="Aucune activité">
        Les déclarations, décisions, réunions, observations et livrables apparaîtront ici au fil du stage.
      </Empty>
    );
  return (
    <ol className="feed">
      {feed.map((e, i) => (
        <li key={i}>
          <span className={`feed-icon tone-${e.tone}`} aria-hidden="true">
            <e.icon size={15} />
          </span>
          <div className="feed-body">
            <p>{e.text}</p>
            {e.quote && <p className="feed-quote clamp-2">{e.quote}</p>}
            <time className="muted small" dateTime={e.at} title={fmtDateTime(e.at)}>
              {fmtRelative(e.at)}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}
