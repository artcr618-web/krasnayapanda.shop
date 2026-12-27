# Склад — трей-запуск модуля «Красная Панда»
# Сервер работает скрыто (без окна), значок живёт в трее у часов.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$root = $PSScriptRoot
if (-not $root) { $root = Split-Path -Parent $MyInvocation.MyCommand.Path }
$moduleDir = $root
$serverJs = Join-Path $moduleDir 'server.js'
$iconPath = Join-Path $root 'assets\schetiks.ico'
$healthUrl = 'http://127.0.0.1:4173/api/health'
$appUrl = 'http://127.0.0.1:4173'
$script:serverProc = $null
$script:tray = $null

function Test-ServerUp {
    try {
        $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 -Uri $healthUrl
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}

function Show-Balloon([string]$text) {
    if ($script:tray) {
        $script:tray.ShowBalloonTip(2500, 'Счетикс Склад', $text, [System.Windows.Forms.ToolTipIcon]::Info)
    }
}

function Get-EdgePath {
    $cmd = Get-Command msedge -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $candidates = @(
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\Application\msedge.exe')
    )
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path $candidate)) { return $candidate }
    }
    return $null
}

function Open-ModuleWindow {
    $edgePath = Get-EdgePath
    if ($edgePath) {
        Start-Process -FilePath $edgePath -ArgumentList '--app=http://127.0.0.1:4173', '--window-size=1440,960'
    } else {
        Start-Process $appUrl
    }
}

function Start-ModuleServer {
    if (Test-ServerUp) { return $true }
    if (-not (Test-Path $serverJs)) { return $false }
    $script:serverProc = Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory $moduleDir -WindowStyle Hidden -PassThru
    for ($i = 0; $i -lt 24; $i++) {
        if (Test-ServerUp) { return $true }
        Start-Sleep -Milliseconds 500
    }
    return (Test-ServerUp)
}

function Stop-ModuleServer {
    if ($script:serverProc -and -not $script:serverProc.HasExited) {
        Stop-Process -Id $script:serverProc.Id -Force -ErrorAction SilentlyContinue
    } else {
        try {
            $conn = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction Stop | Select-Object -First 1
            if ($conn) { Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue }
        } catch {}
    }
    $script:serverProc = $null
}

function Open-Module {
    if (Start-ModuleServer) { Open-ModuleWindow } else { Show-Balloon 'Сервер не запустился. Проверьте, что установлен Node.js.' }
}

# Один экземпляр в трее: повторный запуск просто открывает окно модуля
$script:mutex = New-Object System.Threading.Mutex($false, 'SchetiksSkladTray')
if (-not $script:mutex.WaitOne(0)) {
    Open-Module
    exit 0
}

[System.Windows.Forms.Application]::EnableVisualStyles()
$script:tray = New-Object System.Windows.Forms.NotifyIcon
try { $script:tray.Icon = New-Object System.Drawing.Icon($iconPath) } catch { $script:tray.Icon = [System.Drawing.SystemIcons]::Application }
$script:tray.Text = 'Счетикс Склад'
$script:tray.Visible = $true

$menu = New-Object System.Windows.Forms.ContextMenuStrip
$itemOpen = $menu.Items.Add('Открыть модуль')
$itemOpen.Add_Click({ Open-Module })
$menu.Items.Add((New-Object System.Windows.Forms.ToolStripSeparator)) | Out-Null
$itemStart = $menu.Items.Add('Запустить сервер')
$itemStart.Add_Click({ if (Start-ModuleServer) { Show-Balloon 'Сервер запущен' } else { Show-Balloon 'Сервер не запустился' } })
$itemStop = $menu.Items.Add('Остановить сервер')
$itemStop.Add_Click({ Stop-ModuleServer; Show-Balloon 'Сервер остановлен' })
$menu.Items.Add((New-Object System.Windows.Forms.ToolStripSeparator)) | Out-Null
$itemExit = $menu.Items.Add('Выход')
$itemExit.Add_Click({
    Stop-ModuleServer
    $script:tray.Visible = $false
    $script:tray.Dispose()
    [System.Windows.Forms.Application]::Exit()
})
$script:tray.ContextMenuStrip = $menu
$script:tray.Add_DoubleClick({ Open-Module })

if (Start-ModuleServer) { Show-Balloon 'Сервер запущен'; Open-ModuleWindow } else { Show-Balloon 'Сервер не запустился' }
[System.Windows.Forms.Application]::Run()
try { $script:mutex.ReleaseMutex() } catch {}
$script:mutex.Dispose()
