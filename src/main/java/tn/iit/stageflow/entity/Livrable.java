package tn.iit.stageflow.entity;

import jakarta.persistence.*;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "livrables")
public class Livrable {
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
    @Column(nullable = false, length = 150)
    private String titre;
    @Column(nullable = false, length = 4000)
    private String description;
    @Column(length = 2048)
    private String lien;

    @PrePersist
    void beforeInsert() {
        creeLe = Instant.now();
        modifieLe = creeLe;
    }

    @PreUpdate
    void beforeUpdate() {
        modifieLe = Instant.now();
    }

    public Livrable() {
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

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getLien() {
        return lien;
    }

    public void setLien(String lien) {
        this.lien = lien;
    }
}
