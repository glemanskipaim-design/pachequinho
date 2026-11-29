# Gera os áudios do Guia com a voz "Microsoft Daniel" (pt-BR, Windows) e um efeito para soar estranho.
# Uso: npm run vozes   (exporta as falas e gera só os MP3 que mudaram)
# Requisitos: Windows 10/11 com a voz Daniel (Configurações > Hora e idioma > Fala) e ffmpeg no PATH.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$pasta = Join-Path $raiz 'audio'
$falas = Get-Content (Join-Path $pasta 'falas.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$manifestoArq = Join-Path $pasta 'manifest.json'
$manifesto = @{}
if (Test-Path $manifestoArq) {
  (Get-Content $manifestoArq -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $manifesto[$_.Name] = $_.Value }
}

$ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
if (-not $ffmpeg) { throw 'ffmpeg não encontrado no PATH (winget install Gyan.FFmpeg).' }

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Aguardar($op, [Type]$tipo) { $t = $asTask.MakeGenericMethod($tipo).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }

$sint = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voz = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*Daniel*' } | Select-Object -First 1
if (-not $voz) { $voz = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -eq 'pt-BR' } | Select-Object -First 1 }
if (-not $voz) { throw 'Nenhuma voz pt-BR instalada no Windows.' }
$sint.Voice = $voz
Write-Host "Voz: $($voz.DisplayName)"

# Efeito "voz estranha": eco curto duplo, flanger lento e um leve abafado. Saída mono 48 kbps.
$filtro = 'aecho=0.8:0.55:38|74:0.32|0.16,flanger=delay=1.5:depth=2:speed=0.25:regen=-20,lowpass=f=6500,volume=1.6'
$temp = Join-Path ([IO.Path]::GetTempPath()) 'pachequinho-voz.wav'
$gerados = 0
foreach ($f in $falas) {
  $saida = Join-Path $pasta "$($f.id).mp3"
  if ($manifesto.ContainsKey($f.id) -and $manifesto[$f.id] -eq $f.hash -and (Test-Path $saida)) { continue }
  $texto = [Security.SecurityElement]::Escape($f.texto)
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='pt-BR'><prosody pitch='-35%' rate='88%'>$texto</prosody></speak>"
  $stream = Aguardar ($sint.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $leitor = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $n = Aguardar ($leitor.LoadAsync([uint32]$stream.Size)) ([uint32])
  $bytes = New-Object byte[] $n
  $leitor.ReadBytes($bytes)
  [IO.File]::WriteAllBytes($temp, $bytes)
  & $ffmpeg -hide_banner -loglevel error -y -i $temp -af $filtro -ac 1 -ar 22050 -b:a 48k $saida
  if ($LASTEXITCODE -ne 0) { throw "ffmpeg falhou em $($f.id)" }
  $manifesto[$f.id] = $f.hash
  $gerados++
}
Remove-Item $temp -ErrorAction SilentlyContinue
# Remove do manifesto o que não existe mais nas falas.
$ids = @($falas | ForEach-Object { $_.id })
foreach ($k in @($manifesto.Keys)) { if ($ids -notcontains $k) { $manifesto.Remove($k) } }
$json = ($manifesto.GetEnumerator() | Sort-Object Name | ForEach-Object { "  `"$($_.Name)`": `"$($_.Value)`"" }) -join ",`n"
[IO.File]::WriteAllText($manifestoArq, "{`n$json`n}`n", (New-Object Text.UTF8Encoding $false))
Write-Host "$gerados áudio(s) gerado(s); $($manifesto.Count) no total."
