param([int]$Port = 8280)
# Chi de thu game khi sua code. Choi binh thuong thi mo thang index.html.
$root = [IO.Path]::GetFullPath($PSScriptRoot) + '\'
$l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:$Port/"); $l.Start(); Write-Host "http://localhost:$Port/"
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8' }
while ($l.IsListening) { $c = $l.GetContext(); try { $n = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath.TrimStart('/')); if (-not $n) { $n = 'index.html' }; $p = [IO.Path]::GetFullPath((Join-Path $root $n)); if ($p.StartsWith($root) -and (Test-Path -LiteralPath $p -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($p); $t = $types[[IO.Path]::GetExtension($p)]; if ($t) { $c.Response.ContentType = $t }; $c.Response.Headers.Add('Cache-Control', 'no-store'); $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 } } catch { Write-Host $_ } finally { try { $c.Response.Close() } catch {} } }
