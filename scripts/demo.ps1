# Smoke test local du profil demo, non destructif. À lancer quand le serveur est démarré.
param([string]$BaseUrl = 'http://localhost:8080')
$ErrorActionPreference = 'Stop'
function Connect-StageFlow($Email, $Password) {
    $page = Invoke-WebRequest "$BaseUrl/login" -SessionVariable session -UseBasicParsing
    $match = [regex]::Match($page.Content, 'name="_csrf"[^>]*value="([^"]+)"')
    if (-not $match.Success) { throw 'Jeton CSRF de connexion introuvable.' }
    Invoke-WebRequest "$BaseUrl/login" -Method Post -WebSession $session -Body @{username=$Email;password=$Password;_csrf=$match.Groups[1].Value} -UseBasicParsing | Out-Null
    $me = Invoke-RestMethod "$BaseUrl/api/me" -WebSession $session
    $csrf = Invoke-RestMethod "$BaseUrl/api/csrf" -WebSession $session
    return @{Session=$session;User=$me;Token=$csrf}
}
$health=Invoke-RestMethod "$BaseUrl/actuator/health"
if ($health.status -ne 'UP') { throw 'Application indisponible.' }
foreach ($account in @(@('admin@stageflow.local','AdminDemo2026!','ADMIN'),@('enseignant@stageflow.local','EnseignantDemo2026!','ENSEIGNANT'),@('etudiant@stageflow.local','EtudiantDemo2026!','ETUDIANT'))) {
    $login=Connect-StageFlow $account[0] $account[1]
    if ($login.User.role -ne $account[2]) { throw 'Rôle inattendu.' }
    $stages=Invoke-RestMethod "$BaseUrl/api/stages" -WebSession $login.Session
    Write-Host "OK $($login.User.role) - $(@($stages).Count) stage(s)"
}
Write-Host 'Smoke test de lecture terminé.'
