<#
  NextWave Web - website template builder (no installs needed)
  ------------------------------------------------------------
  Turns  template-src\<name>\site.json + layout.html  into  demos\<name>\index.html

    Build every template:       powershell -ExecutionPolicy Bypass -File tools\build-templates.ps1
    Start a client's website:   powershell -ExecutionPolicy Bypass -File tools\build-templates.ps1 -New client-name -From restaurant
    Package a site to deliver:  powershell -ExecutionPolicy Bypass -File tools\build-templates.ps1 -Export client-name

  Placeholders used in layout.html and template-src\shared\*.html:
    {{business.name}}            text from site.json (HTML-escaped). A missing value stops the build.
    {{#services}}..{{/services}} repeats for each item of a list, or shows once if the value is not empty
    {{^demo}}..{{/demo}}         shows only if the value is empty or false
    {{.}}                        the current item, in a list of plain text
    {{> form}}                   inserts template-src\shared\form.html
  See TEMPLATES.md for the full guide.
#>
param([string]$Root = (Split-Path -Parent $PSScriptRoot), [string]$New, [string]$From, [string]$Export)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$src = Join-Path $Root 'template-src'
$demos = Join-Path $Root 'demos'
foreach ($n in $New, $From, $Export) { if ($n -and $n -notmatch '^[a-z0-9][a-z0-9-]*$') { throw "'$n' is not a valid name. Use lowercase letters, numbers and hyphens." } }

function Get-TemplateValue([string]$path, [object[]]$stack) {
  if ($path -eq '.') { return , $stack[0] }
  $parts = $path.Split('.')
  foreach ($ctx in $stack) {
    if ($ctx -is [pscustomobject] -and $ctx.PSObject.Properties[$parts[0]]) {
      $v = $ctx
      foreach ($p in $parts) {
        if ($v -is [pscustomobject] -and $v.PSObject.Properties[$p]) { $v = $v.PSObject.Properties[$p].Value } else { return $null }
      }
      return , $v
    }
  }
  return $null
}

function Expand-Template([string]$text, [object[]]$stack) {
  $rx = [regex]'(?s)\{\{([#^])([\w.]+)\}\}(.*?)\{\{/\2\}\}|\{\{([\w.]+)\}\}'
  $sb = New-Object Text.StringBuilder
  $pos = 0
  foreach ($m in $rx.Matches($text)) {
    [void]$sb.Append($text, $pos, $m.Index - $pos)
    $pos = $m.Index + $m.Length
    if ($m.Groups[4].Success) {
      $v = Get-TemplateValue $m.Groups[4].Value $stack
      if ($null -eq $v) { throw "Missing value in site.json: $($m.Groups[4].Value)" }
      [void]$sb.Append(([string]$v).Replace('&', '&amp;').Replace('<', '&lt;').Replace('>', '&gt;').Replace('"', '&quot;'))
      continue
    }
    $v = Get-TemplateValue $m.Groups[2].Value $stack
    $body = $m.Groups[3].Value
    $filled = [bool]$v -or ($v -is [array] -and $v.Count -gt 0)
    if ($m.Groups[1].Value -eq '^') { if (-not $filled) { [void]$sb.Append((Expand-Template $body $stack)) }; continue }
    if (-not $filled) { continue }
    foreach ($item in @($v)) { [void]$sb.Append((Expand-Template $body (@(, $item) + $stack))) }
  }
  [void]$sb.Append($text, $pos, $text.Length - $pos)
  $sb.ToString()
}

if ($New) {
  if (-not $From) { throw 'Say which template to start from, e.g. -New client-name -From restaurant' }
  if (-not (Test-Path (Join-Path $src "$From\site.json"))) { throw "No template named '$From'" }
  if ((Test-Path (Join-Path $src $New)) -or (Test-Path (Join-Path $demos $New))) { throw "'$New' already exists; nothing was changed" }
  Copy-Item (Join-Path $src $From) (Join-Path $src $New) -Recurse
  Copy-Item (Join-Path $demos $From) (Join-Path $demos $New) -Recurse
  Write-Output "Created template-src\$New and demos\$New. Edit template-src\$New\site.json next."
}

Get-ChildItem $src -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'site.json') } | ForEach-Object {
  $name = $_.Name
  if (-not (Test-Path (Join-Path $demos $name))) { Write-Warning "$name : skipped, demos\$name does not exist"; return }
  try {
    $site = [IO.File]::ReadAllText((Join-Path $_.FullName 'site.json'), $utf8) | ConvertFrom-Json
    $html = [IO.File]::ReadAllText((Join-Path $_.FullName 'layout.html'), $utf8)
    while ($html -match '\{\{> ([\w-]+)\}\}') {
      $html = $html.Replace($Matches[0], [IO.File]::ReadAllText((Join-Path $src "shared\$($Matches[1]).html"), $utf8).Trim())
    }
    $vars = ($site.theme.variables.PSObject.Properties | ForEach-Object { "--$($_.Name): $($_.Value);" }) -join ' '
    $html = (Expand-Template $html @(, $site)).Replace('/*THEME*/', $vars)
    $html = ($html -replace "`r`n", "`n") -replace '\n[ \t]*(?=\n)', ''
  } catch { throw "$name : $($_.Exception.Message)" }
  foreach ($img in [regex]::Matches($html, '(?:src|href)="(images/[^"]+)"')) {
    if (-not (Test-Path (Join-Path $demos "$name\$($img.Groups[1].Value)"))) { Write-Warning "$name : missing file demos\$name\$($img.Groups[1].Value)" }
  }
  [IO.File]::WriteAllText((Join-Path $demos "$name\index.html"), $html.TrimEnd() + "`n", $utf8)
  Write-Output "built  demos\$name\index.html"
}

if ($Export) {
  $from = Join-Path $demos $Export
  if (-not (Test-Path (Join-Path $from 'index.html'))) { throw "No built site named '$Export'" }
  $to = Join-Path $Root "exports\$Export"
  if (Test-Path $to) { throw "exports\$Export already exists. Move or delete it first; nothing was overwritten." }
  New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
  Copy-Item $from $to -Recurse
  Copy-Item (Join-Path $demos 'shared') (Join-Path $to 'shared') -Recurse
  $page = Join-Path $to 'index.html'
  $html = [IO.File]::ReadAllText($page, $utf8).Replace('../shared/', 'shared/')
  [IO.File]::WriteAllText($page, $html, $utf8)
  if ($html.Contains('class="demo-bar"')) { Write-Warning 'This site is still in demo mode. Set "demo": false in site.json before delivering it.' }
  Write-Output "Exported a standalone copy to exports\$Export"
}
