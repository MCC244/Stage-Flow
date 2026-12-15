package tn.iit.stageflow.service;
import tn.iit.stageflow.entity.*;
import tn.iit.stageflow.repository.AccountRepository;
import tn.iit.stageflow.exception.BusinessException;
import tn.iit.stageflow.dto.ApiDtos.AccountView;
import tn.iit.stageflow.mapper.ApiMapper;
import org.springframework.stereotype.Service;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
@Service
public class ActorService {
    private final AccountRepository accounts;
    public ActorService(AccountRepository accounts) { this.accounts=accounts; }
    @Transactional(readOnly=true)
    public Account current() {
        var auth=SecurityContextHolder.getContext().getAuthentication();
        if(auth==null || !auth.isAuthenticated()) throw BusinessException.forbidden();
        return accounts.findByEmailIgnoreCase(auth.getName()).filter(Account::getActif).orElseThrow(BusinessException::forbidden);
    }
    public Account require(Role role) { var a=current(); if(a.getRole()!=role) throw BusinessException.forbidden(); return a; }
    public AccountView me() { return ApiMapper.account(current()); }
    public void checkRead(Stage stage,Account actor) {
        if(actor.getRole()==Role.ADMIN) return;
        if(actor.getRole()==Role.ETUDIANT && stage.getEtudiant().getId().equals(actor.getId())) return;
        if(actor.getRole()==Role.ENSEIGNANT && stage.getEnseignant()!=null && stage.getEnseignant().getId().equals(actor.getId())) return;
        throw BusinessException.forbidden();
    }
}
