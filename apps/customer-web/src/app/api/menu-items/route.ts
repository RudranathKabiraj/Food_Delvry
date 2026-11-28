import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const MENU_FILE = path.resolve(process.cwd(), '../../.demo-menu-state.json');

export async function GET() {
  try {
    const raw = await readFile(MENU_FILE, 'utf8');
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json({});
  }
}
