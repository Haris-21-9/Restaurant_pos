import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const FRONTENDS = ['admin', 'delivery', 'Kitchen', 'login', 'manager', 'pos'];

console.log('=== Verifying Backend PHP Syntax ===');
execSync('php -l public/index.php && php -l routes/api.php && php -l api/index.php', {
  cwd: path.join(rootDir, 'backend'),
  stdio: 'inherit',
});

for (const app of FRONTENDS) {
  console.log(`\n=== Building Terminal: ${app} ===`);
  execSync('npm run build', {
    cwd: path.join(rootDir, app),
    stdio: 'inherit',
  });
}

console.log('\nAll 6 terminals and backend verified successfully!');
