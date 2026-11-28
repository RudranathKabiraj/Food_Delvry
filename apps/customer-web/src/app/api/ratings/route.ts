import { NextResponse } from 'next/server';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const RATINGS_FILE = path.resolve(process.cwd(), '../../.demo-ratings-state.json');

export interface RatingAggregate {
  ratingSum: number;
  ratingCount: number;
  ratingAvg: number;
}

export interface SubmittedReview {
  id: string;
  orderId: string;
  restaurantId: string;
  items: { menuItemId: string; name: string; rating: number }[];
  deliveryRating?: number;
  comment?: string;
  createdAt: string;
}

export interface RatingsState {
  dishes: Record<string, RatingAggregate>;
  restaurants: Record<string, RatingAggregate>;
  reviews: SubmittedReview[];
}

const DEFAULT_STATE: RatingsState = {
  dishes: {},
  restaurants: {},
  reviews: [],
};

async function readRatings(): Promise<RatingsState> {
  try {
    const raw = await readFile(RATINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<RatingsState>;
    return {
      dishes: parsed.dishes ?? {},
      restaurants: parsed.restaurants ?? {},
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function addRatingO1(
  current: RatingAggregate | undefined,
  rating: number,
): RatingAggregate {
  const prevSum = current?.ratingSum ?? 0;
  const prevCount = current?.ratingCount ?? 0;
  const ratingSum = prevSum + rating;
  const ratingCount = prevCount + 1;
  const ratingAvg = Math.round((ratingSum / ratingCount) * 10) / 10;
  return { ratingSum, ratingCount, ratingAvg };
}

export async function GET() {
  const state = await readRatings();
  return NextResponse.json(state);
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action?: 'submit' | 'reset';
    orderId?: string;
    restaurantId?: string;
    items?: { menuItemId: string; name: string; rating: number }[];
    deliveryRating?: number;
    comment?: string;
  };

  if (body.action === 'reset') {
    await writeFile(RATINGS_FILE, JSON.stringify(DEFAULT_STATE, null, 2), 'utf8');
    return NextResponse.json(DEFAULT_STATE);
  }

  if (
    !body.orderId ||
    !body.restaurantId ||
    !Array.isArray(body.items) ||
    body.items.length === 0
  ) {
    return NextResponse.json(
      { error: 'orderId, restaurantId, and items are required' },
      { status: 400 },
    );
  }

  const validItems = body.items.map((item) => ({
    menuItemId: item.menuItemId,
    name: item.name,
    rating: Math.min(5, Math.max(1, Math.round(Number(item.rating) || 5))),
  }));

  const state = await readRatings();
  const nextDishes = { ...state.dishes };

  for (const item of validItems) {
    nextDishes[item.menuItemId] = addRatingO1(
      nextDishes[item.menuItemId],
      item.rating,
    );
  }

  const orderAvg =
    validItems.reduce((sum, item) => sum + item.rating, 0) / validItems.length;
  const nextRestaurants = {
    ...state.restaurants,
    [body.restaurantId]: addRatingO1(
      state.restaurants[body.restaurantId],
      orderAvg,
    ),
  };

  const review: SubmittedReview = {
    id: `rev-${Date.now()}`,
    orderId: body.orderId,
    restaurantId: body.restaurantId,
    items: validItems,
    deliveryRating: body.deliveryRating,
    comment: body.comment?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  const nextState: RatingsState = {
    dishes: nextDishes,
    restaurants: nextRestaurants,
    reviews: [review, ...state.reviews.filter((r) => r.orderId !== body.orderId)],
  };

  await writeFile(RATINGS_FILE, JSON.stringify(nextState, null, 2), 'utf8');
  return NextResponse.json(nextState);
}
