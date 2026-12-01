const { execFileSync } = require('node:child_process');

const databaseUrl =
  process.env.DATABASE_URL || 'postgresql://build:build@127.0.0.1:5432/build?schema=public';
const prismaCli = require.resolve('prisma/build/index.js');

execFileSync(process.execPath, [prismaCli, 'generate'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: databaseUrl },
});
