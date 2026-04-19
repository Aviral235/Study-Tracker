const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Executes a PowerShell script to utilize Microsoft Office COM applications
 * and export the input format to PDF.
 */
exports.convertToPdf = (inputPath) => {
    return new Promise((resolve, reject) => {
        const ext = path.extname(inputPath).toLowerCase();
        let psScript = '';
        const outputPath = inputPath.replace(ext, '.pdf');
        
        // Ensure paths are absolute and win32 style for COM objects
        const winInputPath = path.resolve(inputPath);
        const winOutputPath = path.resolve(outputPath);

        if (ext === '.pptx' || ext === '.ppt') {
            psScript = `
                $ppt = New-Object -ComObject PowerPoint.Application
                $presentation = $ppt.Presentations.Open("${winInputPath}", 0, 0, 0)
                $presentation.SaveAs("${winOutputPath}", 32)
                $presentation.Close()
                $ppt.Quit()
            `;
        } else if (ext === '.docx' || ext === '.doc') {
            psScript = `
                $word = New-Object -ComObject Word.Application
                $doc = $word.Documents.Open("${winInputPath}")
                $doc.SaveAs([ref] "${winOutputPath}", [ref] 17)
                $doc.Close()
                $word.Quit()
            `;
        } else if (ext === '.xlsx' || ext === '.xls') {
             psScript = `
                $excel = New-Object -ComObject Excel.Application
                 $excel.Visible = $false
                 $excel.DisplayAlerts = $false
                 $wb = $excel.Workbooks.Open("${winInputPath}")
                 $wb.ExportAsFixedFormat([Microsoft.Office.Interop.Excel.XlFixedFormatType]::xlTypePDF, "${winOutputPath}")
                 $wb.Close($false)
                 $excel.Quit()
            `;
        } else {
            // Unhandled extension, resolve with null preview
            return resolve(null);
        }

        const scriptPath = path.join(__dirname, '..', `temp_script_${Date.now()}.ps1`);
        fs.writeFileSync(scriptPath, psScript);

        exec(`powershell -ExecutionPolicy Bypass -File "${scriptPath}"`, (error, stdout, stderr) => {
            // Delete temp script
            try { fs.unlinkSync(scriptPath); } catch(e){}

            if (error) {
                console.error("PDF Conversion failed: ", error);
                // Return null on failure instead of crashing the API
                resolve(null);
            } else {
                resolve(outputPath);
            }
        });
    });
};
