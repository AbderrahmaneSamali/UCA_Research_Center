param([switch]$Demo)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

if (!(Test-Path -LiteralPath '.env')) {
    $bytes = [byte[]]::new(32)
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $generator.GetBytes($bytes)
        $appKey = [Convert]::ToBase64String($bytes)
        $generator.GetBytes($bytes)
        $dbPassword = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
        $generator.GetBytes($bytes)
        $adminPassword = 'Uca!9a' + [BitConverter]::ToString($bytes, 0, 12).Replace('-', '').ToLowerInvariant()
    } finally {
        $generator.Dispose()
    }
    @(
        "UCA_APP_KEY=base64:$appKey"
        "UCA_DB_PASSWORD=$dbPassword"
        "UCA_ADMIN_PASSWORD=$adminPassword"
    ) | Set-Content -LiteralPath '.env' -Encoding ascii
}

docker compose up -d --build --wait
if ($LASTEXITCODE -ne 0) { throw 'Le démarrage du portail a échoué.' }

docker compose exec -T portal php artisan db:seed --class=AdminSeeder --force
if ($LASTEXITCODE -ne 0) { throw 'La création du compte administrateur a échoué.' }

if ($Demo) {
    docker compose exec -T portal php artisan db:seed --class=CentresDemoSeeder --force
    if ($LASTEXITCODE -ne 0) { throw 'Le chargement des données de démonstration a échoué.' }
}
