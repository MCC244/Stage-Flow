package tn.iit.stageflow;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.repository.*;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Server-rendered administration pages, CSR entry point and the JSON login used by the React client. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WebInterfacesIntegrationTest {
    static final String ADMIN = "admin@stageflow.local", TEACHER = "teacher.web@test.local", STUDENT = "student.web@test.local";
    static final String PASSWORD = "TestPassword2026!";

    @Autowired MockMvc mvc;
    @Autowired AccountRepository accounts;
    @Autowired EntrepriseRepository companies;
    @Autowired StageRepository stages;
    @Autowired ProgressionRepository progressions;
    @Autowired ReunionRepository reunions;
    @Autowired ObservationRepository observations;
    @Autowired LivrableRepository deliverables;
    @Autowired PasswordEncoder encoder;

    Long stageId, teacherId, companyId;

    @BeforeEach
    void setup() {
        deliverables.deleteAll();
        observations.deleteAll();
        reunions.deleteAll();
        progressions.deleteAll();
        stages.deleteAll();
        companies.deleteAll();
        accounts.findAll().stream().filter(a -> a.getRole() != Role.ADMIN).forEach(accounts::delete);
        var teacher = account(TEACHER, Role.ENSEIGNANT, null);
        var student = account(STUDENT, Role.ETUDIANT, "W1");
        var c = new Entreprise();
        c.setNom("Web Company");
        c.setSecteur("IT");
        c.setAdresse("Sfax");
        c = companies.save(c);
        var s = new Stage();
        s.setSujet("Stage web");
        s.setDescription("Description");
        s.setDateDebut(LocalDate.now().minusDays(1));
        s.setDateFin(LocalDate.now().plusMonths(3));
        s.setStatut(StageStatus.EN_COURS);
        s.setEtudiant(student);
        s.setEnseignant(teacher);
        s.setEntreprise(c);
        stageId = stages.save(s).getId();
        teacherId = teacher.getId();
        companyId = c.getId();
    }

    private Account account(String email, Role role, String matricule) {
        var a = new Account();
        a.setEmail(email);
        a.setPasswordHash(encoder.encode(PASSWORD));
        a.setNom("Test");
        a.setPrenom("Web");
        a.setRole(role);
        a.setMatricule(matricule);
        return accounts.save(a);
    }

    @Test
    void adminPagesRender() throws Exception {
        mvc.perform(get("/").with(user(ADMIN).roles("ADMIN"))).andExpect(status().isOk()).andExpect(view().name("home"))
                .andExpect(content().string(containsString("Stage web")));
        mvc.perform(get("/").param("statut", "TERMINE").with(user(ADMIN).roles("ADMIN"))).andExpect(status().isOk())
                .andExpect(content().string(containsString("Aucun stage")));
        mvc.perform(get("/stages/" + stageId).with(user(ADMIN).roles("ADMIN"))).andExpect(status().isOk())
                .andExpect(content().string(containsString("Administration du stage")));
        mvc.perform(get("/stages/nouveau").with(user(ADMIN).roles("ADMIN"))).andExpect(status().isOk()).andExpect(view().name("stage-form"));
        mvc.perform(get("/admin/comptes/ETUDIANT").with(user(ADMIN).roles("ADMIN"))).andExpect(status().isOk()).andExpect(view().name("admin/comptes"));
        mvc.perform(get("/admin/comptes/ENSEIGNANT/" + teacherId).with(user(ADMIN).roles("ADMIN"))).andExpect(status().isOk())
                .andExpect(content().string(containsString(TEACHER)));
        mvc.perform(get("/admin/entreprises/" + companyId).with(user(ADMIN).roles("ADMIN"))).andExpect(status().isOk())
                .andExpect(view().name("admin/entreprises"));
        mvc.perform(get("/admin/comptes/ADMIN").with(user(ADMIN).roles("ADMIN"))).andExpect(status().isBadRequest()).andExpect(view().name("problem"));
        mvc.perform(get("/admin/comptes/INCONNU").with(user(ADMIN).roles("ADMIN"))).andExpect(status().isNotFound());
    }

    @Test
    void nonAdminsCannotOpenAdministrationPages() throws Exception {
        mvc.perform(get("/admin/entreprises").with(user(TEACHER))).andExpect(status().isForbidden()).andExpect(view().name("problem"));
        mvc.perform(get("/stages/nouveau").with(user(STUDENT))).andExpect(status().isForbidden());
        mvc.perform(post("/admin/entreprises").with(user(STUDENT)).with(csrf()).param("nom", "X").param("secteur", "Y").param("adresse", "Z"))
                .andExpect(status().isForbidden());
    }

    @Test
    void teacherPageShowsFollowUpForms() throws Exception {
        mvc.perform(post("/stages/" + stageId + "/reunions").with(user(TEACHER)).with(csrf())
                        .param("objet", "Point").param("dateReunion", LocalDate.now().plusDays(2) + "T10:00").param("lieu", "IIT"))
                .andExpect(redirectedUrl("/stages/" + stageId));
        var meeting = reunions.findAll().get(0);
        mvc.perform(get("/stages/" + stageId).with(user(TEACHER))).andExpect(status().isOk())
                .andExpect(content().string(containsString("Planifier une réunion")))
                .andExpect(content().string(containsString("Marquer réalisée")));
        mvc.perform(post("/stages/" + stageId + "/reunions/" + meeting.getId() + "/statut").with(user(TEACHER)).with(csrf())
                        .param("statut", "REALISEE").param("compteRendu", "Bon avancement"))
                .andExpect(redirectedUrl("/stages/" + stageId)).andExpect(flash().attribute("message", "Réunion clôturée."));
        assertThat(reunions.findById(meeting.getId()).orElseThrow().getStatut()).isEqualTo(MeetingStatus.REALISEE);
    }

    @Test
    void adminCreatesCompanyAccountAndStageThroughForms() throws Exception {
        mvc.perform(post("/admin/entreprises").with(user(ADMIN).roles("ADMIN")).with(csrf())
                        .param("nom", "Nouvelle Entreprise").param("secteur", "Conseil").param("adresse", "Tunis").param("email", "").param("telephone", ""))
                .andExpect(redirectedUrl("/admin/entreprises"));
        var company = companies.findAll().stream().filter(c -> c.getNom().equals("Nouvelle Entreprise")).findFirst().orElseThrow();
        assertThat(company.getEmail()).isNull();

        mvc.perform(post("/admin/comptes/ETUDIANT").with(user(ADMIN).roles("ADMIN")).with(csrf())
                        .param("nom", "Nouveau").param("prenom", "Etudiant").param("email", "nouveau@test.local")
                        .param("password", PASSWORD).param("matricule", "W2").param("specialite", "").param("actif", "true"))
                .andExpect(redirectedUrl("/admin/comptes/ETUDIANT"));
        var student = accounts.findByEmailIgnoreCase("nouveau@test.local").orElseThrow();

        // Editing without a password keeps the current one.
        mvc.perform(post("/admin/comptes/ETUDIANT/" + student.getId()).with(user(ADMIN).roles("ADMIN")).with(csrf())
                        .param("nom", "Renomme").param("prenom", "Etudiant").param("email", "nouveau@test.local")
                        .param("password", "").param("matricule", "W2").param("actif", "true"))
                .andExpect(redirectedUrl("/admin/comptes/ETUDIANT"));
        var updated = accounts.findById(student.getId()).orElseThrow();
        assertThat(updated.getNom()).isEqualTo("Renomme");
        assertThat(encoder.matches(PASSWORD, updated.getPasswordHash())).isTrue();

        mvc.perform(post("/stages").with(user(ADMIN).roles("ADMIN")).with(csrf())
                        .param("sujet", "Stage SSR").param("description", "Créé depuis le formulaire")
                        .param("dateDebut", LocalDate.now().plusDays(10).toString()).param("dateFin", LocalDate.now().plusMonths(4).toString())
                        .param("etudiantId", student.getId().toString()).param("entrepriseId", company.getId().toString()).param("enseignantId", ""))
                .andExpect(status().is3xxRedirection());
        var created = stages.findAll().stream().filter(s -> s.getSujet().equals("Stage SSR")).findFirst().orElseThrow();
        assertThat(created.getStatut()).isEqualTo(StageStatus.PLANIFIE);
        assertThat(created.getEnseignant()).isNull();

        mvc.perform(post("/admin/comptes/ETUDIANT/" + student.getId() + "/actif").with(user(ADMIN).roles("ADMIN")).with(csrf()).param("actif", "false"))
                .andExpect(redirectedUrl("/admin/comptes/ETUDIANT"));
        assertThat(accounts.findById(student.getId()).orElseThrow().getActif()).isFalse();
    }

    @Test
    void failedFormGoesBackWithErrorMessage() throws Exception {
        mvc.perform(post("/admin/entreprises/" + companyId + "/supprimer").with(user(ADMIN).roles("ADMIN")).with(csrf())
                        .header("Referer", "http://localhost/admin/entreprises"))
                .andExpect(redirectedUrl("/admin/entreprises"))
                .andExpect(flash().attribute("error", "Entreprise associée à un stage."));
        // A foreign Referer never leads outside the application.
        mvc.perform(post("/admin/entreprises/" + companyId + "/supprimer").with(user(ADMIN).roles("ADMIN")).with(csrf())
                        .header("Referer", "https://evil.example//admin"))
                .andExpect(status().isConflict()).andExpect(view().name("problem"));
    }

    @Test
    void csrEntryPointAndJsonLogin() throws Exception {
        mvc.perform(get("/csr").with(user(STUDENT))).andExpect(redirectedUrl("/app/"));
        mvc.perform(get("/app/stages/12")).andExpect(status().isOk()).andExpect(forwardedUrl("/app/index.html"));
        mvc.perform(get("/api/csrf")).andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());

        mvc.perform(post("/login").with(csrf()).accept(MediaType.APPLICATION_JSON).param("username", STUDENT).param("password", PASSWORD))
                .andExpect(status().isOk()).andExpect(jsonPath("$.authenticated").value(true));
        mvc.perform(post("/login").with(csrf()).accept(MediaType.APPLICATION_JSON).param("username", STUDENT).param("password", "wrong-password"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.detail").exists());
        mvc.perform(post("/login").with(csrf()).param("username", STUDENT).param("password", "wrong-password"))
                .andExpect(redirectedUrl("/login?error"));
        mvc.perform(post("/logout").with(user(STUDENT)).with(csrf()).accept(MediaType.APPLICATION_JSON)).andExpect(status().isNoContent());
        mvc.perform(post("/logout").with(user(STUDENT)).with(csrf())).andExpect(redirectedUrl("/login?logout"));
    }
}
