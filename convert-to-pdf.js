const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

// Install required package first
exec('npm install -g md-to-pdf', (error) => {
  if (error) {
    console.log('Installing md-to-pdf...');
    exec('npm install md-to-pdf', () => {
      convertFiles();
    });
  } else {
    convertFiles();
  }
});

function convertFiles() {
  const docsDir = path.join(__dirname, 'docs');
  const files = fs.readdirSync(docsDir).filter(file => file.endsWith('.md'));
  
  files.forEach(file => {
    const inputPath = path.join(docsDir, file);
    const outputPath = path.join(docsDir, file.replace('.md', '.pdf'));
    
    exec(`npx md-to-pdf "${inputPath}" --pdf-options '{"format": "A4", "margin": {"top": "20mm", "bottom": "20mm", "left": "20mm", "right": "20mm"}}'`, (error, stdout, stderr) => {
      if (error) {
        console.error(`Error converting ${file}:`, error);
      } else {
        console.log(`✅ Converted: ${file} → ${file.replace('.md', '.pdf')}`);
      }
    });
  });
}