package tn.iit.stageflow.exception;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import jakarta.validation.ConstraintViolationException;
import java.util.*;
@RestControllerAdvice(basePackages="tn.iit.stageflow.controller.rest")
public class ApiExceptionHandler {
    private ProblemDetail problem(HttpStatus status,String message) { return ProblemDetail.forStatusAndDetail(status,message); }
    @ExceptionHandler(BusinessException.class) public ProblemDetail business(BusinessException e) { return problem(e.getStatus(),e.getMessage()); }
    @ExceptionHandler(MethodArgumentNotValidException.class) public ProblemDetail validation(MethodArgumentNotValidException e) {
        var p=problem(HttpStatus.BAD_REQUEST,"Vérifiez les champs transmis.");
        Map<String,String> fields=new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f->fields.putIfAbsent(f.getField(),f.getDefaultMessage()));
        p.setProperty("errors",fields); return p;
    }
    @ExceptionHandler({HttpMessageNotReadableException.class,MethodArgumentTypeMismatchException.class,ConstraintViolationException.class})
    public ProblemDetail malformed(Exception e) { return problem(HttpStatus.BAD_REQUEST,"Format ou valeur invalide."); }
    @ExceptionHandler({DataIntegrityViolationException.class,OptimisticLockingFailureException.class})
    public ProblemDetail conflict(Exception e) { return problem(HttpStatus.CONFLICT,"Donnée déjà utilisée ou modifiée. Actualisez et réessayez."); }
}
