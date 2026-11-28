import { NextResponse } from 'next/server';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const STATE_FILE = path.resolve(process.cwd(), '../../.demo-store-state.json');

type StoreEntry =
  | boolean
  | {
      isOpen?: boolean;
      opensAt?: string;
      closesAt?: string;
      coverImageUrl?: string;
    };

export async function GET() {
  try {
    const raw = await readFile(STATE_FILE, 'utf8');
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json({ 'glasshouse-bistro': { isOpen: true } });
  }
}

export async function POST(req: Request) {
  const body = (await req.json()) as Record<string, StoreEntry>;
  let current: Record<string, StoreEntry> = {
    'glasshouse-bistro': { isOpen: true },
  };
  try {
    current = JSON.parse(await readFile(STATE_FILE, 'utf8')) as Record<
      string,
      StoreEntry
    >;
  } catch {
    // Use default
  }

  const next: Record<string, StoreEntry> = { ...current };
  for (const [id, incoming] of Object.entries(body)) {
    const prev = current[id];
    const prevObj =
      typeof prev === 'boolean' ? { isOpen: prev } : (prev ?? {});
    const nextObj =
      typeof incoming === 'boolean' ? { isOpen: incoming } : incoming;
    next[id] = { ...prevObj, ...nextObj };
  }

  await writeFile(STATE_FILE, JSON.stringify(next), 'utf8');
  return NextResponse.json(next);
}
