package tn.iit.stageflow.service;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.dto.ApiDtos.*;
import tn.iit.stageflow.repository.*;
import tn.iit.stageflow.mapper.ApiMapper;
import tn.iit.stageflow.exception.BusinessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static tn.iit.stageflow.exception.BusinessException.*;
@Service @Transactional
public class AdminService {
    private final AccountRepository accounts; private final EntrepriseRepository entreprises;
    private final StageRepository stages; private final ProgressionRepository progressions;
    private final ObservationRepository observations; private final ActorService actors; private final PasswordEncoder encoder;
    public AdminService(AccountRepository accounts,EntrepriseRepository entreprises,StageRepository stages,ProgressionRepository progressions,
        ObservationRepository observations,ActorService actors,PasswordEncoder encoder) {
        this.accounts=accounts;this.entreprises=entreprises;this.stages=stages;this.progressions=progressions;this.observations=observations;this.actors=actors;this.encoder=encoder;
    }
    private void admin() { actors.require(Role.ADMIN); }
    private void gestionRole(Role role) { if(role==Role.ADMIN) throw invalid("Seuls les étudiants et enseignants sont gérés ici."); }
    private Account getAccount(Long id,Role role) { gestionRole(role); return accounts.findById(id).filter(a->a.getRole()==role).orElseThrow(()->missing("Compte introuvable.")); }
    @Transactional(readOnly=true) public List<AccountView> accounts(Role role) { admin();gestionRole(role);return accounts.findByRoleOrderByNomAscPrenomAsc(role).stream().map(ApiMapper::account).toList(); }
    @Transactional(readOnly=true) public AccountView account(Role role,Long id) { admin();return ApiMapper.account(getAccount(id,role)); }
    public AccountView createAccount(Role role,AccountInput in) { admin();gestionRole(role); var a=new Account();a.setRole(role);fillAccount(a,in,true);return ApiMapper.account(accounts.saveAndFlush(a)); }
    public AccountView updateAccount(Role role,Long id,AccountInput in) { admin();var a=getAccount(id,role);fillAccount(a,in,false);return ApiMapper.account(accounts.saveAndFlush(a)); }
    private void fillAccount(Account a,AccountInput in,boolean creation) {
        String email=in.email().trim().toLowerCase(Locale.ROOT);String matricule=optional(in.matricule());
        if(a.getRole()==Role.ETUDIANT && matricule==null) throw invalid("Le matricule étudiant est obligatoire.");
        if(accounts.findByEmailIgnoreCase(email).filter(other->!Objects.equals(other.getId(),a.getId())).isPresent()) throw conflict("Email déjà utilisé.");
        if(matricule!=null && !Objects.equals(matricule,a.getMatricule()) && accounts.existsByMatricule(matricule)) throw conflict("Matricule déjà utilisé.");
        if(creation || in.password()!=null) {
            if(in.password()==null || in.password().isBlank() || in.password().length()<8 || in.password().getBytes(StandardCharsets.UTF_8).length>72) throw invalid("Mot de passe : 8 caractères minimum et 72 octets maximum.");
            a.setPasswordHash(encoder.encode(in.password()));
        }
        a.setNom(in.nom().trim());a.setPrenom(in.prenom().trim());a.setEmail(email);a.setMatricule(matricule);a.setSpecialite(optional(in.specialite()));
        if(in.actif()!=null) a.setActif(in.actif());
    }
    public void deleteAccount(Role role,Long id) { admin();var a=getAccount(id,role);
        if(stages.existsByEtudiantId(id)||stages.existsByEnseignantId(id)||progressions.existsByValideParId(id)||observations.existsByAuteurId(id)) throw conflict("Compte lié à un historique de stage : désactivez-le plutôt que le supprimer.");
        accounts.delete(a);accounts.flush();
    }
    @Transactional(readOnly=true) public List<EntrepriseView> entreprises() { admin();return entreprises.findAllByOrderByNomAsc().stream().map(ApiMapper::entreprise).toList(); }
    @Transactional(readOnly=true) public EntrepriseView entreprise(Long id) { admin();return ApiMapper.entreprise(getEntreprise(id)); }
    private Entreprise getEntreprise(Long id) { return entreprises.findById(id).orElseThrow(()->missing("Entreprise introuvable.")); }
    public EntrepriseView createEntreprise(EntrepriseInput in) { admin();var e=new Entreprise();fillEntreprise(e,in);return ApiMapper.entreprise(entreprises.saveAndFlush(e)); }
    public EntrepriseView updateEntreprise(Long id,EntrepriseInput in) { admin();var e=getEntreprise(id);fillEntreprise(e,in);return ApiMapper.entreprise(entreprises.saveAndFlush(e)); }
    private void fillEntreprise(Entreprise e,EntrepriseInput in) {
        String nom=in.nom().trim();if((e.getNom()==null||!e.getNom().equalsIgnoreCase(nom))&&entreprises.existsByNomIgnoreCase(nom)) throw conflict("Entreprise déjà enregistrée.");
        e.setNom(nom);e.setSecteur(in.secteur().trim());e.setAdresse(in.adresse().trim());e.setEmail(optional(in.email()));e.setTelephone(optional(in.telephone()));
    }
    public void deleteEntreprise(Long id) { admin();var e=getEntreprise(id);if(stages.existsByEntrepriseId(id)) throw conflict("Entreprise associée à un stage.");entreprises.delete(e);entreprises.flush(); }
    @Transactional(readOnly=true) public Stats stats() { admin();Map<StageStatus,Long> map=new EnumMap<>(StageStatus.class);for(var status:StageStatus.values()) map.put(status,0L);
        for(Object[] row:stages.countByStatut()) map.put((StageStatus)row[0],((Number)row[1]).longValue());
        return new Stats(accounts.countByRole(Role.ETUDIANT),accounts.countByRole(Role.ENSEIGNANT),entreprises.count(),stages.count(),map,progressions.countByStatut(ProgressStatus.EN_ATTENTE));
    }
    static String optional(String s) { return s==null||s.isBlank()?null:s.trim(); }
}
