const fs = require('fs');
const path = './src/app/public/campanhas/[slug]/[slug]';

try {
  if (fs.existsSync(path)) {
    fs.rmSync(path, { recursive: true, force: true });
    console.log('Successfully removed duplicate slug directory');
  } else {
    console.log('Duplicate slug directory does not exist');
  }
} catch (err) {
  console.error('Error removing directory:', err);
}