import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface GeocodeSuggestion {
  id: string;
  area: string;
  city: string;
  subtitle: string;
}

const LOCAL_SUGGESTIONS: GeocodeSuggestion[] = [
  {
    id: 'indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    subtitle: '100 Feet Road, Indiranagar, Bengaluru, Karnataka',
  },
  {
    id: 'church-street',
    area: 'Church Street',
    city: 'Bengaluru',
    subtitle: 'Church Street, Shanthala Nagar, Ashok Nagar, Bengaluru',
  },
  {
    id: 'koramangala',
    area: 'Koramangala',
    city: 'Bengaluru',
    subtitle: 'Koramangala 4th Block, Bengaluru, Karnataka',
  },
  {
    id: 'mg-road',
    area: 'MG Road',
    city: 'Bengaluru',
    subtitle: 'Mahatma Gandhi Road, Craig Park Layout, Bengaluru',
  },
];

interface NominatimItem {
  place_id?: number;
  display_name?: string;
  name?: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    road?: string;
    city?: string;
    town?: string;
    state_district?: string;
    state?: string;
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim() ?? '';
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  // Reverse geocode GPS coordinates
  if (lat && lng) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`,
        {
          headers: { 'User-Agent': 'GlassBite-FoodDelivery/1.0' },
          signal: AbortSignal.timeout(4500),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as NominatimItem;
        const addr = data.address ?? {};
        const area =
          addr.suburb ||
          addr.neighbourhood ||
          addr.road ||
          addr.city ||
          addr.town ||
          'Current Location';
        const city = addr.city || addr.town || addr.state_district || addr.state || 'India';
        return NextResponse.json({
          location: {
            id: `gps-${lat}-${lng}`,
            area,
            city,
            subtitle: data.display_name ?? `${area}, ${city}`,
          },
        });
      }
    } catch {
      // Fallback below
    }
    return NextResponse.json({
      location: LOCAL_SUGGESTIONS[0],
    });
  }

  if (q.length < 2) {
    return NextResponse.json({ suggestions: LOCAL_SUGGESTIONS });
  }

  const qLower = q.toLowerCase();
  const localMatches = LOCAL_SUGGESTIONS.filter(
    (s) =>
      s.area.toLowerCase().includes(qLower) ||
      s.city.toLowerCase().includes(qLower) ||
      s.subtitle.toLowerCase().includes(qLower),
  );

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&addressdetails=1&limit=5`,
      {
        headers: { 'User-Agent': 'GlassBite-FoodDelivery/1.0' },
        signal: AbortSignal.timeout(4500),
      },
    );
    if (res.ok) {
      const data = (await res.json()) as NominatimItem[];
      const remote: GeocodeSuggestion[] = data.map((item, idx) => {
        const addr = item.address ?? {};
        const area =
          item.name ||
          addr.suburb ||
          addr.neighbourhood ||
          addr.city ||
          addr.town ||
          q;
        const city =
          addr.city || addr.town || addr.state_district || addr.state || '';
        return {
          id: `nom-${item.place_id ?? idx}`,
          area,
          city: city || area,
          subtitle: item.display_name ?? `${area}, ${city}`,
        };
      });
      const merged = [
        ...localMatches,
        ...remote.filter(
          (r) =>
            !localMatches.some(
              (l) => l.area.toLowerCase() === r.area.toLowerCase(),
            ),
        ),
      ];
      return NextResponse.json({ suggestions: merged.slice(0, 6) });
    }
  } catch {
    // Offline/timeout fallback to local matches
  }

  return NextResponse.json({
    suggestions:
      localMatches.length > 0
        ? localMatches
        : [
            {
              id: `custom-${qLower.replace(/\s+/g, '-')}`,
              area: q,
              city: 'India',
              subtitle: `${q}, India`,
            },
          ],
  });
}
