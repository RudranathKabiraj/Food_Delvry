import { NextResponse } from 'next/server';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const STATE_FILE = path.resolve(process.cwd(), '../../.demo-store-state.json');

export async function GET() {
  try {
    const raw = await readFile(STATE_FILE, 'utf8');
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json({ 'glasshouse-bistro': true });
  }
}

export async function POST(req: Request) {
  const body = (await req.json()) as Record<string, boolean>;
  let current: Record<string, boolean> = { 'glasshouse-bistro': true };
  try {
    current = JSON.parse(await readFile(STATE_FILE, 'utf8')) as Record<string, boolean>;
  } catch {
    // Use default
  }
  const next = { ...current, ...body };
  await writeFile(STATE_FILE, JSON.stringify(next), 'utf8');
  return NextResponse.json(next);
}
