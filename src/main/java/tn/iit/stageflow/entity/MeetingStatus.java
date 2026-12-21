package tn.iit.stageflow.entity;

public enum MeetingStatus {
    PLANIFIEE("Planifiée"), REALISEE("Réalisée"), ANNULEE("Annulée");

    private final String libelle;

    MeetingStatus(String libelle) { this.libelle = libelle; }

    public String getLibelle() { return libelle; }
}
