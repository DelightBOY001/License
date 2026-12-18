param([string]$KeyPath = "$env:USERPROFILE/Desktop/owner/private/issuer.pk8")
$ErrorActionPreference = 'Stop'
$encoded = [Convert]::ToBase64String([IO.File]::ReadAllBytes($KeyPath))
Set-Clipboard -Value $encoded
Write-Host "Signing key copied. Paste it into the private Vercel environment variable KARAN_PRIVATE_KEY_BASE64."
Write-Host "Clear your clipboard after saving it. Do not paste this key into chat or source files."
