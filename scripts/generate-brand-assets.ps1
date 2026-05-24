Add-Type -AssemblyName System.Drawing

$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$assets = Join-Path $root 'assets'
New-Item -ItemType Directory -Force -Path $assets | Out-Null

function New-Canvas($width, $height, $color) {
  $bitmap = New-Object System.Drawing.Bitmap $width, $height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml($color))
  return @{ Bitmap = $bitmap; Graphics = $graphics }
}

function Save-Png($bitmap, $path) {
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
}

function Add-RoboMark($graphics, $size, $centerX, $centerY, $scale) {
  $blue = [System.Drawing.ColorTranslator]::FromHtml('#2F6BFF')
  $violet = [System.Drawing.ColorTranslator]::FromHtml('#6D5EF6')
  $green = [System.Drawing.ColorTranslator]::FromHtml('#12B76A')
  $ink = [System.Drawing.ColorTranslator]::FromHtml('#111827')
  $soft = [System.Drawing.ColorTranslator]::FromHtml('#EAF0FF')

  $radius = [int](310 * $scale)
  $orbitRect = New-Object System.Drawing.RectangleF ($centerX - $radius), ($centerY - $radius), ($radius * 2), ($radius * 2)
  $orbitPen = New-Object System.Drawing.Pen $soft, ([int](36 * $scale))
  $graphics.DrawArc($orbitPen, $orbitRect, 22, 292)

  $arcPen = New-Object System.Drawing.Pen $blue, ([int](44 * $scale))
  $arcPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $arcPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $graphics.DrawArc($arcPen, $orbitRect, 205, 128)

  $bodyW = [int](330 * $scale)
  $bodyH = [int](260 * $scale)
  $bodyX = $centerX - ($bodyW / 2)
  $bodyY = $centerY - ($bodyH / 2) + ([int](22 * $scale))
  $bodyRect = New-Object System.Drawing.RectangleF $bodyX, $bodyY, $bodyW, $bodyH
  $bodyPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $corner = [int](72 * $scale)
  $bodyPath.AddArc($bodyRect.X, $bodyRect.Y, $corner, $corner, 180, 90)
  $bodyPath.AddArc($bodyRect.Right - $corner, $bodyRect.Y, $corner, $corner, 270, 90)
  $bodyPath.AddArc($bodyRect.Right - $corner, $bodyRect.Bottom - $corner, $corner, $corner, 0, 90)
  $bodyPath.AddArc($bodyRect.X, $bodyRect.Bottom - $corner, $corner, $corner, 90, 90)
  $bodyPath.CloseFigure()

  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $bodyRect, $blue, $violet, 25
  $graphics.FillPath($brush, $bodyPath)

  $shinePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(90, 255, 255, 255)), ([int](16 * $scale))
  $graphics.DrawArc($shinePen, $bodyRect, 205, 110)

  $eyeBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $graphics.FillEllipse($eyeBrush, ($centerX - [int](100 * $scale)), ($centerY - [int](20 * $scale)), ([int](58 * $scale)), ([int](58 * $scale)))
  $graphics.FillEllipse($eyeBrush, ($centerX + [int](42 * $scale)), ($centerY - [int](20 * $scale)), ([int](58 * $scale)), ([int](58 * $scale)))

  $smilePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(210, 255, 255, 255)), ([int](20 * $scale))
  $smilePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $smilePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $smileRect = New-Object System.Drawing.RectangleF ($centerX - [int](90 * $scale)), ($centerY + [int](30 * $scale)), ([int](180 * $scale)), ([int](92 * $scale))
  $graphics.DrawArc($smilePen, $smileRect, 18, 144)

  $antennaPen = New-Object System.Drawing.Pen $ink, ([int](22 * $scale))
  $antennaPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $antennaPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $graphics.DrawLine($antennaPen, $centerX, ($bodyY - [int](28 * $scale)), $centerX, ($bodyY - [int](110 * $scale)))

  $greenBrush = New-Object System.Drawing.SolidBrush $green
  $graphics.FillEllipse($greenBrush, ($centerX - [int](39 * $scale)), ($bodyY - [int](178 * $scale)), ([int](78 * $scale)), ([int](78 * $scale)))

  $arrowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $arrowPath.AddPolygon(@(
    (New-Object System.Drawing.PointF ($centerX + [int](222 * $scale)), ($centerY - [int](256 * $scale))),
    (New-Object System.Drawing.PointF ($centerX + [int](330 * $scale)), ($centerY - [int](210 * $scale))),
    (New-Object System.Drawing.PointF ($centerX + [int](244 * $scale)), ($centerY - [int](144 * $scale)))
  ))
  $graphics.FillPath((New-Object System.Drawing.SolidBrush $blue), $arrowPath)
}

function New-AppIcon($path, $size) {
  $canvas = New-Canvas $size $size '#F6F4EF'
  $g = $canvas.Graphics
  $shadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(24, 17, 24, 39))
  $g.FillEllipse($shadow, ([int]($size * 0.11)), ([int]($size * 0.14)), ([int]($size * 0.78)), ([int]($size * 0.78)))
  $g.FillEllipse((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)), ([int]($size * 0.10)), ([int]($size * 0.10)), ([int]($size * 0.80)), ([int]($size * 0.80)))
  Add-RoboMark $g $size ($size / 2) ($size / 2) ($size / 1024)
  Save-Png $canvas.Bitmap $path
  $g.Dispose()
  $canvas.Bitmap.Dispose()
}

function New-Splash($path) {
  $canvas = New-Canvas 1242 2436 '#F6F4EF'
  $g = $canvas.Graphics
  Add-RoboMark $g 1024 621 1040 0.72
  $fontTitle = New-Object System.Drawing.Font 'Segoe UI', 86, ([System.Drawing.FontStyle]::Bold)
  $fontSub = New-Object System.Drawing.Font 'Segoe UI', 28, ([System.Drawing.FontStyle]::Regular)
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $titleBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#111827'))
  $subBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#667085'))
  $g.DrawString('RoboPilot', $fontTitle, $titleBrush, (New-Object System.Drawing.RectangleF 0, 1470, 1242, 120), $format)
  $g.DrawString('Home robot control console', $fontSub, $subBrush, (New-Object System.Drawing.RectangleF 0, 1590, 1242, 64), $format)
  Save-Png $canvas.Bitmap $path
  $g.Dispose()
  $canvas.Bitmap.Dispose()
}

New-AppIcon (Join-Path $assets 'icon.png') 1024
New-AppIcon (Join-Path $assets 'adaptive-icon.png') 1024
New-AppIcon (Join-Path $assets 'favicon.png') 256
New-Splash (Join-Path $assets 'splash.png')
