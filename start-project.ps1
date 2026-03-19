$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"
$mavenRepo = Join-Path $backendDir ".m2\repository"
$backendJar = Join-Path $backendDir "target\meeting-application-1.0.0.jar"
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$javaExe = "C:\Program Files\Eclipse Adoptium\jdk-17.0.18.8-hotspot\bin\java.exe"

New-Item -ItemType Directory -Force $mavenRepo | Out-Null

if (Test-Path $mysqlExe) {
    & $mysqlExe -uroot -pwesly8143 -e "CREATE DATABASE IF NOT EXISTS meeting_app_db;" | Out-Null
}

if (-not (Test-Path $backendJar)) {
    Push-Location $backendDir
    try {
        & "C:\Program Files\Apache\Maven\apache-maven-3.9.12\bin\mvn.cmd" "-Dmaven.repo.local=$mavenRepo" -DskipTests package
    }
    finally {
        Pop-Location
    }
}

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$($backendDir.Replace("'", "''"))\target'; & '$($javaExe.Replace("'", "''"))' -jar 'meeting-application-1.0.0.jar'"
)

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$($frontendDir.Replace("'", "''"))'; npm run dev"
)
