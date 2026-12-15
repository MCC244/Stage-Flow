package tn.iit.stageflow.mapper;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.dto.ApiDtos.*;
public final class ApiMapper {
    private ApiMapper() {}
    public static AccountView account(Account a) { return a==null?null:new AccountView(a.getId(),a.getNom(),a.getPrenom(),a.getEmail(),a.getRole(),a.getMatricule(),a.getSpecialite(),a.getActif()); }
    public static EntrepriseView entreprise(Entreprise e) { return new EntrepriseView(e.getId(),e.getNom(),e.getSecteur(),e.getAdresse(),e.getEmail(),e.getTelephone()); }
    public static StageView stage(Stage s) { return new StageView(s.getId(),s.getSujet(),s.getDescription(),s.getDateDebut(),s.getDateFin(),s.getStatut(),s.getAvancementValide(),account(s.getEtudiant()),account(s.getEnseignant()),entreprise(s.getEntreprise())); }
    public static ProgressionView progression(Progression p) { return new ProgressionView(p.getId(),p.getStage().getId(),p.getEtape(),p.getDescription(),p.getPourcentage(),p.getStatut(),p.getCommentaireValidation(),p.getCreeLe(),p.getDateDecision(),p.getValidePar()==null?null:p.getValidePar().getId()); }
    public static ReunionView reunion(Reunion r) { return new ReunionView(r.getId(),r.getStage().getId(),r.getObjet(),r.getDateReunion(),r.getLieu(),r.getStatut(),r.getCompteRendu()); }
    public static ObservationView observation(Observation o) { return new ObservationView(o.getId(),o.getStage().getId(),o.getAuteur().getPrenom()+" "+o.getAuteur().getNom(),o.getObservation(),o.getRecommandation(),o.getCreeLe()); }
    public static LivrableView livrable(Livrable l) { return new LivrableView(l.getId(),l.getStage().getId(),l.getTitre(),l.getDescription(),l.getLien(),l.getCreeLe()); }
}
