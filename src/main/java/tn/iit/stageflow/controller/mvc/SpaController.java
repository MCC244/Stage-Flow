package tn.iit.stageflow.controller.mvc;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Serves the CSR application (built from /frontend into static/app). Client-side routes such as
 * /app/stages/12 are forwarded to index.html; files with an extension are served as static resources.
 */
@Controller
public class SpaController {
    @GetMapping({"/app", "/app/", "/app/{a:[^.]*}", "/app/{a}/{b:[^.]*}", "/app/{a}/{b}/{c:[^.]*}"})
    public String app() {
        return "forward:/app/index.html";
    }
}
