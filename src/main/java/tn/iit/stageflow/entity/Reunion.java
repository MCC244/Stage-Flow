package tn.iit.stageflow.entity;
import jakarta.persistence.*;
import java.time.*;
import java.util.*;
@Entity
@Table(name="reunions")
public class Reunion {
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
    private String objet;
    @Column(nullable=false)
    private LocalDateTime dateReunion;
    @Column(nullable=false,length=250)
    private String lieu;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20)
    private MeetingStatus statut = MeetingStatus.PLANIFIEE;
    @Column(length=4000)
    private String compteRendu;
    @PrePersist void beforeInsert() { creeLe = Instant.now(); modifieLe = creeLe; }
    @PreUpdate void beforeUpdate() { modifieLe = Instant.now(); }
    public Reunion() {}
    public Long getId() { return id; }
    public Long getVersion() { return version; }
    public Instant getCreeLe() { return creeLe; }
    public Instant getModifieLe() { return modifieLe; }
    public Stage getStage() { return stage; }
    public void setStage(Stage stage) { this.stage = stage; }
    public String getObjet() { return objet; }
    public void setObjet(String objet) { this.objet = objet; }
    public LocalDateTime getDateReunion() { return dateReunion; }
    public void setDateReunion(LocalDateTime dateReunion) { this.dateReunion = dateReunion; }
    public String getLieu() { return lieu; }
    public void setLieu(String lieu) { this.lieu = lieu; }
    public MeetingStatus getStatut() { return statut; }
    public void setStatut(MeetingStatus statut) { this.statut = statut; }
    public String getCompteRendu() { return compteRendu; }
    public void setCompteRendu(String compteRendu) { this.compteRendu = compteRendu; }
}
