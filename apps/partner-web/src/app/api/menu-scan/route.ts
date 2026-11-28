import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface ScannedDish {
  name: string;
  priceRupees: number;
  isVeg: boolean;
}

const FALLBACK_SCANNED: ScannedDish[] = [
  { name: 'Wood-Fired Burrata Pizza', priceRupees: 449, isVeg: true },
  { name: 'Crispy Lotus Stem Honey Chilli', priceRupees: 279, isVeg: true },
  { name: 'Grilled Herb Butter Salmon', priceRupees: 629, isVeg: false },
];

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get('image');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Menu image is required' }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      source: 'demo-ocr',
      items: FALLBACK_SCANNED,
    });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString('base64');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Extract all food menu items from this menu photo as a JSON array of objects: [{"name": string, "priceRupees": number, "isVeg": boolean}]. Return ONLY valid JSON.',
                },
                {
                  inline_data: {
                    mime_type: file.type || 'image/jpeg',
                    data: base64,
                  },
                },
              ],
            },
          ],
        }),
      },
    );

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const items = JSON.parse(cleaned) as ScannedDish[];
    return NextResponse.json({ source: 'gemini-vision', items });
  } catch {
    return NextResponse.json({
      source: 'demo-ocr',
      items: FALLBACK_SCANNED,
    });
  }
}
