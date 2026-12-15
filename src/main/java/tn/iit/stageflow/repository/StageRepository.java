package tn.iit.stageflow.repository;
import tn.iit.stageflow.entity.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.*;
public interface StageRepository extends JpaRepository<Stage, Long> {
    List<Stage> findAllByOrderByIdDesc();
    List<Stage> findByEtudiantIdOrderByIdDesc(Long id);
    List<Stage> findByEnseignantIdOrderByIdDesc(Long id);
    boolean existsByEtudiantIdAndStatutIn(Long id, Collection<StageStatus> statuts);
    boolean existsByEtudiantId(Long id);
    boolean existsByEnseignantId(Long id);
    boolean existsByEntrepriseId(Long id);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Stage s where s.id = :id")
    Optional<Stage> findLocked(@Param("id") Long id);
    @Query("select s.statut, count(s) from Stage s group by s.statut")
    List<Object[]> countByStatut();
}
