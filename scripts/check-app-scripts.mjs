import { existsSync, readFileSync } from 'node:fs';

if (!existsSync('package-lock.json')) {
  throw new Error('Commit package-lock.json so CI can use npm ci.');
}

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const required = ['typecheck', 'lint', 'test:ci', 'build'];
const missing = required.filter((name) => typeof manifest.scripts?.[name] !== 'string' || !manifest.scripts[name].trim());
if (missing.length) {
  throw new Error(`Required package.json scripts are missing: ${missing.join(', ')}`);
}
console.log(`Application verification scripts are present: ${required.join(', ')}.`);
