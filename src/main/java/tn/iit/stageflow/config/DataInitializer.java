package tn.iit.stageflow.config;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.repository.*;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import java.time.LocalDate;
import java.nio.charset.StandardCharsets;
@Configuration
public class DataInitializer {
    @Bean ApplicationRunner initialData(AccountRepository accounts,EntrepriseRepository entreprises,StageRepository stages,
        PasswordEncoder encoder,TransactionTemplate tx,@Value("${app.demo:false}") boolean demo,
        @Value("${app.admin.email:admin@stageflow.local}") String email,@Value("${app.admin.password:}") String password) {
        return args -> tx.executeWithoutResult(status->{
            if(accounts.countByRole(Role.ADMIN)==0) {
                String secret=demo&&password.isBlank()?"AdminDemo2026!":password;
                if(secret.length()<8||secret.getBytes(StandardCharsets.UTF_8).length>72) throw new IllegalStateException("DÃ©finir APP_ADMIN_PASSWORD (8 caractÃ¨res minimum, 72 octets maximum).");
                create(accounts,encoder,email.trim().toLowerCase(java.util.Locale.ROOT),secret,"Administration","IIT",Role.ADMIN,null);
            }
            if(!demo||accounts.existsByEmailIgnoreCase("etudiant@stageflow.local")) return;
            var student=create(accounts,encoder,"etudiant@stageflow.local","EtudiantDemo2026!","Ben Ali","Amine",Role.ETUDIANT,"IIT-2026-001");
            var teacher=create(accounts,encoder,"enseignant@stageflow.local","EnseignantDemo2026!","Mansour","Sarra",Role.ENSEIGNANT,null);
            var e=new Entreprise();e.setNom("StageFlow DÃ©mo");e.setSecteur("DÃ©veloppement logiciel");e.setAdresse("Sfax, Tunisie");e=entreprises.save(e);
            var s=new Stage();s.setSujet("Application de suivi des stages");s.setDescription("Conception, dÃ©veloppement et validation d'une application web.");
            s.setDateDebut(LocalDate.now().minusDays(7));s.setDateFin(LocalDate.now().plusMonths(5));s.setEtudiant(student);s.setEnseignant(teacher);s.setEntreprise(e);s.setStatut(StageStatus.EN_COURS);stages.save(s);
        });
    }
    private Account create(AccountRepository accounts,PasswordEncoder encoder,String email,String password,String nom,String prenom,Role role,String matricule) {
        var a=new Account();a.setNom(nom);a.setPrenom(prenom);a.setEmail(email);a.setPasswordHash(encoder.encode(password));a.setRole(role);a.setMatricule(matricule);return accounts.save(a);
    }
}

