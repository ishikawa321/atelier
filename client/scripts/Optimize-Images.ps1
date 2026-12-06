# Preserve originals for full-size zoom; generate smaller JPEGs for responsive display.
Add-Type -AssemblyName System.Drawing
$sourceFolder = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../public/images'))
$outputFolder = Join-Path $sourceFolder 'optimized'
New-Item -ItemType Directory -Force -Path $outputFolder | Out-Null
$encoder = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$parameters = New-Object Drawing.Imaging.EncoderParameters(1)
$parameters.Param[0] = New-Object Drawing.Imaging.EncoderParameter([Drawing.Imaging.Encoder]::Quality, [long]80)
foreach ($file in Get-ChildItem -LiteralPath $sourceFolder -Filter '*.jpg' -File) {
  $source = [Drawing.Image]::FromFile($file.FullName)
  try {
    foreach ($width in @(480, 960, 1600)) {
      $actualWidth = [Math]::Min($width, $source.Width)
      $height = [int][Math]::Round($source.Height * $actualWidth / $source.Width)
      $bitmap = New-Object Drawing.Bitmap($actualWidth, $height)
      $graphics = [Drawing.Graphics]::FromImage($bitmap)
      try {
        $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.DrawImage($source, 0, 0, $actualWidth, $height)
        $bitmap.Save((Join-Path $outputFolder ($file.BaseName + '-' + $width + '.jpg')), $encoder, $parameters)
      } finally { $graphics.Dispose(); $bitmap.Dispose() }
    }
  } finally { $source.Dispose() }
}
$parameters.Dispose()
