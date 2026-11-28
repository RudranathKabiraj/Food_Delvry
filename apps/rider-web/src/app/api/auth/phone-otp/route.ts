import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const OTP_STORE = new Map<string, { otp: string; expiresAt: number }>();

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action?: 'send' | 'verify';
    phone?: string;
    otp?: string;
    name?: string;
    role?: 'CUSTOMER' | 'SHOPKEEPER' | 'RIDER';
  };

  const digits = (body.phone ?? '').replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) {
    return NextResponse.json(
      { message: 'Enter a valid 10-digit mobile number' },
      { status: 400 },
    );
  }

  if (body.action === 'send') {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    OTP_STORE.set(digits, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    return NextResponse.json({
      sent: true,
      phone: `+91 ${digits}`,
      demoOtp: otp,
    });
  }

  if (body.action === 'verify') {
    const record = OTP_STORE.get(digits);
    const submitted = (body.otp ?? '').trim();
    if (!record || record.expiresAt < Date.now() || record.otp !== submitted) {
      return NextResponse.json(
        { message: 'Invalid or expired OTP. Please try again.' },
        { status: 401 },
      );
    }
    OTP_STORE.delete(digits);
    const role = body.role ?? 'CUSTOMER';
    return NextResponse.json({
      user: {
        id: `phone-${digits}`,
        email: `${digits}@mobile.glassbite.in`,
        name: body.name?.trim() || `Guest ${digits.slice(-4)}`,
        role,
      },
      accessToken: `otp-token-${digits}-${Date.now()}`,
    });
  }

  return NextResponse.json({ message: 'Invalid action' }, { status: 400 });
}
