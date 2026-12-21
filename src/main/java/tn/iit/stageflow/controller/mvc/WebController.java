package tn.iit.stageflow.controller.mvc;

import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import tn.iit.stageflow.dto.ApiDtos.*;
import tn.iit.stageflow.entity.ProgressStatus;
import tn.iit.stageflow.entity.Role;
import tn.iit.stageflow.entity.StageStatus;
import tn.iit.stageflow.service.ActorService;
import tn.iit.stageflow.service.AdminService;
import tn.iit.stageflow.service.StageService;

import java.util.List;

/** Server-side rendered (Thymeleaf) pages: dashboard, stage file and every follow-up form. */
@Controller
public class WebController {
    private final ActorService actors;
    private final StageService stages;
    private final AdminService admin;

    public WebController(ActorService actors, StageService stages, AdminService admin) {
        this.actors = actors;
        this.stages = stages;
        this.admin = admin;
    }

    @GetMapping("/login")
    public String login() {
        return "login";
    }

    @GetMapping("/")
    public String home(@RequestParam(required = false) StageStatus statut, Model model) {
        var me = actors.me();
        model.addAttribute("me", me);
        model.addAttribute("statut", statut);
        model.addAttribute("statuts", StageStatus.values());
        model.addAttribute("stages", stages.list(statut));
        if (me.role() == Role.ADMIN) model.addAttribute("stats", admin.stats());
        return "home";
    }

    @GetMapping("/stages/{id}")
    public String stage(@PathVariable Long id, Model model) {
        var me = actors.me();
        var detail = stages.detail(id);
        model.addAttribute("me", me);
        model.addAttribute("detail", detail);
        model.addAttribute("pending", detail.progressions().stream().anyMatch(p -> p.statut() == ProgressStatus.EN_ATTENTE));
        if (me.role() == Role.ADMIN) model.addAttribute("teachers", admin.accounts(Role.ENSEIGNANT));
        return "stage";
    }

    /** The former vanilla CSR page is replaced by the React application served under /app. */
    @GetMapping("/csr")
    public String csr() {
        return "redirect:/app/";
    }

    // ---- Stage creation / edition (administration) ----

    @GetMapping("/stages/nouveau")
    public String newStage(Model model) {
        return stageForm(model, null, null);
    }

    @PostMapping("/stages")
    public String createStage(@Valid @ModelAttribute StageInput in, RedirectAttributes flash) {
        var created = stages.create(in);
        flash.addFlashAttribute("message", "Stage créé.");
        return "redirect:/stages/" + created.id();
    }

    @GetMapping("/stages/{id}/modifier")
    public String editStage(@PathVariable Long id, Model model) {
        return stageForm(model, id, stages.detail(id).stage());
    }

    @PostMapping("/stages/{id}/modifier")
    public String updateStage(@PathVariable Long id, @Valid @ModelAttribute StageInput in, RedirectAttributes flash) {
        stages.update(id, in);
        return done(id, flash, "Stage mis à jour.");
    }

    @PostMapping("/stages/{id}/supprimer")
    public String deleteStage(@PathVariable Long id, RedirectAttributes flash) {
        stages.delete(id);
        flash.addFlashAttribute("message", "Stage supprimé.");
        return "redirect:/";
    }

    private String stageForm(Model model, Long id, StageView current) {
        actors.require(Role.ADMIN);
        model.addAttribute("me", actors.me());
        model.addAttribute("stageId", id);
        model.addAttribute("current", current);
        model.addAttribute("students", active(admin.accounts(Role.ETUDIANT)));
        model.addAttribute("teachers", active(admin.accounts(Role.ENSEIGNANT)));
        model.addAttribute("companies", admin.entreprises());
        return "stage-form";
    }

    private static List<AccountView> active(List<AccountView> accounts) {
        return accounts.stream().filter(AccountView::actif).toList();
    }

    // ---- Follow-up actions ----

    @PostMapping("/stages/{id}/progressions")
    public String progress(@PathVariable Long id, @Valid @ModelAttribute ProgressionInput in, RedirectAttributes flash) {
        stages.submitProgress(id, in);
        return done(id, flash, "Étape déclarée, en attente de validation.");
    }

    @PostMapping("/stages/{id}/livrables")
    public String deliver(@PathVariable Long id, @Valid @ModelAttribute LivrableInput in, RedirectAttributes flash) {
        stages.addDeliverable(id, in);
        return done(id, flash, "Livrable déposé.");
    }

    @PostMapping("/stages/{id}/observations")
    public String observe(@PathVariable Long id, @Valid @ModelAttribute ObservationInput in, RedirectAttributes flash) {
        stages.addObservation(id, in);
        return done(id, flash, "Observation publiée.");
    }

    @PostMapping("/stages/{id}/reunions")
    public String meeting(@PathVariable Long id, @Valid @ModelAttribute ReunionInput in, RedirectAttributes flash) {
        stages.createMeeting(id, in);
        return done(id, flash, "Réunion planifiée.");
    }

    @PostMapping("/stages/{id}/reunions/{mid}/statut")
    public String meetingStatus(@PathVariable Long id, @PathVariable Long mid, @Valid @ModelAttribute ReunionDecision in, RedirectAttributes flash) {
        stages.meetingStatus(id, mid, in);
        return done(id, flash, "Réunion clôturée.");
    }

    @PostMapping("/stages/{id}/reunions/{mid}/supprimer")
    public String deleteMeeting(@PathVariable Long id, @PathVariable Long mid, RedirectAttributes flash) {
        stages.deleteMeeting(id, mid);
        return done(id, flash, "Réunion supprimée.");
    }

    @PostMapping("/stages/{id}/progressions/{pid}/decision")
    public String review(@PathVariable Long id, @PathVariable Long pid, @Valid @ModelAttribute DecisionInput in, RedirectAttributes flash) {
        stages.review(id, pid, in);
        return done(id, flash, Boolean.TRUE.equals(in.valide()) ? "Étape validée." : "Étape refusée.");
    }

    @PostMapping("/stages/{id}/affectation")
    public String assign(@PathVariable Long id, @Valid @ModelAttribute AffectationInput in, RedirectAttributes flash) {
        stages.assign(id, in.enseignantId());
        return done(id, flash, "Encadrant affecté.");
    }

    @PostMapping("/stages/{id}/statut")
    public String status(@PathVariable Long id, @Valid @ModelAttribute StatutInput in, RedirectAttributes flash) {
        stages.status(id, in.statut());
        return done(id, flash, "Statut mis à jour : " + in.statut().getLibelle() + ".");
    }

    private String done(Long id, RedirectAttributes flash, String message) {
        flash.addFlashAttribute("message", message);
        return "redirect:/stages/" + id;
    }
}
