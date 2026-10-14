const fs = require('fs');
const path = './src/app/public/campanhas/[slug]/[slug]';
if (fs.existsSync(path)) {
  fs.rmSync(path, { recursive: true, force: true });
  console.log('Removed duplicate slug directory');
} else {
  console.log('Duplicate slug directory does not exist');
}
