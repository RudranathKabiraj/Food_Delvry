import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';

describe('AuthService Security & Isolation', () => {
  it('blocks a CUSTOMER email from logging in as RIDER or SHOPKEEPER', async () => {
    const fakePrisma = {
      user: {
        findUnique: async () => ({
          id: 'user-1',
          email: 'x@gmail.com',
          role: 'CUSTOMER',
        }),
      },
    } as never;

    const service = new AuthService(fakePrisma, {} as never, {} as never);
    const profile = {
      googleId: 'g-1',
      email: 'x@gmail.com',
      name: 'User X',
      avatarUrl: null,
    };

    await assert.rejects(
      () => service.upsertAndAuthenticateUser(profile, 'RIDER'),
      ForbiddenException,
    );
    await assert.rejects(
      () => service.upsertAndAuthenticateUser(profile, 'SHOPKEEPER'),
      ForbiddenException,
    );
  });

  it('rejects binding a phone number already verified on another account', async () => {
    const fakePrisma = {
      user: {
        findUnique: async () => ({
          id: 'user-customer',
          phone: '+919999999901',
          role: 'CUSTOMER',
        }),
      },
    } as never;

    const service = new AuthService(fakePrisma, {} as never, {} as never);
    await assert.rejects(
      () => service.bindVerifiedPhone('user-rider', '+919999999901'),
      ConflictException,
    );
  });

  it('rejects wrong password with generic UnauthorizedException', async () => {
    const hash = await bcrypt.hash('Correct@123', 4);
    const fakePrisma = {
      user: {
        findUnique: async () => ({
          id: 'user-1',
          email: 'x@gmail.com',
          role: 'CUSTOMER',
          passwordHash: hash,
        }),
      },
    } as never;

    const service = new AuthService(fakePrisma, {} as never, {} as never);
    await assert.rejects(
      () =>
        service.loginWithPassword({
          email: 'x@gmail.com',
          password: 'WrongPassword!1',
          role: 'CUSTOMER',
        }),
      UnauthorizedException,
    );
  });

  it('revokes session on refresh token reuse detection', async () => {
    let revokedUserId: string | null = null;
    const validHash = await bcrypt.hash('latest-refresh-token', 4);

    const fakePrisma = {
      user: {
        findUnique: async () => ({
          id: 'user-1',
          email: 'x@gmail.com',
          role: 'CUSTOMER',
          refreshTokenHash: validHash,
        }),
        update: async (args: { where: { id: string }; data: { refreshTokenHash: null } }) => {
          revokedUserId = args.where.id;
          return {};
        },
      },
    } as never;

    const fakeJwt = {
      verifyAsync: async () => ({ sub: 'user-1', email: 'x@gmail.com', role: 'CUSTOMER' }),
    } as never;

    const fakeConfig = {
      getOrThrow: () => 'test-secret',
    } as never;

    const service = new AuthService(fakePrisma, fakeJwt, fakeConfig);
    await assert.rejects(
      () => service.refreshTokens('stolen-old-refresh-token'),
      UnauthorizedException,
    );
    assert.equal(revokedUserId, 'user-1');
  });

  it('sends and verifies +91 phone OTP and issues JWT tokens', async () => {
    let createdPhone: string | null = null;
    const fakePrisma = {
      user: {
        findUnique: async () => null,
        create: async (args: { data: { phone: string; name: string; email: string; role: string } }) => {
          createdPhone = args.data.phone;
          return {
            id: 'user-phone-1',
            email: args.data.email,
            name: args.data.name,
            avatarUrl: null,
            role: args.data.role,
            isPhoneVerified: true,
          };
        },
        update: async () => ({}),
      },
    } as never;

    const fakeJwt = {
      signAsync: async () => 'jwt-token',
    } as never;

    const fakeConfig = {
      get: () => undefined,
      getOrThrow: () => 'test-secret',
    } as never;

    const service = new AuthService(fakePrisma, fakeJwt, fakeConfig);
    const sendRes = await service.sendPhoneOtp({
      phone: '+919876543210',
      role: 'CUSTOMER',
    });

    assert.equal(sendRes.sent, true);
    assert.equal(sendRes.provider, 'console');
    assert.ok(sendRes.demoOtp);

    // Wrong OTP should fail
    await assert.rejects(
      () =>
        service.verifyPhoneOtp({
          phone: '+919876543210',
          otp: '000000',
          role: 'CUSTOMER',
        }),
      UnauthorizedException,
    );

    // Correct OTP should create user and issue tokens
    const verifyRes = await service.verifyPhoneOtp({
      phone: '+919876543210',
      otp: sendRes.demoOtp,
      name: 'Aarav',
      role: 'CUSTOMER',
    });

    assert.equal(createdPhone, '+919876543210');
    assert.equal(verifyRes.user.isPhoneVerified, true);
    assert.equal(verifyRes.accessToken, 'jwt-token');
  });
});
