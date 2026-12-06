<# : Mailcut Scanner-Helfer (Windows) - Batch-Teil
@echo off
title Mailcut Scanner-Helfer - Fenster bitte offen lassen
powershell -NoProfile -ExecutionPolicy Bypass -STA -Command "$env:MCS_SELF='%~f0'; iex ([IO.File]::ReadAllText('%~f0'))"
echo.
pause
exit /b
#>
# ============================================================================
# Mailcut Scanner-Helfer 1.0
# Verbindet einen am PC angeschlossenen Scanner (USB oder Netzwerk, ueber
# Windows-WIA) mit Mailcut Business im Browser.
# - Lauscht NUR auf diesem PC: http://localhost:47321
# - Antwortet NUR der Mailcut-Seite (app.mailcut.de / mailcut.app)
# - Speichert nichts, sendet nichts ins Internet. Die Scans gehen nur an
#   den eigenen Browser; erst die Mailcut-Seite laedt sie wie ein Foto hoch.
# Beenden: dieses Fenster schliessen.
# ============================================================================
$ErrorActionPreference = 'Stop'
$Version = '1.0'
$Port = 47321
$Origins = @('https://app.mailcut.de', 'https://mailcut.app', 'https://www.mailcut.app', 'http://localhost:8090', 'http://127.0.0.1:8090')
$JPEG = '{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}'
$CfgDir = Join-Path $env:APPDATA 'MailcutScanner'
$CfgFile = Join-Path $CfgDir 'config.json'
$Script:Scans = @{}

function Write-Info($t, $c = 'Gray') { Write-Host ("[{0:HH:mm:ss}] {1}" -f (Get-Date), $t) -ForegroundColor $c }

function Get-DefaultFolder {
    $docs = [Environment]::GetFolderPath('MyDocuments')
    foreach ($n in @('Gescannte Dokumente', 'Scanned Documents', 'Taranan Belgeler', 'Scans')) {
        $p = Join-Path $docs $n
        if (Test-Path -LiteralPath $p) { return $p }
    }
    return $docs
}

function Get-Config {
    $c = @{ folder = (Get-DefaultFolder); autostartAsked = $false }
    if (Test-Path -LiteralPath $CfgFile) {
        try {
            $j = Get-Content -LiteralPath $CfgFile -Raw | ConvertFrom-Json
            if ($j.folder -and (Test-Path -LiteralPath $j.folder)) { $c.folder = [string]$j.folder }
            if ($j.autostartAsked) { $c.autostartAsked = $true }
        } catch { }
    }
    return $c
}
function Save-Config($c) {
    if (-not (Test-Path -LiteralPath $CfgDir)) { New-Item -ItemType Directory -Path $CfgDir | Out-Null }
    ($c | ConvertTo-Json) | Set-Content -LiteralPath $CfgFile -Encoding UTF8
}

# ---------------------------------------------------------------- WIA
function Get-Scanners {
    $list = @()
    try {
        $dm = New-Object -ComObject WIA.DeviceManager
        foreach ($d in $dm.DeviceInfos) {
            if ($d.Type -eq 1) {
                $name = 'Scanner'
                try { $name = [string]$d.Properties.Item('Name').Value } catch { }
                $list += [ordered]@{ id = [string]$d.DeviceID; name = $name }
            }
        }
    } catch { Write-Info ("WIA nicht verfuegbar: " + $_.Exception.Message) 'Yellow' }
    return , $list
}

function Set-WiaProp($props, [int]$id, $val) {
    foreach ($p in $props) { if ($p.PropertyID -eq $id) { try { $p.Value = $val } catch { } ; return } }
}

function ConvertTo-Jpeg($img) {
    if ($img.FormatID -eq $JPEG) { return $img }
    $ip = New-Object -ComObject WIA.ImageProcess
    $ip.Filters.Add($ip.FilterInfos.Item('Convert').FilterID)
    $ip.Filters.Item(1).Properties.Item('FormatID').Value = $JPEG
    $ip.Filters.Item(1).Properties.Item('Quality').Value = 85
    return $ip.Apply($img)
}

function Invoke-Scan($id, $source, $color, [int]$dpi, [bool]$dialog) {
    $pages = New-Object System.Collections.ArrayList
    if ($dialog) {
        # Windows-eigener Scan-Dialog (falls der direkte Weg nicht klappt)
        $cd = New-Object -ComObject WIA.CommonDialog
        $intent = if ($color -eq 'gray') { 2 } else { 1 }
        $img = $cd.ShowAcquireImage(1, $intent, 0, $JPEG, $false, $true, $false)
        if ($img) { [void]$pages.Add([byte[]](ConvertTo-Jpeg $img).FileData.BinaryData) }
        return , $pages
    }
    $dm = New-Object -ComObject WIA.DeviceManager
    $info = $null
    foreach ($d in $dm.DeviceInfos) { if ($d.Type -eq 1 -and ($d.DeviceID -eq $id -or -not $id)) { $info = $d; break } }
    if (-not $info) { foreach ($d in $dm.DeviceInfos) { if ($d.Type -eq 1) { $info = $d; break } } }
    if (-not $info) { throw 'noscanner' }
    $dev = $info.Connect()
    $feeder = ($source -eq 'feeder')
    # 3088 = Dokumentenzufuhr (1 Einzug, 2 Flachbett), 3096 = Seiten (0 = alle)
    if ($feeder) { Set-WiaProp $dev.Properties 3088 1; Set-WiaProp $dev.Properties 3096 0 } else { Set-WiaProp $dev.Properties 3088 2 }
    $item = $dev.Items.Item(1)
    # 6146 = Farbe (1) / Graustufen (2); 6147/6148 = Aufloesung
    Set-WiaProp $item.Properties 6146 $(if ($color -eq 'gray') { 2 } else { 1 })
    Set-WiaProp $item.Properties 6147 $dpi
    Set-WiaProp $item.Properties 6148 $dpi
    while ($true) {
        try { $img = $item.Transfer($JPEG) }
        catch {
            # Einzug leer (0x80210003) oder Seitenende: fertig, wenn schon Seiten da sind
            if ($pages.Count -gt 0) { break }
            if ($feeder) { throw 'nopaper' }
            throw
        }
        [void]$pages.Add([byte[]](ConvertTo-Jpeg $img).FileData.BinaryData)
        if (-not $feeder -or $pages.Count -ge 60) { break }
    }
    return , $pages
}

# ---------------------------------------------------------------- HTTP
function Send-Json($ctx, [int]$code, $obj) {
    $b = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Depth 6 -Compress))
    $ctx.Response.StatusCode = $code
    $ctx.Response.ContentType = 'application/json; charset=utf-8'
    $ctx.Response.ContentLength64 = $b.Length
    $ctx.Response.OutputStream.Write($b, 0, $b.Length)
    $ctx.Response.Close()
}
function Send-Bytes($ctx, [byte[]]$b, $type) {
    $ctx.Response.StatusCode = 200
    $ctx.Response.ContentType = $type
    $ctx.Response.ContentLength64 = $b.Length
    $ctx.Response.OutputStream.Write($b, 0, $b.Length)
    $ctx.Response.Close()
}
function Read-Body($ctx) {
    $r = New-Object IO.StreamReader($ctx.Request.InputStream, [Text.Encoding]::UTF8)
    $t = $r.ReadToEnd(); $r.Close()
    if (-not $t) { return @{} }
    return ($t | ConvertFrom-Json)
}
$Types = @{ '.pdf' = 'application/pdf'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.png' = 'image/png' }

function Get-FolderFiles($cfg) {
    $out = @()
    if (Test-Path -LiteralPath $cfg.folder) {
        $out = @(Get-ChildItem -LiteralPath $cfg.folder -File -ErrorAction SilentlyContinue |
            Where-Object { $Types.ContainsKey($_.Extension.ToLower()) -and $_.Length -le 20MB } |
            Sort-Object LastWriteTime -Descending | Select-Object -First 30 |
            ForEach-Object { [ordered]@{ name = $_.Name; size = $_.Length; time = $_.LastWriteTime.ToString('s') } })
    }
    return , $out
}

function Handle($ctx, $cfg) {
    $req = $ctx.Request; $res = $ctx.Response
    $origin = $req.Headers['Origin']
    $allowed = $origin -and ($Origins -contains $origin)
    if ($allowed) {
        $res.Headers['Access-Control-Allow-Origin'] = $origin
        $res.Headers['Vary'] = 'Origin'
        $res.Headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
        $res.Headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Mailcut'
        $res.Headers['Access-Control-Allow-Private-Network'] = 'true'
        $res.Headers['Access-Control-Max-Age'] = '600'
    }
    $path = $req.Url.AbsolutePath
    if ($req.HttpMethod -eq 'OPTIONS') { $res.StatusCode = $(if ($allowed) { 204 } else { 403 }); $res.Close(); return }
    if ($path -eq '/' -and $req.HttpMethod -eq 'GET' -and -not $origin) {
        $b = [Text.Encoding]::UTF8.GetBytes("Mailcut Scanner-Helfer $Version laeuft. Jetzt in Mailcut Business auf 'Scanner' tippen.")
        Send-Bytes $ctx $b 'text/plain; charset=utf-8'; return
    }
    # Schutz: nur die Mailcut-Seite, nur mit eigenem Kopf (andere Seiten koennen keinen Scan ausloesen)
    if (-not $allowed -or $req.Headers['X-Mailcut'] -ne '1') { Send-Json $ctx 403 @{ error = 'forbidden' }; return }

    switch ($path) {
        '/status' {
            Send-Json $ctx 200 ([ordered]@{ ok = $true; version = $Version; scanners = (Get-Scanners); folder = $cfg.folder; files = (Get-FolderFiles $cfg).Count })
        }
        '/scan' {
            if ($req.HttpMethod -ne 'POST') { Send-Json $ctx 405 @{ error = 'method' }; return }
            $b = Read-Body $ctx
            $dpi = 200; if ($b.dpi -in 150, 200, 300) { $dpi = [int]$b.dpi }
            Write-Info ("Scanne ... ({0}, {1}, {2} dpi)" -f $b.source, $b.color, $dpi) 'Cyan'
            try {
                $pages = Invoke-Scan ([string]$b.id) ([string]$b.source) ([string]$b.color) $dpi ([bool]$b.dialog)
            } catch {
                $m = [string]$_.Exception.Message
                if ($_.Exception.Message -match 'nopaper|80210003') { $m = 'nopaper' }
                elseif ($_.Exception.Message -match 'noscanner|80210015') { $m = 'noscanner' }
                elseif ($_.Exception.Message -match '80210006|busy') { $m = 'busy' }
                elseif ($_.Exception.Message -match '80210005|offline') { $m = 'offline' }
                Write-Info ("Fehler: " + $_.Exception.Message) 'Red'
                Send-Json $ctx 500 @{ error = $m }; return
            }
            # Seiten im Speicher halten; der Browser holt sie einzeln ueber /page?id=...
            $Script:Scans = @{}
            $i = 0; $stamp = '{0:yyyyMMdd_HHmmss}' -f (Get-Date)
            $list = @($pages | ForEach-Object { $i++; $id = '{0}_{1}' -f $stamp, $i; $Script:Scans[$id] = $_; [ordered]@{ id = $id; name = ('Scan_' + $id + '.jpg'); mime = 'image/jpeg'; size = $_.Length } })
            Write-Info ("{0} Seite(n) gescannt." -f $list.Count) 'Green'
            Send-Json $ctx 200 @{ pages = $list }
        }
        '/folder' {
            if ($req.HttpMethod -eq 'POST') {
                $b = Read-Body $ctx
                $p = [string]$b.path
                if (-not $p -or -not (Test-Path -LiteralPath $p -PathType Container)) { Send-Json $ctx 400 @{ error = 'nofolder' }; return }
                $cfg.folder = (Resolve-Path -LiteralPath $p).Path; Save-Config $cfg
                Write-Info ("Scan-Ordner: " + $cfg.folder) 'Green'
            }
            Send-Json $ctx 200 ([ordered]@{ folder = $cfg.folder; files = (Get-FolderFiles $cfg) })
        }
        '/page' {
            $id = [string]$req.QueryString['id']
            if (-not $id -or -not $Script:Scans.ContainsKey($id)) { Send-Json $ctx 404 @{ error = 'nopage' }; return }
            Send-Bytes $ctx ([byte[]]$Script:Scans[$id]) 'image/jpeg'
        }
        '/file' {
            $name = [string]$req.QueryString['name']
            if (-not $name -or $name -match '[\\/:*?"<>|]' -or $name -match '\.\.') { Send-Json $ctx 400 @{ error = 'name' }; return }
            $f = Join-Path $cfg.folder $name
            $ext = [IO.Path]::GetExtension($f).ToLower()
            if (-not $Types.ContainsKey($ext) -or -not (Test-Path -LiteralPath $f -PathType Leaf)) { Send-Json $ctx 404 @{ error = 'nofile' }; return }
            Send-Bytes $ctx ([IO.File]::ReadAllBytes($f)) $Types[$ext]
        }
        default { Send-Json $ctx 404 @{ error = 'notfound' } }
    }
}

# ---------------------------------------------------------------- Start
$cfg = Get-Config
Write-Host ''
Write-Host '  Mailcut Scanner-Helfer' -ForegroundColor Yellow
Write-Host '  ----------------------'
Write-Host '  Bitte dieses Fenster offen lassen (Sie koennen es verkleinern).'
Write-Host '  Dann in Mailcut Business: Neuer Brief -> Scanner.'
Write-Host ''
$sc = Get-Scanners
if ($sc.Count) { foreach ($s in $sc) { Write-Info ("Scanner gefunden: " + $s.name) 'Green' } }
else { Write-Info 'Kein Scanner gefunden. Ist er eingeschaltet und in Windows eingerichtet (Einstellungen -> Bluetooth und Geraete -> Drucker und Scanner)?' 'Yellow' }
Write-Info ("Scan-Ordner: " + $cfg.folder)

if (-not $cfg.autostartAsked -and $env:MCS_SELF) {
    $a = Read-Host '  Soll der Helfer automatisch mit Windows starten? (J/N)'
    $cfg.autostartAsked = $true; Save-Config $cfg
    if ($a -match '^[jJyYeE]') {
        $dst = Join-Path $CfgDir 'Mailcut-Scanner.cmd'
        Copy-Item -LiteralPath $env:MCS_SELF -Destination $dst -Force
        $startup = [Environment]::GetFolderPath('Startup')
        $lnk = Join-Path $startup 'Mailcut-Scanner.cmd'
        Set-Content -LiteralPath $lnk -Value ('@start "Mailcut Scanner-Helfer" /min "' + $dst + '"') -Encoding ASCII
        Write-Info 'Autostart eingerichtet. Entfernen: Datei "Mailcut-Scanner.cmd" im Autostart-Ordner loeschen (Win+R, shell:startup).' 'Green'
    }
}

$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
try { $l.Start() } catch {
    Write-Info ("Port $Port ist belegt - laeuft der Helfer schon in einem anderen Fenster?") 'Red'
    return
}
Write-Info ("Bereit auf http://localhost:$Port") 'Green'
while ($l.IsListening) {
    $ctx = $l.GetContext()
    try { Handle $ctx $cfg }
    catch {
        Write-Info ("Fehler: " + $_.Exception.Message) 'Red'
        try { Send-Json $ctx 500 @{ error = 'internal' } } catch { }
    }
}
