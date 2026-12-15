package tn.iit.stageflow.controller.rest;
import tn.iit.stageflow.dto.ApiDtos.*;
import tn.iit.stageflow.entity.StageStatus;
import tn.iit.stageflow.service.StageService;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import jakarta.validation.Valid;
import java.util.List;
@RestController @RequestMapping("/api/stages")
public class StageController {
    private final StageService service;
    public StageController(StageService service) { this.service=service; }
    @GetMapping public List<StageView> list(@RequestParam(required=false) StageStatus statut) { return service.list(statut); }
    @GetMapping("/{id}") public StageDetail detail(@PathVariable Long id) { return service.detail(id); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public StageView create(@Valid @RequestBody StageInput in) { return service.create(in); }
    @PutMapping("/{id}") public StageView update(@PathVariable Long id,@Valid @RequestBody StageInput in) { return service.update(id,in); }
    @PatchMapping("/{id}/affectation") public StageView assign(@PathVariable Long id,@Valid @RequestBody AffectationInput in) { return service.assign(id,in.enseignantId()); }
    @PatchMapping("/{id}/statut") public StageView status(@PathVariable Long id,@Valid @RequestBody StatutInput in) { return service.status(id,in.statut()); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable Long id) { service.delete(id); }
    @PostMapping("/{id}/progressions") @ResponseStatus(HttpStatus.CREATED) public ProgressionView progression(@PathVariable Long id,@Valid @RequestBody ProgressionInput in) { return service.submitProgress(id,in); }
    @PatchMapping("/{id}/progressions/{pid}/decision") public ProgressionView review(@PathVariable Long id,@PathVariable Long pid,@Valid @RequestBody DecisionInput in) { return service.review(id,pid,in); }
    @PostMapping("/{id}/reunions") @ResponseStatus(HttpStatus.CREATED) public ReunionView reunion(@PathVariable Long id,@Valid @RequestBody ReunionInput in) { return service.createMeeting(id,in); }
    @PutMapping("/{id}/reunions/{mid}") public ReunionView updateMeeting(@PathVariable Long id,@PathVariable Long mid,@Valid @RequestBody ReunionInput in) { return service.updateMeeting(id,mid,in); }
    @PatchMapping("/{id}/reunions/{mid}/statut") public ReunionView meetingStatus(@PathVariable Long id,@PathVariable Long mid,@Valid @RequestBody ReunionDecision in) { return service.meetingStatus(id,mid,in); }
    @DeleteMapping("/{id}/reunions/{mid}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteMeeting(@PathVariable Long id,@PathVariable Long mid) { service.deleteMeeting(id,mid); }
    @PostMapping("/{id}/observations") @ResponseStatus(HttpStatus.CREATED) public ObservationView observation(@PathVariable Long id,@Valid @RequestBody ObservationInput in) { return service.addObservation(id,in); }
    @PostMapping("/{id}/livrables") @ResponseStatus(HttpStatus.CREATED) public LivrableView livrable(@PathVariable Long id,@Valid @RequestBody LivrableInput in) { return service.addDeliverable(id,in); }
}
