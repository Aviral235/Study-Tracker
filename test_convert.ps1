$winInputPath = "e:\Study_Tracker\public\uploads\file-1776201752872-894789569.pptx"
$winOutputPath = "e:\Study_Tracker\public\uploads\file-output-test.pdf"
try {
    $ppt = New-Object -ComObject PowerPoint.Application
    # Use msoFalse (0) for WithWindow to open silently
    $presentation = $ppt.Presentations.Open($winInputPath, 0, 0, 0)
    $presentation.SaveAs($winOutputPath, 32)
    $presentation.Close()
    $ppt.Quit()
    Write-Host "Success"
} catch {
    Write-Host "Error: $_"
    if ($ppt) { $ppt.Quit() }
}
