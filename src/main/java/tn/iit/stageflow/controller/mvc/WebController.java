package tn.iit.stageflow.controller.mvc;
import tn.iit.stageflow.dto.ApiDtos.*;
import tn.iit.stageflow.entity.Role;
import tn.iit.stageflow.entity.StageStatus;
import tn.iit.stageflow.service.*;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import jakarta.validation.Valid;
@Controller
public class WebController {
    private final ActorService actors;private final StageService stages;private final AdminService admin;
    public WebController(ActorService actors,StageService stages,AdminService admin) {this.actors=actors;this.stages=stages;this.admin=admin;}
    @GetMapping("/login") public String login() { return "login"; }
    @GetMapping("/") public String home(Model model) {
        var me=actors.me();model.addAttribute("me",me);model.addAttribute("stages",stages.list(null));
        if(me.role()==Role.ADMIN) model.addAttribute("stats",admin.stats());return "home";
    }
    @GetMapping("/stages/{id}") public String stage(@PathVariable Long id,Model model) {
        var me=actors.me();model.addAttribute("me",me);model.addAttribute("detail",stages.detail(id));
        if(me.role()==Role.ADMIN) model.addAttribute("teachers",admin.accounts(Role.ENSEIGNANT));return "stage";
    }
    @GetMapping("/csr") public String csr() { actors.me();return "csr"; }
    @PostMapping("/stages/{id}/progressions") public String progress(@PathVariable Long id,@Valid @ModelAttribute ProgressionInput in,RedirectAttributes flash) {stages.submitProgress(id,in);return done(id,flash);}
    @PostMapping("/stages/{id}/livrables") public String deliver(@PathVariable Long id,@Valid @ModelAttribute LivrableInput in,RedirectAttributes flash) {stages.addDeliverable(id,in);return done(id,flash);}
    @PostMapping("/stages/{id}/observations") public String observe(@PathVariable Long id,@Valid @ModelAttribute ObservationInput in,RedirectAttributes flash) {stages.addObservation(id,in);return done(id,flash);}
    @PostMapping("/stages/{id}/reunions") public String meeting(@PathVariable Long id,@Valid @ModelAttribute ReunionInput in,RedirectAttributes flash) {stages.createMeeting(id,in);return done(id,flash);}
    @PostMapping("/stages/{id}/progressions/{pid}/decision") public String review(@PathVariable Long id,@PathVariable Long pid,@Valid @ModelAttribute DecisionInput in,RedirectAttributes flash) {stages.review(id,pid,in);return done(id,flash);}
    @PostMapping("/stages/{id}/affectation") public String assign(@PathVariable Long id,@Valid @ModelAttribute AffectationInput in,RedirectAttributes flash) {stages.assign(id,in.enseignantId());return done(id,flash);}
    @PostMapping("/stages/{id}/statut") public String status(@PathVariable Long id,@Valid @ModelAttribute StatutInput in,RedirectAttributes flash) {stages.status(id,in.statut());return done(id,flash);}
    private String done(Long id,RedirectAttributes flash) {flash.addFlashAttribute("message","Modification enregistrée.");return "redirect:/stages/"+id;}
}
