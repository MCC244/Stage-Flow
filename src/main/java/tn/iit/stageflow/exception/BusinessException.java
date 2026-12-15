package tn.iit.stageflow.exception;
import org.springframework.http.HttpStatus;
public class BusinessException extends RuntimeException {
    private final HttpStatus status;
    public BusinessException(HttpStatus status,String message) { super(message); this.status=status; }
    public HttpStatus getStatus() { return status; }
    public static BusinessException missing(String m) { return new BusinessException(HttpStatus.NOT_FOUND,m); }
    public static BusinessException invalid(String m) { return new BusinessException(HttpStatus.BAD_REQUEST,m); }
    public static BusinessException conflict(String m) { return new BusinessException(HttpStatus.CONFLICT,m); }
    public static BusinessException forbidden() { return new BusinessException(HttpStatus.FORBIDDEN,"Accès non autorisé."); }
}
