package tn.iit.stageflow.dto;
import tn.iit.stageflow.entity.*;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
public final class ApiDtos {
    private ApiDtos() {}
    public record AccountInput(@NotBlank @Size(max=100) String nom, @NotBlank @Size(max=100) String prenom,
        @NotBlank @Email @Size(max=254) String email, @Size(min=8,max=72) String password,
        @Size(max=50) String matricule, @Size(max=120) String specialite, Boolean actif) {}
    public record AccountView(Long id,String nom,String prenom,String email,Role role,String matricule,String specialite,boolean actif) {}
    public record EntrepriseInput(@NotBlank @Size(max=150) String nom,@NotBlank @Size(max=120) String secteur,
        @NotBlank @Size(max=250) String adresse,@Email @Size(max=254) String email,@Size(max=40) String telephone) {}
    public record EntrepriseView(Long id,String nom,String secteur,String adresse,String email,String telephone) {}
    public record StageInput(@NotBlank @Size(max=200) String sujet,@NotBlank @Size(max=4000) String description,
        @NotNull LocalDate dateDebut,@NotNull LocalDate dateFin,@NotNull @Positive Long etudiantId,
        @Positive Long enseignantId,@NotNull @Positive Long entrepriseId) {}
    public record AffectationInput(@NotNull @Positive Long enseignantId) {}
    public record StatutInput(@NotNull StageStatus statut) {}
    public record StageView(Long id,String sujet,String description,LocalDate dateDebut,LocalDate dateFin,
        StageStatus statut,int avancementValide,AccountView etudiant,AccountView enseignant,EntrepriseView entreprise) {}
    public record ProgressionInput(@NotBlank @Size(max=150) String etape,@NotBlank @Size(max=4000) String description,
        @NotNull @Min(1) @Max(100) Integer pourcentage) {}
    public record DecisionInput(@NotNull Boolean valide,@Size(max=2000) String commentaire) {}
    public record ProgressionView(Long id,Long stageId,String etape,String description,int pourcentage,
        ProgressStatus statut,String commentaireValidation,Instant creeLe,Instant dateDecision,Long valideParId) {}
    public record ReunionInput(@NotBlank @Size(max=150) String objet,@NotNull @org.springframework.format.annotation.DateTimeFormat(iso=org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateReunion,
        @NotBlank @Size(max=250) String lieu) {}
    public record ReunionDecision(@NotNull MeetingStatus statut,@Size(max=4000) String compteRendu) {}
    public record ReunionView(Long id,Long stageId,String objet,LocalDateTime dateReunion,String lieu,MeetingStatus statut,String compteRendu) {}
    public record ObservationInput(@NotBlank @Size(max=4000) String observation,@Size(max=4000) String recommandation) {}
    public record ObservationView(Long id,Long stageId,String auteur,String observation,String recommandation,Instant creeLe) {}
    public record LivrableInput(@NotBlank @Size(max=150) String titre,@NotBlank @Size(max=4000) String description,@Size(max=2048) String lien) {}
    public record LivrableView(Long id,Long stageId,String titre,String description,String lien,Instant creeLe) {}
    public record StageDetail(StageView stage,List<ProgressionView> progressions,List<ReunionView> reunions,
        List<ObservationView> observations,List<LivrableView> livrables) {}
    public record Stats(long etudiants,long enseignants,long entreprises,long stages,Map<StageStatus,Long> parStatut,long validationsEnAttente) {}
}
