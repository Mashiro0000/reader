# Builds both apps with a NEW version number and copies them to .\share\ for sending to friends.
# Run from this folder:  .\build-apps.ps1
# Each step's exit code is checked below; "Continue" keeps tools' warning text (stderr) from stopping the script.
$ErrorActionPreference = "Continue"
$tools = Join-Path $PSScriptRoot ".tools"          # Java 21, Gradle and electron-builder caches
$env:JAVA_HOME = (Get-ChildItem (Join-Path $tools "jdk21") -Directory | Select-Object -First 1).FullName  # Java 21 for Gradle
$env:GRADLE_USER_HOME = Join-Path $tools "gradle-home"
$env:TEMP = Join-Path $tools "tmp"; $env:TMP = $env:TEMP                   # same drive as the project (avoids copy errors)
$env:ELECTRON_BUILDER_CACHE = Join-Path $tools "eb-cache"
Set-Location $PSScriptRoot

# 1. New version every build (0.1.1 -> 0.1.2). Android and Windows both read it from package.json.
npm version patch --no-git-tag-version | Out-Null; if ($LASTEXITCODE) { throw "version bump failed" }
$version = (Get-Content package.json | ConvertFrom-Json).version
Write-Host "Building version $version"

# 2. The Android voice engine library (52 MB, not kept in git).
$aar = "android\app\libs\sherpa-onnx-1.13.8.aar"
if (-not (Test-Path $aar)) {
  New-Item -ItemType Directory -Force (Split-Path $aar) | Out-Null
  Get-ChildItem (Split-Path $aar) -Filter "sherpa-onnx-*.aar" | Remove-Item -Force   # old engine versions
  Invoke-WebRequest "https://github.com/k2-fsa/sherpa-onnx/releases/download/v1.13.8/sherpa-onnx-1.13.8.aar" -OutFile $aar
}

# 3. Web build, then the Windows installer.
npm run build;                   if ($LASTEXITCODE) { throw "web build failed" }
# The bundler adds its own 22 MB copy of the voice runtime; the app loads the one in out/ort, so drop the copy.
Get-ChildItem "out\_next\static\media" -Filter "ort-wasm*.wasm" | Remove-Item -Force
npx electron-builder --win nsis; if ($LASTEXITCODE) { throw "Windows build failed" }

# 4. Android: copy the web build in, then drop the desktop-only voice engine (phones use the native one):
#    its runtime (public/ort plus the bundler's own copy, ~22 MB each) and the voice worker's code.
npx cap sync android;            if ($LASTEXITCODE) { throw "Capacitor sync failed" }
$assets = "android\app\src\main\assets\public"
Remove-Item -Recurse -Force "$assets\ort" -ErrorAction SilentlyContinue
Get-ChildItem "$assets\_next\static\media" -Include "ort-wasm*", "ort.bundle*", "kokoro.worker*" -Recurse | Remove-Item -Force
Get-ChildItem "$assets\_next\static\chunks" -Filter *.js | Where-Object { Select-String -Path $_.FullName -SimpleMatch "Kokoro-82M-v1.0-ONNX" -Quiet } | Remove-Item -Force
Push-Location android
.\gradlew.bat assembleRelease --no-daemon -q; if ($LASTEXITCODE) { Pop-Location; throw "Android build failed" }
Pop-Location

# 5. Share folder: only the newest version of each app, so nobody installs an old one by mistake.
$share = Join-Path $PSScriptRoot "share"
New-Item -ItemType Directory -Force $share | Out-Null
Get-ChildItem $share -Filter "Reader-*" | Remove-Item -Force
Copy-Item "dist\Reader-Setup-$version.exe" $share -Force
Copy-Item "android\app\build\outputs\apk\release\app-release.apk" (Join-Path $share "Reader-$version.apk") -Force
Get-ChildItem $share -Filter "Reader-*" | ForEach-Object { "{0}  {1:N1} MB" -f $_.Name, ($_.Length / 1MB) }
Write-Host "Done. Version $version is in $share"
