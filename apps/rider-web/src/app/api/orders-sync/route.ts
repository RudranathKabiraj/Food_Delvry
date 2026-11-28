import { NextResponse } from 'next/server';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { OrderStatus } from '@food-delvry/shared';

export const dynamic = 'force-dynamic';

const ORDERS_FILE = path.resolve(process.cwd(), '../../.demo-orders-state.json');

export interface SyncedOrderItem {
  itemCode: string;
  name: string;
  quantity: number;
  packed?: boolean;
}

export interface AssignedRiderInfo {
  name: string;
  phone: string;
  vehicleNumber: string;
  acceptedAt: string;
}

export interface SyncedOrder {
  id: string;
  orderNumber: string;
  pickupPin: string;
  customerName: string;
  dropAddress: string;
  restaurantName: string;
  restaurantAddress: string;
  items: SyncedOrderItem[];
  itemsSummary: string;
  totalPaise: number;
  paymentMethod: 'RAZORPAY' | 'COD';
  status: OrderStatus;
  timeAgo: string;
  readyAt?: string;
  pickedUpAt?: string;
  assignedRider?: AssignedRiderInfo;
}

async function readOrders(): Promise<SyncedOrder[]> {
  try {
    const raw = await readFile(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as SyncedOrder[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fall back to empty until partner initializes
  }
  return [];
}

export async function GET() {
  const orders = await readOrders();
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    id?: string;
    status?: OrderStatus;
    assignedRider?: AssignedRiderInfo;
  };
  const current = await readOrders();
  const next = current.map((order) => {
    if (order.id !== body.id) return order;
    return {
      ...order,
      ...(body.assignedRider ? { assignedRider: body.assignedRider } : {}),
      ...(body.status ? { status: body.status } : {}),
      ...(body.status === 'OUT_FOR_DELIVERY'
        ? { pickedUpAt: new Date().toISOString() }
        : {}),
    };
  });
  await writeFile(ORDERS_FILE, JSON.stringify(next, null, 2), 'utf8');
  return NextResponse.json({ orders: next });
}
