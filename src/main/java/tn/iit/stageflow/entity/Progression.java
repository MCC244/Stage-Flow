package tn.iit.stageflow.entity;
import jakarta.persistence.*;
import java.time.*;
import java.util.*;
@Entity
@Table(name="progressions")
public class Progression {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @Version
    private Long version;
    @Column(nullable=false,updatable=false)
    private Instant creeLe;
    @Column(nullable=false)
    private Instant modifieLe;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(nullable=false)
    private Stage stage;
    @Column(nullable=false,length=150)
    private String etape;
    @Column(nullable=false,length=4000)
    private String description;
    @Column(nullable=false)
    private int pourcentage;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20)
    private ProgressStatus statut = ProgressStatus.EN_ATTENTE;
    @Column(length=2000)
    private String commentaireValidation;
    @Column
    private Instant dateDecision;
    @ManyToOne(fetch=FetchType.LAZY)
    private Account validePar;
    @PrePersist void beforeInsert() { creeLe = Instant.now(); modifieLe = creeLe; }
    @PreUpdate void beforeUpdate() { modifieLe = Instant.now(); }
    public Progression() {}
    public Long getId() { return id; }
    public Long getVersion() { return version; }
    public Instant getCreeLe() { return creeLe; }
    public Instant getModifieLe() { return modifieLe; }
    public Stage getStage() { return stage; }
    public void setStage(Stage stage) { this.stage = stage; }
    public String getEtape() { return etape; }
    public void setEtape(String etape) { this.etape = etape; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public int getPourcentage() { return pourcentage; }
    public void setPourcentage(int pourcentage) { this.pourcentage = pourcentage; }
    public ProgressStatus getStatut() { return statut; }
    public void setStatut(ProgressStatus statut) { this.statut = statut; }
    public String getCommentaireValidation() { return commentaireValidation; }
    public void setCommentaireValidation(String commentaireValidation) { this.commentaireValidation = commentaireValidation; }
    public Instant getDateDecision() { return dateDecision; }
    public void setDateDecision(Instant dateDecision) { this.dateDecision = dateDecision; }
    public Account getValidePar() { return validePar; }
    public void setValidePar(Account validePar) { this.validePar = validePar; }
}
