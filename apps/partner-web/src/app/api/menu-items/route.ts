import { NextResponse } from 'next/server';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const MENU_FILE = path.resolve(process.cwd(), '../../.demo-menu-state.json');

const DEFAULT_ITEMS = [
  {
    id: 'item-risotto',
    name: 'Truffle Mushroom Risotto Bowl',
    description: 'Creamy arborio rice with wild mushrooms and parmesan crisp.',
    pricePaise: 34900,
    discountPct: 0,
    isVeg: true,
    isAvailable: true,
    imageUrl: '/images/risotto.jpg',
  },
  {
    id: 'item-periperi',
    name: 'Smoked Peri-Peri Chicken Bowl',
    description: 'Chargrilled chicken over herb rice with garlic aioli.',
    pricePaise: 38900,
    discountPct: 0,
    isVeg: false,
    isAvailable: true,
    imageUrl: '/images/chicken-bowl.jpg',
  },
];

export async function GET() {
  try {
    const raw = await readFile(MENU_FILE, 'utf8');
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json({ 'glasshouse-bistro': DEFAULT_ITEMS });
  }
}

export async function POST(req: Request) {
  const body = (await req.json()) as Record<string, unknown[]>;
  let current: Record<string, unknown[]> = { 'glasshouse-bistro': DEFAULT_ITEMS };
  try {
    current = JSON.parse(await readFile(MENU_FILE, 'utf8')) as Record<string, unknown[]>;
  } catch {
    // Use default
  }
  const next = { ...current, ...body };
  await writeFile(MENU_FILE, JSON.stringify(next), 'utf8');
  return NextResponse.json(next);
}
