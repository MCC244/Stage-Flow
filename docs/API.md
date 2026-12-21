# Contrat REST / StageFlow

Toutes les routes API utilisent JSON, sauf la connexion standard Spring Security (formulaire URL-encodé). Le navigateur maintient le cookie de session. `GET /api/csrf` retourne `{ "headerName": "X-CSRF-TOKEN", "token": "..." }`. Pour POST/PUT/PATCH/DELETE, transmettre cet en-tête et le cookie ; ne pas désactiver le CSRF. Aucun mot de passe haché n'est renvoyé. Les routes de détail vérifient le rôle et la propriété du stage en service. Avec l’en-tête `Accept: application/json`, `POST /login` répond `200 {"authenticated":true}` ou `401 {"detail":...}` et `POST /logout` répond `204` au lieu de rediriger (utilisé par l’interface React).

| Méthode | Route | Rôle | Corps |
|---|---|---|---|
| GET | `/api/me` | Authentifié | — |
| GET | `/api/csrf` | Public (le jeton change après connexion : le relire) | — |
| GET | `/api/admin/comptes/{role}` | ADMIN | ETUDIANT ou ENSEIGNANT |
| GET | `/api/admin/comptes/{role}/{id}` | ADMIN | — |
| POST | `/api/admin/comptes/{role}` | ADMIN | AccountInput |
| PUT | `/api/admin/comptes/{role}/{id}` | ADMIN | AccountInput |
| DELETE | `/api/admin/comptes/{role}/{id}` | ADMIN | — |
| GET | `/api/admin/entreprises` | ADMIN | — |
| GET | `/api/admin/entreprises/{id}` | ADMIN | — |
| POST | `/api/admin/entreprises` | ADMIN | EntrepriseInput |
| PUT | `/api/admin/entreprises/{id}` | ADMIN | EntrepriseInput |
| DELETE | `/api/admin/entreprises/{id}` | ADMIN | — |
| GET | `/api/admin/statistiques` | ADMIN | — |
| GET | `/api/stages?statut=EN_COURS` | Tous, selon accès | Filtre optionnel |
| GET | `/api/stages/{id}` | Tous, selon accès | — |
| POST | `/api/stages` | ADMIN | StageInput |
| PUT | `/api/stages/{id}` | ADMIN | StageInput |
| PATCH | `/api/stages/{id}/affectation` | ADMIN | AffectationInput |
| PATCH | `/api/stages/{id}/statut` | ADMIN | StatutInput |
| DELETE | `/api/stages/{id}` | ADMIN | — |
| POST | `/api/stages/{id}/progressions` | ETUDIANT propriétaire | ProgressionInput |
| PATCH | `/api/stages/{id}/progressions/{pid}/decision` | ENSEIGNANT affecté | DecisionInput |
| POST | `/api/stages/{id}/reunions` | ENSEIGNANT affecté | ReunionInput |
| PUT | `/api/stages/{id}/reunions/{mid}` | ENSEIGNANT affecté | ReunionInput |
| PATCH | `/api/stages/{id}/reunions/{mid}/statut` | ENSEIGNANT affecté | ReunionDecision |
| DELETE | `/api/stages/{id}/reunions/{mid}` | ENSEIGNANT affecté | — |
| POST | `/api/stages/{id}/observations` | ENSEIGNANT affecté | ObservationInput |
| POST | `/api/stages/{id}/livrables` | ETUDIANT propriétaire | LivrableInput |

## Exemples de corps (adapter les IDs et dates)

```json
{"nom":"Ben Ali","prenom":"Amine","email":"amine@example.com","password":"ChangeMe2026!","matricule":"IIT-001","specialite":"Génie logiciel","actif":true}
```
Pour un enseignant, le matricule est facultatif. Pour une modification, `password: null` conserve le mot de passe existant. Les autres champs représentent la ressource complète.

```json
{"nom":"Entreprise Exemple","secteur":"IT","adresse":"Sfax","email":"contact@example.com","telephone":"+21600000000"}
```
```json
{"sujet":"Application de suivi","description":"Développement web","dateDebut":"2027-01-01","dateFin":"2027-06-30","etudiantId":2,"enseignantId":3,"entrepriseId":1}
```
```json
{"enseignantId":3}
```
```json
{"statut":"EN_COURS"}
```
```json
{"etape":"Conception","description":"Diagrammes terminés","pourcentage":25}
```
```json
{"valide":true,"commentaire":"Conception approuvée"}
```
```json
{"objet":"Point de suivi","dateReunion":"2027-02-01T10:00:00","lieu":"IIT"}
```
```json
{"statut":"REALISEE","compteRendu":"Étapes revues"}
```
```json
{"observation":"Bonne progression","recommandation":"Ajouter les tests"}
```
```json
{"titre":"Rapport V1","description":"Première version","lien":"https://example.com/rapport"}
```

## Réponses et erreurs

200 lecture/mise à jour, 201 création, 204 suppression, 400 validation/format, 401 authentification manquante (requêtes API protégées), 403 accès interdit ou CSRF, 404 ressource absente, 409 conflit métier ou intégrité. Les erreurs des contrôleurs REST utilisent ProblemDetail (RFC 9457) ; les filtres de sécurité peuvent répondre avant le contrôleur avec un corps différent. Le champ `errors` contient les erreurs de validation de champ. Le détail d'un stage contient `stage`, `progressions`, `reunions`, `observations`, `livrables`.
