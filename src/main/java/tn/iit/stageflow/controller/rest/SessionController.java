package tn.iit.stageflow.controller.rest;
import tn.iit.stageflow.dto.ApiDtos.AccountView;
import tn.iit.stageflow.service.ActorService;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController @RequestMapping("/api")
public class SessionController {
    private final ActorService actors;
    public SessionController(ActorService actors) { this.actors=actors; }
    @GetMapping("/me") public AccountView me() { return actors.me(); }
    @GetMapping("/csrf") public Map<String,String> csrf(CsrfToken token) { return Map.of("headerName",token.getHeaderName(),"token",token.getToken()); }
}
