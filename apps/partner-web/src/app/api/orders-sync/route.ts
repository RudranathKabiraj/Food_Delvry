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

const DEFAULT_ORDERS: SyncedOrder[] = [
  {
    id: 'ord-1',
    orderNumber: 'GB-9821A',
    pickupPin: '4821',
    customerName: 'Aarav Sharma',
    dropAddress: '18 Koramangala 4th Block',
    restaurantName: 'Glasshouse Bistro',
    restaurantAddress: '12 Church Street, Bengaluru',
    items: [
      {
        itemCode: 'ITEM-9821A-1',
        name: 'Truffle Mushroom Risotto Bowl (Large)',
        quantity: 1,
        packed: false,
      },
      {
        itemCode: 'ITEM-9821A-2',
        name: 'Garlic Herb Sourdough',
        quantity: 2,
        packed: false,
      },
    ],
    itemsSummary: '1x Truffle Mushroom Risotto Bowl (Large), 2x Garlic Herb Sourdough',
    totalPaise: 50900,
    paymentMethod: 'RAZORPAY',
    status: 'PLACED',
    timeAgo: '1 min ago',
  },
  {
    id: 'ord-2',
    orderNumber: 'GB-9820F',
    pickupPin: '7394',
    customerName: 'Diya Nair',
    dropAddress: '42 Indiranagar 100 Feet Rd',
    restaurantName: 'Glasshouse Bistro',
    restaurantAddress: '12 Church Street, Bengaluru',
    items: [
      {
        itemCode: 'ITEM-9820F-1',
        name: 'Smoked Peri-Peri Chicken Bowl',
        quantity: 2,
        packed: true,
      },
    ],
    itemsSummary: '2x Smoked Peri-Peri Chicken Bowl',
    totalPaise: 81800,
    paymentMethod: 'COD',
    status: 'PREPARING',
    timeAgo: '6 mins ago',
  },
];

async function readOrders(): Promise<SyncedOrder[]> {
  try {
    const raw = await readFile(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as SyncedOrder[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fall back to defaults
  }
  return DEFAULT_ORDERS;
}

export async function GET() {
  const orders = await readOrders();
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action?: 'update_status' | 'toggle_item_packed' | 'reset';
    id?: string;
    status?: OrderStatus;
    itemCode?: string;
  };

  if (body.action === 'reset') {
    await writeFile(ORDERS_FILE, JSON.stringify(DEFAULT_ORDERS, null, 2), 'utf8');
    return NextResponse.json({ orders: DEFAULT_ORDERS });
  }

  const current = await readOrders();
  const next = current.map((order) => {
    if (order.id !== body.id) return order;

    if (body.action === 'toggle_item_packed' && body.itemCode) {
      return {
        ...order,
        items: order.items.map((item) =>
          item.itemCode === body.itemCode
            ? { ...item, packed: !item.packed }
            : item,
        ),
      };
    }

    if (body.status) {
      const now = new Date().toISOString();
      return {
        ...order,
        status: body.status,
        ...(body.status === 'READY_FOR_PICKUP'
          ? {
              readyAt: now,
              items: order.items.map((item) => ({ ...item, packed: true })),
            }
          : {}),
        ...(body.status === 'OUT_FOR_DELIVERY' ? { pickedUpAt: now } : {}),
      };
    }

    return order;
  });

  await writeFile(ORDERS_FILE, JSON.stringify(next, null, 2), 'utf8');
  return NextResponse.json({ orders: next });
}
