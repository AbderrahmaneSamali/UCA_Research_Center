# Installe ou met à jour le portail (Windows, Docker Desktop).
#   .\setup.ps1          installation, ou mise à jour après un changement de code
#   .\setup.ps1 -Local   essai sur cet ordinateur, sans remplir .env d’abord
# Le script peut être relancé autant de fois que nécessaire : il conserve .env,
# la base de données et les fichiers déposés.
param([switch]$Local)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

function Write-Etape([string]$texte) { Write-Host "`n> $texte" -ForegroundColor Cyan }

# Valeur d'une variable de .env (sans les guillemets).
function Read-EnvValue([string]$nom) {
    $ligne = Get-Content -LiteralPath '.env' -Encoding UTF8 | Where-Object { $_ -match "^$nom=" } | Select-Object -Last 1
    if (-not $ligne) { return '' }
    return ($ligne -replace "^$nom=", '').Trim('"', "'")
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker Desktop n''est pas installé : https://docs.docker.com/desktop/' }
docker info *> $null
if ($LASTEXITCODE -ne 0) { throw 'Docker ne répond pas. Démarrez Docker Desktop puis relancez le script.' }

$nouvelleInstallation = $false
if (!(Test-Path -LiteralPath '.env')) {
    Write-Etape 'Création de .env et de ses secrets'
    if (!(Test-Path -LiteralPath '.env.example')) { throw '.env.example est introuvable.' }
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytes = [byte[]]::new(32)
        $generator.GetBytes($bytes); $appKey = [Convert]::ToBase64String($bytes)
        $generator.GetBytes($bytes); $dbPassword = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
        $generator.GetBytes($bytes); $adminPassword = 'Uca-9' + [BitConverter]::ToString($bytes, 0, 12).Replace('-', '').ToLowerInvariant()
    } finally {
        $generator.Dispose()
    }
    $contenu = Get-Content -LiteralPath '.env.example' -Encoding UTF8 | ForEach-Object {
        if ($_ -match '^UCA_APP_KEY=') { "UCA_APP_KEY=base64:$appKey" }
        elseif ($_ -match '^UCA_DB_PASSWORD=') { "UCA_DB_PASSWORD=$dbPassword" }
        elseif ($_ -match '^UCA_ADMIN_PASSWORD=') { "UCA_ADMIN_PASSWORD=$adminPassword" }
        else { $_ }
    }
    # UTF-8 without BOM, so Docker Compose reads the first line correctly.
    [System.IO.File]::WriteAllLines((Join-Path $PSScriptRoot '.env'), [string[]]$contenu, [System.Text.UTF8Encoding]::new($false))
    $nouvelleInstallation = $true
    if (-not $Local) {
        Write-Host "`n.env est prêt. Ouvrez-le (notepad .env) et remplissez les sections 1 à 4" -ForegroundColor Green
        Write-Host '(adresse publique, e-mails, administrateur), puis relancez .\setup.ps1.'
        Write-Host 'Pour un simple essai sur cet ordinateur : .\setup.ps1 -Local'
        exit 0
    }
}

$profils = Read-EnvValue 'COMPOSE_PROFILES'
if ($profils -match 'https' -and -not (Read-EnvValue 'UCA_PUBLIC_URL')) {
    throw 'Le HTTPS automatique est activé (COMPOSE_PROFILES=https) : indiquez UCA_PUBLIC_URL dans .env, par exemple https://centres.uca.ac.ma'
}

Write-Etape 'Construction et démarrage (quelques minutes la première fois)'
docker compose up -d --build --wait --remove-orphans
if ($LASTEXITCODE -ne 0) { throw 'Le démarrage a échoué. Détails : docker compose logs portal' }

Write-Etape 'Compte administrateur'
docker compose exec -T portal php artisan db:seed --class=AdminSeeder --force
if ($LASTEXITCODE -ne 0) { throw 'La création du compte administrateur a échoué.' }

# Only into an empty portal: an update never touches the centres, annonces
# and accounts already in service.
Write-Etape 'Centres thématiques et comptes des coordonnateurs (installation seulement, aucun e-mail envoyé)'
docker compose exec -T portal php artisan centres:importer
if ($LASTEXITCODE -ne 0) { throw 'Le chargement des centres a échoué.' }

Write-Etape 'Vérification de la configuration'
docker compose exec -T portal php artisan centres:verifier

$adresse = Read-EnvValue 'UCA_PUBLIC_URL'
if (-not $adresse) {
    $port = $env:UCA_PORT
    if (-not $port) { $port = Read-EnvValue 'UCA_PORT' }
    if (-not $port) { $port = '3200' }
    $adresse = "http://127.0.0.1:$port"
}
$email = Read-EnvValue 'UCA_ADMIN_EMAIL'
if (-not $email) { $email = 'admin.demo@uca.ac.ma' }

Write-Host "`nPortail en service : $adresse" -ForegroundColor Green
Write-Host "  Administration : $adresse/admin"
Write-Host "  Administrateur : $email"
if ($nouvelleInstallation) {
    Write-Host "  Mot de passe initial : $(Read-EnvValue 'UCA_ADMIN_PASSWORD')   (à changer depuis « Mon compte »)"
} else {
    Write-Host '  Mot de passe initial : valeur UCA_ADMIN_PASSWORD de .env, s''il n''a pas été changé depuis.'
}
