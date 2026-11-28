import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Reflector } from '@nestjs/core';
import { ForbiddenException } from '@nestjs/common';
import { RolesGuard } from './guards/roles.guard.js';

describe('RolesGuard', () => {
  it('allows access when no roles metadata is set', () => {
    const reflector = {
      getAllAndOverride: () => undefined,
    } as unknown as Reflector;

    const guard = new RolesGuard(reflector);
    const ctx = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => ({}) }),
    } as never;

    assert.equal(guard.canActivate(ctx), true);
  });

  it('allows access when user has matching role and blocks otherwise', () => {
    const reflector = {
      getAllAndOverride: () => ['SHOPKEEPER'],
    } as unknown as Reflector;

    const guard = new RolesGuard(reflector);
    const allowedCtx = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: { sub: '1', email: 'a@b.com', role: 'SHOPKEEPER' } }),
      }),
    } as never;

    const blockedCtx = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: { sub: '2', email: 'c@d.com', role: 'CUSTOMER' } }),
      }),
    } as never;

    assert.equal(guard.canActivate(allowedCtx), true);
    assert.throws(() => guard.canActivate(blockedCtx), ForbiddenException);
  });
});
