package tn.iit.stageflow.repository;
import tn.iit.stageflow.entity.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.*;
public interface ReunionRepository extends JpaRepository<Reunion, Long> {
    List<Reunion> findByStageIdOrderByDateReunionDesc(Long id);
}
