package tn.iit.stageflow.service;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.dto.ApiDtos.*;
import tn.iit.stageflow.repository.*;
import tn.iit.stageflow.mapper.ApiMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.time.Instant;
import java.net.URI;
import static tn.iit.stageflow.exception.BusinessException.*;
@Service @Transactional
public class StageService {
    private final StageRepository stages;private final AccountRepository accounts;private final EntrepriseRepository entreprises;
    private final ProgressionRepository progressions;private final ReunionRepository reunions;private final ObservationRepository observations;
    private final LivrableRepository livrables;private final ActorService actors;
    public StageService(StageRepository stages,AccountRepository accounts,EntrepriseRepository entreprises,ProgressionRepository progressions,
        ReunionRepository reunions,ObservationRepository observations,LivrableRepository livrables,ActorService actors) {
        this.stages=stages;this.accounts=accounts;this.entreprises=entreprises;this.progressions=progressions;this.reunions=reunions;this.observations=observations;this.livrables=livrables;this.actors=actors;
    }
    private Stage get(Long id) { return stages.findById(id).orElseThrow(()->missing("Stage introuvable.")); }
    private Stage locked(Long id) { return stages.findLocked(id).orElseThrow(()->missing("Stage introuvable.")); }
    private Stage own(Long id,Role role) { var a=actors.require(role);var s=locked(id);actors.checkRead(s,a);return s; }
    private void enCours(Stage s) { if(s.getStatut()!=StageStatus.EN_COURS) throw conflict("Le stage doit être en cours."); }
    private void ouvert(Stage s) { if(s.getStatut()==StageStatus.TERMINE||s.getStatut()==StageStatus.ANNULE) throw conflict("Le stage est clôturé."); }
    private Account activeAccount(Long id,Role role,boolean lock) { return (lock?accounts.findLocked(id):accounts.findById(id)).filter(a->a.getRole()==role&&a.getActif()).orElseThrow(()->invalid("Compte actif de type "+role+" introuvable.")); }
    @Transactional(readOnly=true) public List<StageView> list(StageStatus statut) {
        var a=actors.current();List<Stage> list=switch(a.getRole()) { case ADMIN->stages.findAllByOrderByIdDesc();case ENSEIGNANT->stages.findByEnseignantIdOrderByIdDesc(a.getId());case ETUDIANT->stages.findByEtudiantIdOrderByIdDesc(a.getId());};
        return list.stream().filter(s->statut==null||s.getStatut()==statut).map(ApiMapper::stage).toList();
    }
    @Transactional(readOnly=true) public StageDetail detail(Long id) {
        var a=actors.current();var s=get(id);actors.checkRead(s,a);
        return new StageDetail(ApiMapper.stage(s),progressions.findByStageIdOrderByIdDesc(id).stream().map(ApiMapper::progression).toList(),
            reunions.findByStageIdOrderByDateReunionDesc(id).stream().map(ApiMapper::reunion).toList(),observations.findByStageIdOrderByIdDesc(id).stream().map(ApiMapper::observation).toList(),livrables.findByStageIdOrderByIdDesc(id).stream().map(ApiMapper::livrable).toList());
    }
    public StageView create(StageInput in) { actors.require(Role.ADMIN);var s=new Stage();fill(s,in,true);return ApiMapper.stage(stages.saveAndFlush(s)); }
    public StageView update(Long id,StageInput in) { actors.require(Role.ADMIN);var s=locked(id);if(s.getStatut()!=StageStatus.PLANIFIE) throw conflict("Les informations principales sont modifiables avant le démarrage.");if(!s.getReunions().isEmpty()||!s.getObservations().isEmpty()) throw conflict("Un suivi existe déjà : modifiez uniquement l’affectation.");fill(s,in,false);return ApiMapper.stage(stages.saveAndFlush(s)); }
    private void fill(Stage s,StageInput in,boolean creation) {
        if(!in.dateFin().isAfter(in.dateDebut())) throw invalid("La date de fin doit être après la date de début.");
        var student=activeAccount(in.etudiantId(),Role.ETUDIANT,true);
        if((creation||!Objects.equals(student.getId(),s.getEtudiant().getId()))&&stages.existsByEtudiantIdAndStatutIn(student.getId(),List.of(StageStatus.PLANIFIE,StageStatus.EN_COURS))) throw conflict("Cet étudiant a déjà un stage actif.");
        s.setEtudiant(student);s.setEnseignant(in.enseignantId()==null?null:activeAccount(in.enseignantId(),Role.ENSEIGNANT,false));
        s.setEntreprise(entreprises.findById(in.entrepriseId()).orElseThrow(()->missing("Entreprise introuvable.")));
        s.setSujet(in.sujet().trim());s.setDescription(in.description().trim());s.setDateDebut(in.dateDebut());s.setDateFin(in.dateFin());
    }
    public StageView assign(Long id,Long teacherId) { actors.require(Role.ADMIN);var s=locked(id);ouvert(s);
        s.setEnseignant(activeAccount(teacherId,Role.ENSEIGNANT,false));return ApiMapper.stage(stages.saveAndFlush(s));
    }
    public StageView status(Long id,StageStatus next) { actors.require(Role.ADMIN);var s=locked(id);var old=s.getStatut();if(old==next) return ApiMapper.stage(s);
        if(old==StageStatus.PLANIFIE && next==StageStatus.EN_COURS) {
            if(s.getEnseignant()==null||!s.getEnseignant().getActif()||!s.getEtudiant().getActif()) throw conflict("Un étudiant et un encadrant actifs sont nécessaires.");
        } else if(old==StageStatus.EN_COURS && next==StageStatus.TERMINE) {
            if(s.getAvancementValide()!=100||progressions.existsByStageIdAndStatut(id,ProgressStatus.EN_ATTENTE)) throw conflict("La clôture exige 100 % validés et aucune déclaration en attente.");
        } else if((old==StageStatus.PLANIFIE||old==StageStatus.EN_COURS)&&next==StageStatus.ANNULE) {
            if(progressions.existsByStageIdAndStatut(id,ProgressStatus.EN_ATTENTE)) throw conflict("Traitez les progressions en attente avant l’annulation.");
        } else throw conflict("Transition de statut non autorisée.");
        s.setStatut(next);return ApiMapper.stage(stages.saveAndFlush(s));
    }
    public void delete(Long id) { actors.require(Role.ADMIN);var s=locked(id);if(s.getStatut()!=StageStatus.PLANIFIE||!s.getReunions().isEmpty()||!s.getProgressions().isEmpty()||!s.getObservations().isEmpty()||!s.getLivrables().isEmpty()) throw conflict("Seul un stage planifié sans historique peut être supprimé.");stages.delete(s);stages.flush(); }
    public ProgressionView submitProgress(Long id,ProgressionInput in) { var s=own(id,Role.ETUDIANT);enCours(s);
        if(s.getEnseignant()==null||!s.getEnseignant().getActif()) throw conflict("Aucun encadrant actif.");
        if(in.pourcentage()<=s.getAvancementValide()) throw conflict("Le pourcentage doit dépasser l’avancement validé.");
        if(progressions.existsByStageIdAndStatut(id,ProgressStatus.EN_ATTENTE)) throw conflict("Une déclaration attend déjà une décision.");
        var p=new Progression();p.setStage(s);p.setEtape(in.etape().trim());p.setDescription(in.description().trim());p.setPourcentage(in.pourcentage());return ApiMapper.progression(progressions.saveAndFlush(p));
    }
    public ProgressionView review(Long id,Long progressionId,DecisionInput in) { var a=actors.require(Role.ENSEIGNANT);var s=locked(id);actors.checkRead(s,a);enCours(s);
        var p=progressions.findById(progressionId).filter(x->x.getStage().getId().equals(id)).orElseThrow(()->missing("Progression introuvable."));
        if(p.getStatut()!=ProgressStatus.EN_ATTENTE) throw conflict("Cette déclaration a déjà été traitée.");
        String comment=AdminService.optional(in.commentaire());if(!in.valide()&&comment==null) throw invalid("Un motif est obligatoire en cas de refus.");
        if(in.valide()) { if(p.getPourcentage()<=s.getAvancementValide()) throw conflict("Avancement obsolète.");s.setAvancementValide(p.getPourcentage());p.setStatut(ProgressStatus.VALIDE); } else p.setStatut(ProgressStatus.REFUSE);
        p.setCommentaireValidation(comment);p.setDateDecision(Instant.now());p.setValidePar(a);return ApiMapper.progression(progressions.saveAndFlush(p));
    }
    public ReunionView createMeeting(Long id,ReunionInput in) { var s=own(id,Role.ENSEIGNANT);ouvert(s);var r=new Reunion();r.setStage(s);fillMeeting(r,in);return ApiMapper.reunion(reunions.saveAndFlush(r)); }
    private Reunion meeting(Long id,Long meetingId) { return reunions.findById(meetingId).filter(r->r.getStage().getId().equals(id)).orElseThrow(()->missing("Réunion introuvable.")); }
    private void fillMeeting(Reunion r,ReunionInput in) {
        var day=in.dateReunion().toLocalDate();if(day.isBefore(r.getStage().getDateDebut())||day.isAfter(r.getStage().getDateFin())) throw invalid("La réunion doit être dans la période du stage.");
        r.setObjet(in.objet().trim());r.setDateReunion(in.dateReunion());r.setLieu(in.lieu().trim());
    }
    public ReunionView updateMeeting(Long id,Long mid,ReunionInput in) { var s=own(id,Role.ENSEIGNANT);ouvert(s);var r=meeting(id,mid);if(r.getStatut()!=MeetingStatus.PLANIFIEE) throw conflict("Réunion déjà clôturée.");fillMeeting(r,in);return ApiMapper.reunion(reunions.saveAndFlush(r)); }
    public ReunionView meetingStatus(Long id,Long mid,ReunionDecision in) { var s=own(id,Role.ENSEIGNANT);ouvert(s);var r=meeting(id,mid);if(r.getStatut()!=MeetingStatus.PLANIFIEE||in.statut()==MeetingStatus.PLANIFIEE) throw conflict("Transition de réunion non autorisée.");
        String note=AdminService.optional(in.compteRendu());if(in.statut()==MeetingStatus.REALISEE&&note==null) throw invalid("Le compte rendu est obligatoire.");r.setStatut(in.statut());r.setCompteRendu(note);return ApiMapper.reunion(reunions.saveAndFlush(r)); }
    public void deleteMeeting(Long id,Long mid) { var s=own(id,Role.ENSEIGNANT);ouvert(s);var r=meeting(id,mid);if(r.getStatut()!=MeetingStatus.PLANIFIEE) throw conflict("Seule une réunion planifiée peut être supprimée.");reunions.delete(r);reunions.flush(); }
    public ObservationView addObservation(Long id,ObservationInput in) { var a=actors.require(Role.ENSEIGNANT);var s=locked(id);actors.checkRead(s,a);ouvert(s);var o=new Observation();o.setStage(s);o.setAuteur(a);o.setObservation(in.observation().trim());o.setRecommandation(AdminService.optional(in.recommandation()));return ApiMapper.observation(observations.saveAndFlush(o)); }
    public LivrableView addDeliverable(Long id,LivrableInput in) { var s=own(id,Role.ETUDIANT);enCours(s);var l=new Livrable();l.setStage(s);l.setTitre(in.titre().trim());l.setDescription(in.description().trim());l.setLien(safeLink(in.lien()));return ApiMapper.livrable(livrables.saveAndFlush(l)); }
    static String safeLink(String raw) { String link=AdminService.optional(raw);if(link==null) return null;try { URI uri=URI.create(link);if(uri.getHost()==null||uri.getUserInfo()!=null||!("https".equalsIgnoreCase(uri.getScheme())||"http".equalsIgnoreCase(uri.getScheme()))) throw new IllegalArgumentException();return link; } catch(IllegalArgumentException e) { throw invalid("Le lien doit être une URL HTTP ou HTTPS valide."); } }
}
