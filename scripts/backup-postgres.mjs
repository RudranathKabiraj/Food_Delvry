import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const BACKUP_DIR = path.resolve(ROOT, process.env.BACKUP_DIR ?? 'backups/postgres');
const RETENTION_DAYS = Number(process.env.BACKUP_RETENTION_DAYS ?? 14);

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const envFile of [
    path.join(ROOT, 'apps/api/.env'),
    path.join(ROOT, '.env'),
  ]) {
    if (!fs.existsSync(envFile)) continue;
    const lines = fs.readFileSync(envFile, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*DATABASE_URL\s*=\s*"?([^"#]+)"?\s*$/);
      if (match) return match[1].trim();
    }
  }
  throw new Error('DATABASE_URL is not set in environment or apps/api/.env');
}

function findPgDump() {
  if (process.platform === 'win32') {
    const pgRoot = 'C:\\Program Files\\PostgreSQL';
    if (fs.existsSync(pgRoot)) {
      const versions = fs.readdirSync(pgRoot).sort().reverse();
      for (const ver of versions) {
        const candidate = path.join(pgRoot, ver, 'bin', 'pg_dump.exe');
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return 'pg_dump';
}

function runDump(databaseUrl) {
  const pgDumpBin = findPgDump();
  const localDump = spawnSync(
    pgDumpBin,
    ['--no-owner', '--no-acl', databaseUrl],
    { maxBuffer: 100 * 1024 * 1024 },
  );
  if (localDump.status === 0 && localDump.stdout?.length) {
    return localDump.stdout;
  }

  // Fallback: if PostgreSQL is running in a local Docker container
  const ps = spawnSync(
    'docker',
    ['ps', '--filter', 'ancestor=postgres', '--format', '{{.Names}}'],
    { encoding: 'utf8' },
  );
  const container = (ps.stdout ?? '').split(/\r?\n/).find((s) => s.trim());
  if (container) {
    const parsed = new URL(databaseUrl);
    const dbName = parsed.pathname.replace(/^\//, '') || 'food_delvry';
    const user = decodeURIComponent(parsed.username || 'postgres');
    const dockerDump = spawnSync(
      'docker',
      ['exec', container.trim(), 'pg_dump', '-U', user, '--no-owner', '--no-acl', dbName],
      { maxBuffer: 100 * 1024 * 1024 },
    );
    if (dockerDump.status === 0 && dockerDump.stdout?.length) {
      return dockerDump.stdout;
    }
    throw new Error(dockerDump.stderr?.toString() || 'Docker pg_dump failed');
  }

  throw new Error('PG_DUMP_UNAVAILABLE');
}

async function runPrismaFallbackDump() {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  try {
    const [
      users,
      addresses,
      restaurants,
      menuCategories,
      menuItems,
      coupons,
      orders,
      payments,
      webhookEvents,
      riderProfiles,
      deliveries,
      reviews,
      payouts,
      deviceTokens,
    ] = await Promise.all([
      prisma.user.findMany(),
      prisma.address.findMany(),
      prisma.restaurant.findMany(),
      prisma.menuCategory.findMany(),
      prisma.menuItem.findMany(),
      prisma.coupon.findMany(),
      prisma.order.findMany(),
      prisma.payment.findMany(),
      prisma.webhookEvent.findMany(),
      prisma.riderProfile.findMany(),
      prisma.delivery.findMany(),
      prisma.review.findMany(),
      prisma.payout.findMany(),
      prisma.deviceToken.findMany(),
    ]);
    return Buffer.from(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          tables: {
            users,
            addresses,
            restaurants,
            menuCategories,
            menuItems,
            coupons,
            orders,
            payments,
            webhookEvents,
            riderProfiles,
            deliveries,
            reviews,
            payouts,
            deviceTokens,
          },
        },
        null,
        2,
      ),
      'utf8',
    );
  } finally {
    await prisma.$disconnect();
  }
}

function pruneOldBackups(dir, retentionDays) {
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  let removed = 0;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.sql.gz') && !name.endsWith('.json.gz')) continue;
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.mtimeMs < cutoff) {
      fs.unlinkSync(full);
      removed += 1;
    }
  }
  return removed;
}

fs.mkdirSync(BACKUP_DIR, { recursive: true });
const databaseUrl = loadDatabaseUrl();
process.env.DATABASE_URL = databaseUrl;

let ext = 'sql.gz';
let rawBuffer;
try {
  rawBuffer = runDump(databaseUrl);
} catch {
  ext = 'json.gz';
  rawBuffer = await runPrismaFallbackDump();
}

const gzBuffer = zlib.gzipSync(rawBuffer, { level: 9 });
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outFile = path.join(BACKUP_DIR, `glassbite-${stamp}.${ext}`);
fs.writeFileSync(outFile, gzBuffer);

const pruned = pruneOldBackups(BACKUP_DIR, RETENTION_DAYS);
console.log(
  `Backup saved: ${outFile} (${(gzBuffer.length / 1024).toFixed(1)} KB), pruned ${pruned} old backup(s).`,
);
