import fs from 'node:fs';
import path from 'node:path';
import { convertToWranglerConfig, loadAndParseConfig } from '@cloudflare/config';
import { getPlatformProxy } from 'wrangler';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('Použití: node scripts/db-local.mjs <soubor1.sql> [soubor2.sql...]');
  process.exit(1);
}

const { config } = await loadAndParseConfig('./cloudflare.config.ts', {
  isPreview: false,
  mode: 'development'
});
const wranglerConfig = convertToWranglerConfig(config);
delete wranglerConfig.main;
delete wranglerConfig.assets;

const tmpDir = '.cloudflare';
fs.mkdirSync(tmpDir, { recursive: true });
const tmpCfgPath = path.join(tmpDir, 'wrangler.tmp.json');
fs.writeFileSync(tmpCfgPath, JSON.stringify(wranglerConfig, null, 2));

const proxy = await getPlatformProxy({
  configPath: tmpCfgPath,
  persist: { path: '.cloudflare/state/v3' }
});

try {
  const db = proxy.env.DB;
  for (const file of files) {
    const sql = fs.readFileSync(file, 'utf8');
    // Split on semicolon+newline boundaries cleanly
    const statements = sql
      .split(/;\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const stmt of statements) {
      await db.prepare(stmt).run();
    }
    console.log(`Executed ${file} (${statements.length} statements)`);
  }
  const check = await db.prepare('SELECT id, status FROM proposals ORDER BY id').all();
  console.log('Proposals in local DB:', check.results);
} finally {
  await proxy.dispose();
  if (fs.existsSync(tmpCfgPath)) fs.unlinkSync(tmpCfgPath);
}
