import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { OrderStatus } from '@food-delvry/shared';

export const dynamic = 'force-dynamic';

const ORDERS_FILE = path.resolve(process.cwd(), '../../.demo-orders-state.json');

export interface CustomerSyncedOrder {
  id: string;
  orderNumber: string;
  pickupPin: string;
  customerName: string;
  dropAddress: string;
  restaurantName: string;
  restaurantAddress: string;
  items: { itemCode: string; name: string; quantity: number }[];
  itemsSummary: string;
  totalPaise: number;
  paymentMethod: 'RAZORPAY' | 'COD';
  status: OrderStatus;
  timeAgo: string;
  readyAt?: string;
  pickedUpAt?: string;
}

export async function GET() {
  try {
    const raw = await readFile(ORDERS_FILE, 'utf8');
    const orders = JSON.parse(raw) as CustomerSyncedOrder[];
    return NextResponse.json({ orders: Array.isArray(orders) ? orders : [] });
  } catch {
    return NextResponse.json({ orders: [] });
  }
}
