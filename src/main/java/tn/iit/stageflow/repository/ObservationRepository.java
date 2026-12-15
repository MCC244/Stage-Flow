package tn.iit.stageflow.repository;
import tn.iit.stageflow.entity.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.*;
public interface ObservationRepository extends JpaRepository<Observation, Long> {
    List<Observation> findByStageIdOrderByIdDesc(Long id);
    boolean existsByAuteurId(Long id);
}
