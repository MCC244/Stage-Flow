package tn.iit.stageflow.entity;

public enum ProgressStatus {
    EN_ATTENTE("En attente"), VALIDE("Validée"), REFUSE("Refusée");

    private final String libelle;

    ProgressStatus(String libelle) { this.libelle = libelle; }

    public String getLibelle() { return libelle; }
}
