package tn.iit.stageflow.controller.mvc;

import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import tn.iit.stageflow.dto.ApiDtos.AccountInput;
import tn.iit.stageflow.dto.ApiDtos.EntrepriseInput;
import tn.iit.stageflow.entity.Role;
import tn.iit.stageflow.service.ActorService;
import tn.iit.stageflow.service.AdminService;

/** Server-side rendered administration pages: students, teachers and host companies. */
@Controller
@RequestMapping("/admin")
public class AdminWebController {
    private final ActorService actors;
    private final AdminService admin;

    public AdminWebController(ActorService actors, AdminService admin) {
        this.actors = actors;
        this.admin = admin;
    }

    // ---- Accounts ----

    @GetMapping("/comptes/{role}")
    public String accounts(@PathVariable Role role, Model model) {
        model.addAttribute("accounts", admin.accounts(role));
        return accountPage(role, null, model);
    }

    @GetMapping("/comptes/{role}/{id}")
    public String account(@PathVariable Role role, @PathVariable Long id, Model model) {
        model.addAttribute("accounts", admin.accounts(role));
        return accountPage(role, admin.account(role, id), model);
    }

    private String accountPage(Role role, Object current, Model model) {
        model.addAttribute("me", actors.me());
        model.addAttribute("role", role);
        model.addAttribute("current", current);
        return "admin/comptes";
    }

    @PostMapping("/comptes/{role}")
    public String createAccount(@PathVariable Role role, @Valid @ModelAttribute AccountInput in, RedirectAttributes flash) {
        var created = admin.createAccount(role, in);
        flash.addFlashAttribute("message", "Compte créé pour " + created.prenom() + " " + created.nom() + ".");
        return "redirect:/admin/comptes/" + role;
    }

    @PostMapping("/comptes/{role}/{id}")
    public String updateAccount(@PathVariable Role role, @PathVariable Long id, @Valid @ModelAttribute AccountInput in, RedirectAttributes flash) {
        var blankPassword = in.password() == null || in.password().isBlank();
        var input = blankPassword ? new AccountInput(in.nom(), in.prenom(), in.email(), null, in.matricule(), in.specialite(), in.actif()) : in;
        admin.updateAccount(role, id, input);
        flash.addFlashAttribute("message", "Compte mis à jour.");
        return "redirect:/admin/comptes/" + role;
    }

    @PostMapping("/comptes/{role}/{id}/actif")
    public String toggleAccount(@PathVariable Role role, @PathVariable Long id, @RequestParam boolean actif, RedirectAttributes flash) {
        var a = admin.account(role, id);
        admin.updateAccount(role, id, new AccountInput(a.nom(), a.prenom(), a.email(), null, a.matricule(), a.specialite(), actif));
        flash.addFlashAttribute("message", actif ? "Compte réactivé." : "Compte désactivé.");
        return "redirect:/admin/comptes/" + role;
    }

    @PostMapping("/comptes/{role}/{id}/supprimer")
    public String deleteAccount(@PathVariable Role role, @PathVariable Long id, RedirectAttributes flash) {
        admin.deleteAccount(role, id);
        flash.addFlashAttribute("message", "Compte supprimé.");
        return "redirect:/admin/comptes/" + role;
    }

    // ---- Companies ----

    @GetMapping("/entreprises")
    public String companies(Model model) {
        return companyPage(null, model);
    }

    @GetMapping("/entreprises/{id}")
    public String company(@PathVariable Long id, Model model) {
        return companyPage(admin.entreprise(id), model);
    }

    private String companyPage(Object current, Model model) {
        model.addAttribute("me", actors.me());
        model.addAttribute("companies", admin.entreprises());
        model.addAttribute("current", current);
        return "admin/entreprises";
    }

    @PostMapping("/entreprises")
    public String createCompany(@Valid @ModelAttribute EntrepriseInput in, RedirectAttributes flash) {
        admin.createEntreprise(in);
        flash.addFlashAttribute("message", "Entreprise ajoutée.");
        return "redirect:/admin/entreprises";
    }

    @PostMapping("/entreprises/{id}")
    public String updateCompany(@PathVariable Long id, @Valid @ModelAttribute EntrepriseInput in, RedirectAttributes flash) {
        admin.updateEntreprise(id, in);
        flash.addFlashAttribute("message", "Entreprise mise à jour.");
        return "redirect:/admin/entreprises";
    }

    @PostMapping("/entreprises/{id}/supprimer")
    public String deleteCompany(@PathVariable Long id, RedirectAttributes flash) {
        admin.deleteEntreprise(id);
        flash.addFlashAttribute("message", "Entreprise supprimée.");
        return "redirect:/admin/entreprises";
    }
}
