package tn.iit.stageflow.controller.mvc;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.propertyeditors.StringTrimmerEditor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.validation.BindException;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.web.servlet.support.RequestContextUtils;
import tn.iit.stageflow.exception.BusinessException;

import java.net.URI;

/**
 * Errors raised by server-rendered pages. A failed form submission goes back to the page that sent it with
 * the message in a flash attribute; a failed page load renders the "problem" view.
 */
@ControllerAdvice(basePackages = "tn.iit.stageflow.controller.mvc")
public class WebExceptionHandler {

    /** Empty form fields are bound as null so optional fields (password, phone...) behave like the REST API. */
    @InitBinder
    public void trimStrings(WebDataBinder binder) {
        binder.registerCustomEditor(String.class, new StringTrimmerEditor(true));
    }

    @ExceptionHandler(BusinessException.class)
    public ModelAndView business(BusinessException e, HttpServletRequest request) {
        return answer(request, e.getStatus(), e.getMessage());
    }

    @ExceptionHandler(BindException.class)
    public ModelAndView validation(BindException e, HttpServletRequest request) {
        var field = e.getFieldError();
        var message = field == null ? "Formulaire invalide : vérifiez les champs."
                : "Champ « " + field.getField() + " » invalide : " + field.getDefaultMessage() + ".";
        return answer(request, HttpStatus.BAD_REQUEST, message);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ModelAndView badPath(MethodArgumentTypeMismatchException e, HttpServletRequest request) {
        return page(HttpStatus.NOT_FOUND, "Page introuvable.");
    }

    @ExceptionHandler({DataIntegrityViolationException.class, OptimisticLockingFailureException.class})
    public ModelAndView conflict(Exception e, HttpServletRequest request) {
        return answer(request, HttpStatus.CONFLICT, "Conflit de données : actualisez la page et réessayez.");
    }

    private ModelAndView answer(HttpServletRequest request, HttpStatus status, String message) {
        String back = "POST".equalsIgnoreCase(request.getMethod()) ? localReferer(request) : null;
        if (back == null) return page(status, message);
        RequestContextUtils.getOutputFlashMap(request).put("error", message);
        return new ModelAndView("redirect:" + back);
    }

    /** Only the path and query of the Referer are reused, so the redirect always stays on this application. */
    private static String localReferer(HttpServletRequest request) {
        String referer = request.getHeader("Referer");
        if (referer == null) return null;
        try {
            URI uri = URI.create(referer);
            String path = uri.getRawPath();
            if (path == null || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/login")) return null;
            return uri.getRawQuery() == null ? path : path + "?" + uri.getRawQuery();
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static ModelAndView page(HttpStatus status, String message) {
        var m = new ModelAndView("problem");
        m.setStatus(status);
        m.addObject("message", message);
        m.addObject("status", status.value());
        return m;
    }
}
