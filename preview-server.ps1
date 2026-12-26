# Zero-Install Local Preview Server for Crystal Lift PWA (Windows PowerShell)
# Run: powershell -ExecutionPolicy Bypass -File .\preview-server.ps1

param(
  [int]$Port = 4173
)

$Root = $PSScriptRoot
$Prefix = "http://localhost:$Port/"

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".ico"  = "image/x-icon"
}

$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host ""
Write-Host "  Crystal Lift PWA preview running at: $Prefix" -ForegroundColor Cyan
Write-Host "  Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host ""

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $ReqPath = $Context.Request.Url.AbsolutePath
    if ($ReqPath -eq "/" -or [string]::IsNullOrWhiteSpace($ReqPath)) {
      $ReqPath = "/index.html"
    }

    $RelPath = $ReqPath.TrimStart("/").Replace("/", "\")
    $FilePath = Join-Path $Root $RelPath

    if ((Test-Path $FilePath -PathType Leaf) -and ([System.IO.Path]::GetFullPath($FilePath).StartsWith([System.IO.Path]::GetFullPath($Root)))) {
      $Ext = [System.IO.Path]::GetExtension($FilePath).ToLowerInvariant()
      $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
      $Bytes = [System.IO.File]::ReadAllBytes($FilePath)
      $Context.Response.StatusCode = 200
      $Context.Response.ContentType = $ContentType
      $Context.Response.Headers.Add("Cache-Control", "no-cache")
      $Context.Response.ContentLength64 = $Bytes.Length
      $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    } else {
      $Context.Response.StatusCode = 404
      $NotFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $Context.Response.OutputStream.Write($NotFound, 0, $NotFound.Length)
    }
    $Context.Response.OutputStream.Close()
  }
} finally {
  $Listener.Stop()
  $Listener.Close()
}
