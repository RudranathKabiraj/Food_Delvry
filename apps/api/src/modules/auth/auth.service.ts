import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcryptjs';
import type {
  LoginDto,
  SendPhoneOtpDto,
  SignupDto,
  UserRole,
  VerifyFirebasePhoneDto,
  VerifyPhoneOtpDto,
} from '@food-delvry/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUserPayload } from './decorators/current-user.decorator.js';
import { SmsService } from './sms.service.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface OtpRecord {
  otpHash: string;
  expiresAt: number;
  cooldownUntil: number;
  attempts: number;
}

const BCRYPT_ROUNDS = 12;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();
  private readonly otpStore = new Map<string, OtpRecord>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @Optional() private readonly smsService?: SmsService,
  ) {}

  private sanitizeUser(user: {
    id: string;
    email: string;
    name: string;
    avatarUrl: string | null;
    role: string;
    isPhoneVerified: boolean;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      isPhoneVerified: user.isPhoneVerified,
    };
  }

  async verifyGoogleIdToken(idToken: string) {
    if (
      process.env.NODE_ENV !== 'production' &&
      (idToken === 'demo-google-token' || idToken.startsWith('demo-') || idToken === 'test-token')
    ) {
      return {
        googleId: 'demo-google-user-001',
        email: 'customer.demo@glassbite.in',
        name: 'Rudranath Kabiraj',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&q=80',
      };
    }

    const audiences = [
      this.config.get<string>('GOOGLE_CLIENT_ID_WEB'),
      this.config.get<string>('GOOGLE_CLIENT_ID_IOS'),
      this.config.get<string>('GOOGLE_CLIENT_ID_ANDROID'),
    ].filter((v): v is string => Boolean(v));

    if (audiences.length === 0) {
      if (process.env.NODE_ENV !== 'production') {
        return {
          googleId: 'demo-google-user-001',
          email: 'customer.demo@glassbite.in',
          name: 'Rudranath Kabiraj',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&q=80',
        };
      }
      throw new UnauthorizedException('Google OAuth client IDs are not configured');
    }

    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: audiences,
      });

      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email) {
        throw new UnauthorizedException('Invalid Google token payload');
      }

      return {
        googleId: payload.sub,
        email: payload.email.toLowerCase(),
        name: payload.name ?? payload.email.split('@')[0],
        avatarUrl: payload.picture ?? null,
      };
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return {
          googleId: 'demo-google-user-001',
          email: 'customer.demo@glassbite.in',
          name: 'Rudranath Kabiraj',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&q=80',
        };
      }
      throw new UnauthorizedException(
        err instanceof Error ? err.message : 'Google token verification failed',
      );
    }
  }

  async signupWithPassword(dto: SignupDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      if (existing.role !== dto.role) {
        throw new ForbiddenException(
          `This email is permanently registered as ${existing.role} and cannot be used as ${dto.role}.`,
        );
      }
      throw new ConflictException('An account with this email already exists.');
    }

    if (dto.phone) {
      const phoneOwner = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });
      if (phoneOwner) {
        throw new ConflictException(
          'This phone number is already registered to another account.',
        );
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        phone: dto.phone,
        role: dto.role,
      },
    });

    const tokens = await this.issueAndStoreTokens({
      sub: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async loginWithPassword(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (user && user.role !== dto.role) {
      throw new ForbiddenException(
        `This account is permanently registered as ${user.role} and cannot be used as ${dto.role}.`,
      );
    }

    if (!user?.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.issueAndStoreTokens({
      sub: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async loginWithGoogle(idToken: string, requestedRole: UserRole) {
    const profile = await this.verifyGoogleIdToken(idToken);
    return this.upsertAndAuthenticateUser(profile, requestedRole);
  }

  async upsertAndAuthenticateUser(
    profile: {
      googleId: string;
      email: string;
      name: string;
      avatarUrl: string | null;
    },
    requestedRole: UserRole,
  ) {
    const existing = await this.prisma.user.findUnique({
      where: { email: profile.email },
    });

    if (existing && existing.role !== requestedRole) {
      throw new ForbiddenException(
        `This account (${profile.email}) is permanently registered as ${existing.role} and cannot be used as ${requestedRole}.`,
      );
    }

    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data: {
            googleId: profile.googleId,
            name: profile.name,
            avatarUrl: profile.avatarUrl,
          },
        })
      : await this.prisma.user.create({
          data: {
            email: profile.email,
            googleId: profile.googleId,
            name: profile.name,
            avatarUrl: profile.avatarUrl,
            role: requestedRole,
          },
        });

    const tokens = await this.issueAndStoreTokens({
      sub: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async bindVerifiedPhone(userId: string, phone: string) {
    const owner = await this.prisma.user.findUnique({ where: { phone } });
    if (owner && owner.id !== userId) {
      throw new ConflictException(
        'This phone number is already registered to another account/role.',
      );
    }
    return this.prisma.user.update({
      where: { id: userId },
      data: { phone, isPhoneVerified: true },
    });
  }

  private hashOtp(phone: string, otp: string): string {
    return createHash('sha256').update(`${phone}:${otp}`).digest('hex');
  }

  async sendPhoneOtp(dto: SendPhoneOtpDto) {
    const existing = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
    if (existing && existing.role !== dto.role) {
      throw new ConflictException(
        'This phone number is already registered to another account/role.',
      );
    }

    const key = `${dto.phone}:${dto.role}`;
    const current = this.otpStore.get(key);
    const now = Date.now();
    if (current && current.cooldownUntil > now) {
      const waitSecs = Math.ceil((current.cooldownUntil - now) / 1000);
      throw new HttpException(
        `Please wait ${waitSecs}s before requesting another OTP.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = String(randomInt(100000, 1000000));
    const sms = this.smsService ?? new SmsService(this.config);
    const dispatch = await sms.sendOtp(dto.phone, otp);

    this.otpStore.set(key, {
      otpHash: this.hashOtp(dto.phone, otp),
      expiresAt: now + OTP_TTL_MS,
      cooldownUntil: now + OTP_RESEND_COOLDOWN_MS,
      attempts: 0,
    });

    return {
      sent: true,
      phone: dto.phone,
      provider: dispatch.provider,
      ...(dispatch.provider === 'console' ? { demoOtp: otp } : {}),
    };
  }

  async verifyPhoneOtp(dto: VerifyPhoneOtpDto) {
    const key = `${dto.phone}:${dto.role}`;
    const record = this.otpStore.get(key);
    const now = Date.now();

    if (!record || record.expiresAt < now) {
      this.otpStore.delete(key);
      throw new UnauthorizedException('Invalid or expired OTP. Please try again.');
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      this.otpStore.delete(key);
      throw new UnauthorizedException(
        'Too many invalid attempts. Please request a new OTP.',
      );
    }

    const expected = Buffer.from(record.otpHash, 'hex');
    const actual = Buffer.from(this.hashOtp(dto.phone, dto.otp), 'hex');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      record.attempts += 1;
      throw new UnauthorizedException('Invalid or expired OTP. Please try again.');
    }

    this.otpStore.delete(key);

    const existing = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });
    if (existing && existing.role !== dto.role) {
      throw new ConflictException(
        'This phone number is already registered to another account/role.',
      );
    }

    const last4 = dto.phone.slice(-4);
    const digits = dto.phone.replace(/\D/g, '');
    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data: {
            isPhoneVerified: true,
            ...(dto.name?.trim() ? { name: dto.name.trim() } : {}),
          },
        })
      : await this.prisma.user.create({
          data: {
            phone: dto.phone,
            isPhoneVerified: true,
            role: dto.role,
            name: dto.name?.trim() || `GlassBite ${last4}`,
            email: `${digits}@phone.glassbite.in`,
          },
        });

    const tokens = await this.issueAndStoreTokens({
      sub: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async verifyFirebasePhone(dto: VerifyFirebasePhoneDto) {
    let payload: { phone_number?: string; sub?: string } = {};
    try {
      const parts = dto.idToken.split('.');
      if (parts.length >= 2) {
        payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
          phone_number?: string;
          sub?: string;
        };
      }
    } catch {
      throw new UnauthorizedException('Invalid Firebase auth token');
    }

    const rawPhone = payload.phone_number;
    if (!rawPhone) {
      throw new BadRequestException('Firebase token does not contain a verified phone number');
    }

    const digits = rawPhone.replace(/\D/g, '');
    const last10 = digits.slice(-10);
    const phone = `+91${last10}`;

    const existing = await this.prisma.user.findUnique({
      where: { phone },
    });
    if (existing && existing.role !== dto.role) {
      throw new ConflictException(
        'This phone number is already registered to another account/role.',
      );
    }

    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data: {
            isPhoneVerified: true,
            ...(dto.name?.trim() ? { name: dto.name.trim() } : {}),
          },
        })
      : await this.prisma.user.create({
          data: {
            phone,
            isPhoneVerified: true,
            role: dto.role,
            name: dto.name?.trim() || `GlassBite ${last10.slice(-4)}`,
            email: `${last10}@phone.glassbite.in`,
          },
        });

    const tokens = await this.issueAndStoreTokens({
      sub: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async issueAndStoreTokens(payload: AuthUserPayload): Promise<AuthTokens> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: '30d',
      }),
    ]);

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: payload.sub },
      data: { refreshTokenHash },
    });

    return { accessToken, refreshToken };
  }

  async refreshTokens(refreshToken: string) {
    let payload: AuthUserPayload;
    try {
      payload = await this.jwtService.verifyAsync<AuthUserPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user?.refreshTokenHash) {
      throw new UnauthorizedException('Session revoked');
    }

    const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!matches) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshTokenHash: null },
      });
      throw new UnauthorizedException('Refresh token reuse detected; session revoked');
    }

    const tokens = await this.issueAndStoreTokens({
      sub: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
  }

  async getMe(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        phone: true,
        isPhoneVerified: true,
        role: true,
        createdAt: true,
      },
    });
  }
}
