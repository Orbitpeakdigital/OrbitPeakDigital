<#
  NextWave Web - shared component sync
  ------------------------------------
  The site's shared head tags, header (navigation) and footer live in /partials.
  Each page contains marker comments like:

      <!-- PARTIAL:footer -->
      ...generated copy of partials/footer.html...
      <!-- /PARTIAL:footer -->

  After editing any file in /partials, run this script from the project folder:

      powershell -ExecutionPolicy Bypass -File tools\sync-partials.ps1

  It rewrites the content between each pair of markers in every *.html page in the
  project root. Pages stay plain static HTML, so they still open by double-click,
  work without JavaScript and are fully readable by search engines.
  Never edit the content between markers directly in a page: it will be overwritten.
#>
param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$utf8 = New-Object System.Text.UTF8Encoding($false)
$partials = @{}
Get-ChildItem -Path (Join-Path $Root 'partials') -Filter *.html | ForEach-Object {
  $partials[$_.BaseName] = ([IO.File]::ReadAllText($_.FullName, $utf8) -replace "`r`n", "`n").TrimEnd()
}
if ($partials.Count -eq 0) { Write-Error "No partials found in $Root\partials"; exit 1 }

$changed = 0
Get-ChildItem -Path $Root -Filter *.html | ForEach-Object {
  $page = $_
  $html = [IO.File]::ReadAllText($page.FullName, $utf8) -replace "`r`n", "`n"
  $before = $html
  foreach ($name in @($partials.Keys)) {
    $open = "<!-- PARTIAL:$name -->"; $close = "<!-- /PARTIAL:$name -->"
    $pattern = '(?s)' + [regex]::Escape($open) + '.*?' + [regex]::Escape($close)
    $count = ([regex]::Matches($html, $pattern)).Count
    if ($count -gt 1) { Write-Warning "$($page.Name): '$name' markers appear $count times" }
    $body = $partials[$name]
    $html = [regex]::Replace($html, $pattern, [System.Text.RegularExpressions.MatchEvaluator] { param($m) "$open`n$body`n  $close" })
  }
  # Hosts show 404.html at any address, so its links must start from the site root
  if ($page.Name -eq '404.html') { $html = [regex]::Replace($html, '(href|src)="(?![a-z]+:|#|/)', '$1="/') }
  if ($html -ne $before) { [IO.File]::WriteAllText($page.FullName, $html, $utf8); $changed++; Write-Output "updated  $($page.Name)" }
  else { Write-Output "current  $($page.Name)" }
}
Write-Output "Done. $changed page(s) updated."
