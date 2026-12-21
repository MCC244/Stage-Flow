package tn.iit.stageflow.entity;

public enum StageStatus {
    PLANIFIE("Planifié"), EN_COURS("En cours"), TERMINE("Terminé"), ANNULE("Annulé");

    private final String libelle;

    StageStatus(String libelle) { this.libelle = libelle; }

    public String getLibelle() { return libelle; }

    public boolean isOuvert() { return this == PLANIFIE || this == EN_COURS; }
}
