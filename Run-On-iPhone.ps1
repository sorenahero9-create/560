$port = 8080
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch "Loopback" -and $_.IPAddress -notlike "169.254.*" } | Select-Object -First 1).IPAddress
Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  CafeBazi iPhone Server is RUNNING!" -ForegroundColor Green
Write-Host "  Open Safari on your iPhone and go to:" -ForegroundColor Yellow
Write-Host "  http://$($ip):$port" -ForegroundColor White
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop."
Set-Location "C:\CafeBazi_iOS"
if (Get-Command python -ErrorAction SilentlyContinue) {
    python -m http.server $port
} else {
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Add("http://+:$port/")
    $listener.Start()
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $path = $ctx.Request.Url.LocalPath.TrimStart('/')
        if ([string]::IsNullOrEmpty($path)) { $path = "index.html" }
        $full = Join-Path "C:\CafeBazi_iOS" $path
        if (Test-Path $full) {
            $bytes = [System.IO.File]::ReadAllBytes($full)
            if ($path.EndsWith(".html")) { $ctx.Response.ContentType = "text/html; charset=utf-8" }
            elseif ($path.EndsWith(".js")) { $ctx.Response.ContentType = "application/javascript; charset=utf-8" }
            elseif ($path.EndsWith(".json")) { $ctx.Response.ContentType = "application/json; charset=utf-8" }
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else { $ctx.Response.StatusCode = 404 }
        $ctx.Response.Close()
    }
}