package tn.iit.stageflow.entity;
import jakarta.persistence.*;
import java.time.*;
import java.util.*;
@Entity
@Table(name="stages")
public class Stage {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @Version
    private Long version;
    @Column(nullable=false,updatable=false)
    private Instant creeLe;
    @Column(nullable=false)
    private Instant modifieLe;
    @Column(nullable=false,length=200)
    private String sujet;
    @Column(nullable=false,length=4000)
    private String description;
    @Column(nullable=false)
    private LocalDate dateDebut;
    @Column(nullable=false)
    private LocalDate dateFin;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20)
    private StageStatus statut = StageStatus.PLANIFIE;
    @Column(nullable=false)
    private int avancementValide = 0;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="etudiant_id",nullable=false)
    private Account etudiant;
    @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="enseignant_id")
    private Account enseignant;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="entreprise_id",nullable=false)
    private Entreprise entreprise;
    @OneToMany(mappedBy="stage",fetch=FetchType.LAZY)
    private List<Progression> progressions = new ArrayList<>();
    @OneToMany(mappedBy="stage",fetch=FetchType.LAZY)
    private List<Reunion> reunions = new ArrayList<>();
    @OneToMany(mappedBy="stage",fetch=FetchType.LAZY)
    private List<Observation> observations = new ArrayList<>();
    @OneToMany(mappedBy="stage",fetch=FetchType.LAZY)
    private List<Livrable> livrables = new ArrayList<>();
    @PrePersist void beforeInsert() { creeLe = Instant.now(); modifieLe = creeLe; }
    @PreUpdate void beforeUpdate() { modifieLe = Instant.now(); }
    public Stage() {}
    public Long getId() { return id; }
    public Long getVersion() { return version; }
    public Instant getCreeLe() { return creeLe; }
    public Instant getModifieLe() { return modifieLe; }
    public String getSujet() { return sujet; }
    public void setSujet(String sujet) { this.sujet = sujet; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDate getDateDebut() { return dateDebut; }
    public void setDateDebut(LocalDate dateDebut) { this.dateDebut = dateDebut; }
    public LocalDate getDateFin() { return dateFin; }
    public void setDateFin(LocalDate dateFin) { this.dateFin = dateFin; }
    public StageStatus getStatut() { return statut; }
    public void setStatut(StageStatus statut) { this.statut = statut; }
    public int getAvancementValide() { return avancementValide; }
    public void setAvancementValide(int avancementValide) { this.avancementValide = avancementValide; }
    public Account getEtudiant() { return etudiant; }
    public void setEtudiant(Account etudiant) { this.etudiant = etudiant; }
    public Account getEnseignant() { return enseignant; }
    public void setEnseignant(Account enseignant) { this.enseignant = enseignant; }
    public Entreprise getEntreprise() { return entreprise; }
    public void setEntreprise(Entreprise entreprise) { this.entreprise = entreprise; }
    public List<Progression> getProgressions() { return progressions; }
    public List<Reunion> getReunions() { return reunions; }
    public List<Observation> getObservations() { return observations; }
    public List<Livrable> getLivrables() { return livrables; }
}
