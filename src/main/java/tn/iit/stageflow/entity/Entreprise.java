package tn.iit.stageflow.entity;

import jakarta.persistence.*;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "entreprises")
public class Entreprise {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Version
    private Long version;
    @Column(nullable = false, updatable = false)
    private Instant creeLe;
    @Column(nullable = false)
    private Instant modifieLe;
    @Column(nullable = false, unique = true, length = 150)
    private String nom;
    @Column(nullable = false, length = 120)
    private String secteur;
    @Column(nullable = false, length = 250)
    private String adresse;
    @Column(length = 254)
    private String email;
    @Column(length = 40)
    private String telephone;

    @PrePersist
    void beforeInsert() {
        creeLe = Instant.now();
        modifieLe = creeLe;
    }

    @PreUpdate
    void beforeUpdate() {
        modifieLe = Instant.now();
    }

    public Entreprise() {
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

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getSecteur() {
        return secteur;
    }

    public void setSecteur(String secteur) {
        this.secteur = secteur;
    }

    public String getAdresse() {
        return adresse;
    }

    public void setAdresse(String adresse) {
        this.adresse = adresse;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getTelephone() {
        return telephone;
    }

    public void setTelephone(String telephone) {
        this.telephone = telephone;
    }
}
