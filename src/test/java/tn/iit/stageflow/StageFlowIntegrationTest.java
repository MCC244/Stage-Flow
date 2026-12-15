package tn.iit.stageflow;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.time.LocalDate;
import java.util.Map;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.assertj.core.api.Assertions.assertThat;
@SpringBootTest @AutoConfigureMockMvc @ActiveProfiles("test")
class StageFlowIntegrationTest {
    @Autowired MockMvc mvc; @Autowired ObjectMapper json; @Autowired AccountRepository accounts;
    @Autowired EntrepriseRepository companies; @Autowired StageRepository stages; @Autowired ProgressionRepository progressions;
    @Autowired ReunionRepository reunions; @Autowired ObservationRepository observations; @Autowired LivrableRepository deliverables;
    @Autowired PasswordEncoder encoder;
    static final String ADMIN="admin@stageflow.local", TEACHER="teacher@test.local", STUDENT="student@test.local", OTHER="other@test.local";
    Long stageId, studentId, teacherId, companyId;
    @BeforeEach void setup() {
        deliverables.deleteAll();observations.deleteAll();reunions.deleteAll();progressions.deleteAll();stages.deleteAll();companies.deleteAll();
        accounts.findAll().stream().filter(a->a.getRole()!=Role.ADMIN).forEach(accounts::delete);
        var teacher=account(TEACHER,Role.ENSEIGNANT,null);var student=account(STUDENT,Role.ETUDIANT,"S1");account(OTHER,Role.ETUDIANT,"S2");
        var c=new Entreprise();c.setNom("Test Company");c.setSecteur("IT");c.setAdresse("Sfax");c=companies.save(c);
        var s=new Stage();s.setSujet("Stage test");s.setDescription("Description");s.setDateDebut(LocalDate.now().minusDays(1));s.setDateFin(LocalDate.now().plusMonths(3));s.setStatut(StageStatus.EN_COURS);s.setEtudiant(student);s.setEnseignant(teacher);s.setEntreprise(c);s=stages.save(s);
        stageId=s.getId();studentId=student.getId();teacherId=teacher.getId();companyId=c.getId();
    }
    private Account account(String email,Role role,String matricule) {var a=new Account();a.setEmail(email);a.setPasswordHash(encoder.encode("TestPassword2026!"));a.setNom("Test");a.setPrenom("User");a.setRole(role);a.setMatricule(matricule);return accounts.save(a);}
    private String path() {return "/api/stages/"+stageId;}
    private ResultActions submit(int percent) throws Exception {return mvc.perform(post(path()+"/progressions").with(user(STUDENT)).with(csrf()).contentType("application/json").content(json.writeValueAsString(Map.of("etape","Développement","description","Travaux réalisés","pourcentage",percent))));}
    private long progressionId() {return progressions.findByStageIdOrderByIdDesc(stageId).get(0).getId();}
    private ResultActions decision(boolean valid,String comment) throws Exception {return mvc.perform(patch(path()+"/progressions/"+progressionId()+"/decision").with(user(TEACHER)).with(csrf()).contentType("application/json").content(json.writeValueAsString(Map.of("valide",valid,"commentaire",comment))));}
    @Test void unauthorizedAndCsrf() throws Exception {
        mvc.perform(get("/api/stages")).andExpect(status().isUnauthorized());
        mvc.perform(post(path()+"/progressions").with(user(STUDENT)).contentType("application/json").content("{}")).andExpect(status().isForbidden());
    }
    @Test void ownershipAndRoleRestrictions() throws Exception {
        mvc.perform(get("/api/stages").with(user(OTHER))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get(path()).with(user(OTHER))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/statistiques").with(user(STUDENT))).andExpect(status().isForbidden());
        mvc.perform(post(path()+"/observations").with(user(STUDENT)).with(csrf()).contentType("application/json").content("{\"observation\":\"test\"}")).andExpect(status().isForbidden());
    }
    @Test void progressApprovalAndCompletion() throws Exception {
        submit(50).andExpect(status().isCreated()).andExpect(jsonPath("$.statut").value("EN_ATTENTE"));
        submit(60).andExpect(status().isConflict());
        decision(true,"Bien").andExpect(status().isOk()).andExpect(jsonPath("$.statut").value("VALIDE"));
        decision(true,"Deux fois").andExpect(status().isConflict());
        assertThat(stages.findById(stageId).orElseThrow().getAvancementValide()).isEqualTo(50);
        submit(40).andExpect(status().isConflict());
        mvc.perform(patch(path()+"/statut").with(user(ADMIN)).with(csrf()).contentType("application/json").content("{\"statut\":\"TERMINE\"}")).andExpect(status().isConflict());
        submit(100).andExpect(status().isCreated());decision(true,"Terminé").andExpect(status().isOk());
        mvc.perform(patch(path()+"/statut").with(user(ADMIN)).with(csrf()).contentType("application/json").content("{\"statut\":\"TERMINE\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.statut").value("TERMINE"));
        submit(100).andExpect(status().isConflict());
    }
    @Test void rejectionRequiresReasonAndAllowsResubmission() throws Exception {
        submit(40).andExpect(status().isCreated());decision(false,"").andExpect(status().isBadRequest());decision(false,"À revoir").andExpect(status().isOk());
        assertThat(stages.findById(stageId).orElseThrow().getAvancementValide()).isZero();submit(40).andExpect(status().isCreated());
    }
    @Test void validationAndUnsafeLink() throws Exception {
        submit(101).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.pourcentage").exists());
        mvc.perform(post(path()+"/livrables").with(user(STUDENT)).with(csrf()).contentType("application/json").content("{\"titre\":\"Rapport\",\"description\":\"Test\",\"lien\":\"javascript:alert(1)\"}")).andExpect(status().isBadRequest());
    }
    @Test void teacherMeetingObservationAndStudentDeliverable() throws Exception {
        var body=Map.of("objet","Suivi","lieu","IIT","dateReunion",LocalDate.now().plusDays(1)+"T10:00:00");
        mvc.perform(post(path()+"/reunions").with(user(TEACHER)).with(csrf()).contentType("application/json").content(json.writeValueAsString(body))).andExpect(status().isCreated());
        var mid=reunions.findByStageIdOrderByDateReunionDesc(stageId).get(0).getId();
        mvc.perform(put(path()+"/reunions/"+mid).with(user(TEACHER)).with(csrf()).contentType("application/json").content(json.writeValueAsString(body))).andExpect(status().isOk());
        mvc.perform(patch(path()+"/reunions/"+mid+"/statut").with(user(TEACHER)).with(csrf()).contentType("application/json").content("{\"statut\":\"REALISEE\",\"compteRendu\":\"Bon avancement\"}")).andExpect(status().isOk());
        mvc.perform(post(path()+"/observations").with(user(TEACHER)).with(csrf()).contentType("application/json").content("{\"observation\":\"Bon travail\",\"recommandation\":\"Tests\"}")).andExpect(status().isCreated());
        mvc.perform(post(path()+"/livrables").with(user(STUDENT)).with(csrf()).contentType("application/json").content("{\"titre\":\"Rapport\",\"description\":\"V1\",\"lien\":\"https://example.com/report\"}")).andExpect(status().isCreated());
        mvc.perform(get(path()).with(user(STUDENT))).andExpect(status().isOk()).andExpect(jsonPath("$.observations[0].observation").value("Bon travail")).andExpect(jsonPath("$.reunions[0].statut").value("REALISEE")).andExpect(jsonPath("$.livrables[0].titre").value("Rapport"));
    }
    @Test void duplicateActiveStageAndDeletionGuard() throws Exception {
        var body=Map.of("sujet","Autre stage","description","Test","dateDebut",LocalDate.now().toString(),"dateFin",LocalDate.now().plusMonths(1).toString(),"etudiantId",studentId,"enseignantId",teacherId,"entrepriseId",companyId);
        mvc.perform(post("/api/stages").with(user(ADMIN)).with(csrf()).contentType("application/json").content(json.writeValueAsString(body))).andExpect(status().isConflict());
        mvc.perform(delete("/api/admin/entreprises/"+companyId).with(user(ADMIN)).with(csrf())).andExpect(status().isConflict());
    }
    @Test void accountCreationPasswordHashAndStats() throws Exception {
        var body=Map.of("nom","Nouveau","prenom","Étudiant","email","new@test.local","password","Password2026!","matricule","S3");
        mvc.perform(post("/api/admin/comptes/ETUDIANT").with(user(ADMIN)).with(csrf()).contentType("application/json").content(json.writeValueAsString(body))).andExpect(status().isCreated()).andExpect(jsonPath("$.passwordHash").doesNotExist());
        assertThat(encoder.matches("Password2026!",accounts.findByEmailIgnoreCase("new@test.local").orElseThrow().getPasswordHash())).isTrue();
        mvc.perform(get("/api/admin/statistiques").with(user(ADMIN))).andExpect(status().isOk()).andExpect(jsonPath("$.etudiants").value(3)).andExpect(jsonPath("$.parStatut.EN_COURS").value(1));
    }
    @Test void serverRenderedPagesAndForm() throws Exception {
        mvc.perform(get("/login")).andExpect(status().isOk()).andExpect(view().name("login"));
        mvc.perform(get("/").with(user(STUDENT))).andExpect(status().isOk()).andExpect(view().name("home"));
        mvc.perform(get("/stages/"+stageId).with(user(STUDENT))).andExpect(status().isOk()).andExpect(view().name("stage"));
        mvc.perform(post("/stages/"+stageId+"/progressions").with(user(STUDENT)).with(csrf()).param("etape","SSR").param("description","Test SSR").param("pourcentage","25")).andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/stages/"+stageId));
        assertThat(progressions.findByStageIdOrderByIdDesc(stageId)).hasSize(1);
    }
    @Test void loginWorksAndDisabledAccountsCannotAccess() throws Exception {
        mvc.perform(post("/login").with(csrf()).param("username",STUDENT).param("password","TestPassword2026!")).andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/"));
        var a=accounts.findById(studentId).orElseThrow();a.setActif(false);accounts.save(a);
        mvc.perform(get("/api/me").with(user(STUDENT))).andExpect(status().isForbidden());
    }
}
