package tn.iit.stageflow.controller.rest;
import tn.iit.stageflow.dto.ApiDtos.*;
import tn.iit.stageflow.entity.Role;
import tn.iit.stageflow.service.AdminService;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import jakarta.validation.Valid;
import java.util.List;
@RestController @RequestMapping("/api/admin")
public class AdminController {
    private final AdminService admin;
    public AdminController(AdminService admin) { this.admin=admin; }
    @GetMapping("/comptes/{role}") public List<AccountView> comptes(@PathVariable Role role) { return admin.accounts(role); }
    @GetMapping("/comptes/{role}/{id}") public AccountView compte(@PathVariable Role role,@PathVariable Long id) { return admin.account(role,id); }
    @PostMapping("/comptes/{role}") @ResponseStatus(HttpStatus.CREATED) public AccountView create(@PathVariable Role role,@Valid @RequestBody AccountInput in) { return admin.createAccount(role,in); }
    @PutMapping("/comptes/{role}/{id}") public AccountView update(@PathVariable Role role,@PathVariable Long id,@Valid @RequestBody AccountInput in) { return admin.updateAccount(role,id,in); }
    @DeleteMapping("/comptes/{role}/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable Role role,@PathVariable Long id) { admin.deleteAccount(role,id); }
    @GetMapping("/entreprises") public List<EntrepriseView> entreprises() { return admin.entreprises(); }
    @GetMapping("/entreprises/{id}") public EntrepriseView entreprise(@PathVariable Long id) { return admin.entreprise(id); }
    @PostMapping("/entreprises") @ResponseStatus(HttpStatus.CREATED) public EntrepriseView createEntreprise(@Valid @RequestBody EntrepriseInput in) { return admin.createEntreprise(in); }
    @PutMapping("/entreprises/{id}") public EntrepriseView updateEntreprise(@PathVariable Long id,@Valid @RequestBody EntrepriseInput in) { return admin.updateEntreprise(id,in); }
    @DeleteMapping("/entreprises/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteEntreprise(@PathVariable Long id) { admin.deleteEntreprise(id); }
    @GetMapping("/statistiques") public Stats stats() { return admin.stats(); }
}
