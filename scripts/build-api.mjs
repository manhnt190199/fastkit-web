/**
 * Đóng gói API (server/src) thành 2 file JS chạy thẳng bằng Node — không cần node_modules trên server:
 *   dist-api/main.mjs  (dịch vụ fastkit-api)   dist-api/cli.mjs  (công cụ quản trị dòng lệnh)
 * Chạy: pnpm run build:api   →  cài lên server: sudo bash deploy/server/update-api.sh
 */
import { build } from 'rolldown';
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist-api';
rmSync(OUT, { recursive: true, force: true });

await build({
  input: { main: 'server/src/main.ts', cli: 'server/src/cli.ts' },
  platform: 'node',
  logLevel: 'warn',
  output: {
    dir: OUT,
    format: 'esm',
    entryFileNames: '[name].mjs',
    chunkFileNames: 'chunks/[name]-[hash].mjs',
    // nodemailer là CommonJS → cần require() trong bundle ESM.
    banner: "import { createRequire as __fkCreateRequire } from 'node:module'; const require = __fkCreateRequire(import.meta.url);",
    minify: false,
    sourcemap: false,
  },
});

let rev = 'unknown';
try {
  rev = execFileSync('git', ['rev-parse', '--short=10', 'HEAD'], { encoding: 'utf8' }).trim();
  if (execFileSync('git', ['status', '--porcelain', '--', 'server', 'package.json', 'pnpm-lock.yaml'], { encoding: 'utf8' }).trim()) rev += '-dirty';
} catch {
  /* không có git */
}
writeFileSync(`${OUT}/VERSION`, `${rev} ${new Date().toISOString()}\n`);
console.log(`✓ build-api: ${OUT}/main.mjs, ${OUT}/cli.mjs (${rev})`);
