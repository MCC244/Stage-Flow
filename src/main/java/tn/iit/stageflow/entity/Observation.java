package tn.iit.stageflow.entity;

import jakarta.persistence.*;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "observations")
public class Observation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Version
    private Long version;
    @Column(nullable = false, updatable = false)
    private Instant creeLe;
    @Column(nullable = false)
    private Instant modifieLe;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(nullable = false)
    private Stage stage;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(nullable = false)
    private Account auteur;
    @Column(nullable = false, length = 4000)
    private String observation;
    @Column(length = 4000)
    private String recommandation;

    @PrePersist
    void beforeInsert() {
        creeLe = Instant.now();
        modifieLe = creeLe;
    }

    @PreUpdate
    void beforeUpdate() {
        modifieLe = Instant.now();
    }

    public Observation() {
    }

    public Long getId() {
        return id;
    }

    public Long getVersion() {
        return version;
    }

    public Instant getCreeLe() {
        return creeLe;
    }

    public Instant getModifieLe() {
        return modifieLe;
    }

    public Stage getStage() {
        return stage;
    }

    public void setStage(Stage stage) {
        this.stage = stage;
    }

    public Account getAuteur() {
        return auteur;
    }

    public void setAuteur(Account auteur) {
        this.auteur = auteur;
    }

    public String getObservation() {
        return observation;
    }

    public void setObservation(String observation) {
        this.observation = observation;
    }

    public String getRecommandation() {
        return recommandation;
    }

    public void setRecommandation(String recommandation) {
        this.recommandation = recommandation;
    }
}
