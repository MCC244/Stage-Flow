package tn.iit.stageflow.entity;

public enum Role {
    ADMIN("Administration"), ENSEIGNANT("Enseignant"), ETUDIANT("Étudiant");

    private final String libelle;

    Role(String libelle) { this.libelle = libelle; }

    public String getLibelle() { return libelle; }
}
