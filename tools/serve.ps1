<#
  Minimal local preview server for OrbitPeak Digital (no installs needed).
  Run from the project folder:
      powershell -ExecutionPolicy Bypass -File tools\serve.ps1
  Then open http://localhost:8000 in your browser. Press Ctrl+C to stop.
  For local preview only; this is not a production web server.
#>
param([int]$Port = 8000, [string]$Root = (Split-Path -Parent $PSScriptRoot))

$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8';
            '.xml'='application/xml; charset=utf-8'; '.txt'='text/plain; charset=utf-8'; '.png'='image/png'; '.jpg'='image/jpeg';
            '.svg'='image/svg+xml'; '.ico'='image/x-icon'; '.json'='application/json' }
$rootFull = [IO.Path]::GetFullPath($Root)
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $rootFull at http://localhost:$Port/  (Ctrl+C to stop)"
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ($rel -eq '' -or $rel.EndsWith('/')) { $rel += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $rootFull $rel))
    $res = $ctx.Response
    if ($file.StartsWith($rootFull.TrimEnd('\') + [IO.Path]::DirectorySeparatorChar) -and (Test-Path $file -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $res.ContentType = if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' }
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $res.StatusCode = 404
      $msg = [Text.Encoding]::UTF8.GetBytes("404 Not Found: /$rel")
      $res.OutputStream.Write($msg, 0, $msg.Length)
    }
    $res.Close()
    Write-Host "$($res.StatusCode) /$rel"
  }
} finally { $listener.Stop() }
