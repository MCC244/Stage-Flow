# StageFlow — Gestion des stages et du suivi des étudiants

Mini-projet **Framework Spring / Architectures logicielles évoluées**, IIT, 2026–2027. Backend Spring Boot, interface SSR Thymeleaf et interface CSR React (dossier `frontend/`) utilisant les mêmes services métier. Java 17, Maven, Spring Security, Spring Data JPA/Hibernate, MySQL et Docker Compose.

## Démarrage local (Windows / Linux)

Prérequis : JDK 17 ou 21, Maven 3.9+, accès à Maven Central et à nodejs.org lors du premier build (Maven télécharge Node dans `frontend/node` et construit l'interface React ; aucune installation de Node n'est nécessaire). Le profil par défaut `demo` utilise une base H2 persistante dans `data/` ; aucune installation MySQL n'est requise pour ce mode de démonstration.

```sh
java -version
mvn -version
mvn clean verify
mvn spring-boot:run
```

Ouvrir <http://localhost:8080/>. Les comptes de démonstration sont uniquement initialisés dans le profil `demo` :

| Rôle | Email | Mot de passe de démonstration |
| --- | --- | --- |
| Administration | admin@stageflow.local | AdminDemo2026! |
| Encadrant | enseignant@stageflow.local | EnseignantDemo2026! |
| Étudiant | etudiant@stageflow.local | EtudiantDemo2026! |

Le profil démo contient trois étudiants, deux enseignants, trois entreprises et un stage par statut significatif (en cours avec étapes, réunions, observation et livrable ; planifié sans encadrant ; terminé). Les autres comptes démo utilisent le même mot de passe que leur rôle (ex. `yasmine.trabelsi@stageflow.local`, `karim.jaziri@stageflow.local`). Une base `data/` créée par une version précédente n'est pas réinitialisée. Ces identifiants sont publics et ne doivent jamais servir à un déploiement exposé. Pour recommencer avec des données vierges, arrêter le processus puis supprimer **uniquement** le dossier `data/` si son contenu est jetable.

## Docker Compose / MySQL

Avec Docker Desktop démarré, dans PowerShell :

```powershell
Copy-Item .env.example .env
notepad .env
# Remplacer les trois mots de passe d'exemple, puis enregistrer.
docker compose up -d --build
docker compose ps
docker compose logs -f app
```

Sous Linux, remplacer `Copy-Item` par `cp`. Vérifier `http://localhost:8080/actuator/health` (attendu `UP`), puis se connecter avec `APP_ADMIN_EMAIL` et `APP_ADMIN_PASSWORD` configurés dans `.env`. MySQL n'est pas publié sur l'hôte ; l'application est liée à localhost. Le profil MySQL ne crée pas les comptes de démonstration. Créer les utilisateurs et une entreprise via `/app/` ou les pages d'administration SSR, puis un stage. Le volume MySQL persiste après `docker compose down`. `docker compose down -v` détruit les données : uniquement si explicitement voulu.

Alternative MySQL installé localement : créer la base `stageflow` et un utilisateur autorisé, définir `DB_URL`, `DB_USER`, `DB_PASSWORD`, `APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD` dans l'environnement puis `mvn spring-boot:run -Dspring-boot.run.profiles=mysql` (sous PowerShell, entourer l'argument `-D...` de guillemets).

## Interfaces

| URL | Usage |
|---|---|
| `/login` | Authentification par session |
| `/` | Tableau de bord SSR : statistiques (admin), filtre par statut, avancement de chaque stage |
| `/stages/{id}` | Dossier de stage SSR : progression, réunions (planifier, clôturer, supprimer), observations, livrables, décisions, affectation, statut |
| `/stages/nouveau`, `/stages/{id}/modifier` | Création / modification d'un stage (admin, SSR) |
| `/admin/comptes/ETUDIANT`, `/admin/comptes/ENSEIGNANT`, `/admin/entreprises` | Gestion SSR des comptes et des entreprises (admin) |
| `/app/` | Application CSR React : mêmes fonctionnalités, consommées via l'API REST (`/csr` y redirige), avec tableaux de bord par rôle, calendrier des stages, recherche globale (`Ctrl K`) et thème sombre |
| `/swagger-ui.html` | Documentation OpenAPI, après connexion |
| `/v3/api-docs` | Contrat OpenAPI JSON, après connexion |
| `/actuator/health` | État de santé sans détails sensibles |

L'interface CSR (React + Vite, dossier `frontend/`) est construite par `mvn package` dans `target/classes/static/app` et servie par Spring Boot : un seul JAR, une seule origine, session et CSRF partagés avec l'interface SSR. La feuille de style `static/assets/style.css` est commune aux deux interfaces. Pour développer le front avec rechargement à chaud : lancer le backend (`mvn spring-boot:run`), puis `cd frontend && npm install && npm run dev` et ouvrir <http://localhost:5173/app/> (Vite relaie `/api`, `/login` et `/logout` vers le port 8080). Analyse statique du front : `npm run lint` (ESLint, règles React Hooks). Pour un build Maven sans le front : `mvn verify -Dskip.npm -Dskip.installnodenpm`. Pour les mutations via un autre client, récupérer le jeton avec `/api/csrf` après connexion, conserver le cookie de session et transmettre le jeton dans l'en-tête retourné. Swagger documente les routes ; pour les mutations, utiliser un client transmettant le jeton CSRF (interface CSR ou script fourni). Voir [contrat API](docs/API.md) et `scripts/demo.ps1`.

## Architecture

```text
SSR Thymeleaf ─── MVC Controller ──┐
                                  ├── Services ── Repositories ── JPA/Hibernate ── MySQL/H2
CSR React ─────── REST Controller ─┘       │
                                         DTO / Mapper / règles métier
```

Les dépendances sont injectées par constructeur. Les entités ne sont jamais sérialisées directement et les mots de passe sont hachés par BCrypt. Les services contrôlent les droits et le propriétaire de chaque stage indépendamment du client. Les opérations d'écriture sont transactionnelles ; un verrou pessimiste sur le stage sérialise les actions concurrentes de suivi. Un verrou sur l'étudiant protège la création de stages actifs concurrents. `@Version` protège les mises à jour concurrentes d'entités. Les relations sont modélisées avec `@ManyToOne` et `@OneToMany` ; les requêtes dérivées et JPQL illustrent le cours de persistance.

## Règles métier retenues

- Un étudiant peut conserver plusieurs stages historiques mais seulement un stage actif (planifié ou en cours). Le matricule étudiant et l'email sont uniques.
- Un stage démarre avec un étudiant et un encadrant actifs. Les dates sont cohérentes. L'administrateur affecte ou réaffecte l'encadrant tant que le stage est ouvert.
- Une seule déclaration en attente par stage ; le pourcentage proposé dépasse le pourcentage validé. Une décision ne peut être répétée ; le refus nécessite un motif et permet une nouvelle déclaration.
- La clôture d'un stage exige 100 % validés. Les étapes sont des déclarations nommées par l'étudiant, pas un calendrier fixe imposé. Les livrables sont des descriptions et liens HTTP(S), pas des fichiers téléversés.
- Les réunions sont modifiables/supprimables tant qu'elles sont planifiées ; une réunion réalisée nécessite un compte rendu. La date doit se trouver dans la période du stage.
- Les suppressions sont protégées lorsqu'une donnée est liée à un historique. Les comptes référencés peuvent être désactivés.

## Tests et contrôle qualité

```sh
mvn clean verify
```

Dix scénarios JUnit/MockMvc utilisent une base H2 isolée et vérifient les accès, le CSRF, les validations, les transitions, les décisions, les liens de livrables, l'administration, les vues SSR et la connexion. Le pipeline GitHub Actions lance Maven et un smoke test Docker/MySQL. Les sources ont passé une analyse syntaxique Java 17 (JavacTask.parse), `node --check`, le parsing du POM et des fichiers YAML. **Le build Maven, les tests Spring et Docker n'ont pas été exécutés dans l'environnement de création (Maven/Docker absents et accès Maven Central indisponible).** Ne pas déclarer ces tests réussis avant une exécution effective. L'autoconfiguration Hibernate `update` est un choix pédagogique ; une mise en production demanderait des migrations versionnées et des tests MySQL plus étendus.

## Git et collaboration réelle

Ce projet est livré avec un historique Git local. Aucun compte de coéquipier ni Pull Request n'est inventé. Créer un dépôt GitHub **privé et vide**, inviter les deux autres membres, puis depuis le dépôt local :

```sh
git remote add origin https://github.com/VOTRE-COMPTE/stageflow.git
git push -u origin main
```

Les membres créent leurs branches depuis `main`, réalisent leurs modifications effectives, puis ouvrent des Pull Requests. Voir [workflow collaboratif](docs/COLLABORATION.md) pour la répartition demandée par l'enseignant. Le rapport de travail et le scénario vidéo sont dans `docs/`. Compléter les noms, les PR réellement effectuées et les résultats vérifiés avant remise.
