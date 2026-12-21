package tn.iit.stageflow.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.repository.*;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

/**
 * Creates the first administrator account and, with the demo profile, a small data set that exercises every
 * screen (stages in each status, pending and validated steps, meetings, observations and deliverables).
 */
@Configuration
public class DataInitializer {

    @Bean
    ApplicationRunner initialData(AccountRepository accounts, EntrepriseRepository entreprises, StageRepository stages,
                                  ProgressionRepository progressions, ReunionRepository reunions,
                                  ObservationRepository observations, LivrableRepository livrables,
                                  PasswordEncoder encoder, TransactionTemplate tx,
                                  @Value("${app.demo:false}") boolean demo,
                                  @Value("${app.admin.email:admin@stageflow.local}") String email,
                                  @Value("${app.admin.password:}") String password) {
        return args -> tx.executeWithoutResult(status -> {
            if (accounts.countByRole(Role.ADMIN) == 0) {
                String secret = demo && password.isBlank() ? "AdminDemo2026!" : password;
                if (secret.length() < 8 || secret.getBytes(StandardCharsets.UTF_8).length > 72)
                    throw new IllegalStateException("Définir APP_ADMIN_PASSWORD (8 caractères minimum, 72 octets maximum).");
                create(accounts, encoder, email.trim().toLowerCase(Locale.ROOT), secret, "Administration", "IIT", Role.ADMIN, null, null);
            }
            if (!demo || accounts.existsByEmailIgnoreCase("etudiant@stageflow.local")) return;

            var amine = create(accounts, encoder, "etudiant@stageflow.local", "EtudiantDemo2026!", "Ben Ali", "Amine", Role.ETUDIANT, "IIT-2026-001", "Génie logiciel");
            var yasmine = create(accounts, encoder, "yasmine.trabelsi@stageflow.local", "EtudiantDemo2026!", "Trabelsi", "Yasmine", Role.ETUDIANT, "IIT-2026-002", "Réseaux et sécurité");
            var omar = create(accounts, encoder, "omar.gharbi@stageflow.local", "EtudiantDemo2026!", "Gharbi", "Omar", Role.ETUDIANT, "IIT-2025-014", "Génie logiciel");
            var sarra = create(accounts, encoder, "enseignant@stageflow.local", "EnseignantDemo2026!", "Mansour", "Sarra", Role.ENSEIGNANT, null, "Architecture logicielle");
            var karim = create(accounts, encoder, "karim.jaziri@stageflow.local", "EnseignantDemo2026!", "Jaziri", "Karim", Role.ENSEIGNANT, null, "Réseaux");

            var demoCo = company(entreprises, "StageFlow Démo", "Développement logiciel", "Route de Tunis km 4, Sfax", "contact@stageflow.local", "+216 74 000 000");
            var dataLab = company(entreprises, "Sfax Data Lab", "Données et intelligence artificielle", "Technopôle de Sfax", "rh@sfaxdatalab.local", null);
            var telecom = company(entreprises, "MedNet Télécom", "Télécommunications", "Avenue Habib Bourguiba, Sfax", null, "+216 74 111 222");

            var running = stage(stages, "Application de suivi des stages",
                    "Conception, développement et validation d'une application web de suivi des stages (Spring Boot, JPA, React).",
                    LocalDate.now().minusWeeks(6), LocalDate.now().plusMonths(3), amine, sarra, demoCo, StageStatus.EN_COURS);
            step(progressions, running, "Analyse des besoins", "Recueil des besoins, cas d'utilisation et maquettes validés avec le tuteur entreprise.", 20, ProgressStatus.VALIDE, "Analyse claire et complète.", sarra);
            step(progressions, running, "Modèle de données", "Diagramme de classes, entités JPA et relations entre stages, réunions et livrables.", 40, ProgressStatus.VALIDE, null, sarra);
            step(progressions, running, "API REST", "Contrôleurs REST, DTO et sécurité par session ; tests d'intégration MockMvc.", 60, ProgressStatus.EN_ATTENTE, null, null);
            running.setAvancementValide(40);
            meeting(reunions, running, "Point de lancement", LocalDateTime.now().minusWeeks(5).truncatedTo(ChronoUnit.HOURS).withHour(10), "IIT, salle B12", MeetingStatus.REALISEE, "Périmètre validé, planning en sprints de deux semaines.");
            meeting(reunions, running, "Revue de l'API", LocalDateTime.now().plusDays(5).truncatedTo(ChronoUnit.HOURS).withHour(14), "Visioconférence", MeetingStatus.PLANIFIEE, null);
            note(observations, running, sarra, "Bonne autonomie sur la partie back-end.", "Ajouter des tests sur les règles de transition de statut.");
            deliverable(livrables, running, "Cahier des charges", "Version validée par l'entreprise.", "https://example.com/stageflow/cahier-des-charges.pdf");

            stage(stages, "Supervision du réseau d'entreprise",
                    "Mise en place d'un outil de supervision et d'alertes pour le réseau multi-sites.",
                    LocalDate.now().plusWeeks(2), LocalDate.now().plusMonths(4), yasmine, null, telecom, StageStatus.PLANIFIE);

            var finished = stage(stages, "Tableau de bord de production",
                    "Tableau de bord temps réel des indicateurs de production à partir de données capteurs.",
                    LocalDate.now().minusMonths(8), LocalDate.now().minusMonths(4), omar, karim, dataLab, StageStatus.EN_COURS);
            step(progressions, finished, "Collecte des données", "Connecteurs vers les capteurs et stockage des séries temporelles.", 50, ProgressStatus.VALIDE, null, karim);
            step(progressions, finished, "Restitution", "Tableau de bord, documentation et soutenance.", 100, ProgressStatus.VALIDE, "Travail abouti.", karim);
            finished.setAvancementValide(100);
            finished.setStatut(StageStatus.TERMINE);
            note(observations, finished, karim, "Stage mené à terme avec rigueur.", null);
        });
    }

    private Account create(AccountRepository accounts, PasswordEncoder encoder, String email, String password, String nom,
                           String prenom, Role role, String matricule, String specialite) {
        var a = new Account();
        a.setNom(nom);
        a.setPrenom(prenom);
        a.setEmail(email);
        a.setPasswordHash(encoder.encode(password));
        a.setRole(role);
        a.setMatricule(matricule);
        a.setSpecialite(specialite);
        return accounts.save(a);
    }

    private Entreprise company(EntrepriseRepository entreprises, String nom, String secteur, String adresse, String email, String telephone) {
        var e = new Entreprise();
        e.setNom(nom);
        e.setSecteur(secteur);
        e.setAdresse(adresse);
        e.setEmail(email);
        e.setTelephone(telephone);
        return entreprises.save(e);
    }

    private Stage stage(StageRepository stages, String sujet, String description, LocalDate debut, LocalDate fin,
                        Account etudiant, Account enseignant, Entreprise entreprise, StageStatus statut) {
        var s = new Stage();
        s.setSujet(sujet);
        s.setDescription(description);
        s.setDateDebut(debut);
        s.setDateFin(fin);
        s.setEtudiant(etudiant);
        s.setEnseignant(enseignant);
        s.setEntreprise(entreprise);
        s.setStatut(statut);
        return stages.save(s);
    }

    private void step(ProgressionRepository progressions, Stage stage, String etape, String description, int pourcentage,
                      ProgressStatus statut, String commentaire, Account decideur) {
        var p = new Progression();
        p.setStage(stage);
        p.setEtape(etape);
        p.setDescription(description);
        p.setPourcentage(pourcentage);
        p.setStatut(statut);
        p.setCommentaireValidation(commentaire);
        if (decideur != null) {
            p.setValidePar(decideur);
            p.setDateDecision(Instant.now());
        }
        progressions.save(p);
    }

    private void meeting(ReunionRepository reunions, Stage stage, String objet, LocalDateTime date, String lieu,
                         MeetingStatus statut, String compteRendu) {
        var r = new Reunion();
        r.setStage(stage);
        r.setObjet(objet);
        r.setDateReunion(date);
        r.setLieu(lieu);
        r.setStatut(statut);
        r.setCompteRendu(compteRendu);
        reunions.save(r);
    }

    private void note(ObservationRepository observations, Stage stage, Account auteur, String texte, String recommandation) {
        var o = new Observation();
        o.setStage(stage);
        o.setAuteur(auteur);
        o.setObservation(texte);
        o.setRecommandation(recommandation);
        observations.save(o);
    }

    private void deliverable(LivrableRepository livrables, Stage stage, String titre, String description, String lien) {
        var l = new Livrable();
        l.setStage(stage);
        l.setTitre(titre);
        l.setDescription(description);
        l.setLien(lien);
        livrables.save(l);
    }
}
