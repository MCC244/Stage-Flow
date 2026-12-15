package tn.iit.stageflow.controller.mvc;
import tn.iit.stageflow.exception.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.validation.BindException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
@ControllerAdvice(basePackages="tn.iit.stageflow.controller.mvc")
public class WebExceptionHandler {
    @ExceptionHandler(BusinessException.class) public ModelAndView business(BusinessException e) {return page(e.getStatus(),e.getMessage());}
    @ExceptionHandler(BindException.class) public ModelAndView validation(BindException e) {return page(HttpStatus.BAD_REQUEST,"Formulaire invalide : vérifiez les champs.");}
    @ExceptionHandler({DataIntegrityViolationException.class,OptimisticLockingFailureException.class}) public ModelAndView conflict(Exception e) {return page(HttpStatus.CONFLICT,"Conflit de données. Actualisez et réessayez.");}
    private ModelAndView page(HttpStatus status,String message) {var m=new ModelAndView("problem");m.setStatus(status);m.addObject("message",message);return m;}
}
