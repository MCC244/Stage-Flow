package tn.iit.stageflow.repository;
import tn.iit.stageflow.entity.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.*;
public interface ProgressionRepository extends JpaRepository<Progression, Long> {
    List<Progression> findByStageIdOrderByIdDesc(Long id);
    boolean existsByStageIdAndStatut(Long id, ProgressStatus statut);
    boolean existsByValideParId(Long id);
    long countByStatut(ProgressStatus statut);
}
