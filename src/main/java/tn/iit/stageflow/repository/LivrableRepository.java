package tn.iit.stageflow.repository;
import tn.iit.stageflow.entity.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.*;
public interface LivrableRepository extends JpaRepository<Livrable, Long> {
    List<Livrable> findByStageIdOrderByIdDesc(Long id);
}
