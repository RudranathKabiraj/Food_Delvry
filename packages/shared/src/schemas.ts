import { z } from 'zod';
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  USER_ROLES,
} from './order-state-machine.js';

export const GoogleAuthSchema = z.object({
  idToken: z.string().min(1),
  role: z.enum(USER_ROLES).default('CUSTOMER'),
});

export type GoogleAuthDto = z.infer<typeof GoogleAuthSchema>;

export const StrongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password too long')
  .regex(/[A-Z]/, 'Must include an uppercase letter')
  .regex(/[a-z]/, 'Must include a lowercase letter')
  .regex(/[0-9]/, 'Must include a number')
  .regex(/[^A-Za-z0-9]/, 'Must include a special character');

export const SignupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: StrongPasswordSchema,
  phone: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$/, 'Invalid phone number')
    .optional(),
  role: z.enum(USER_ROLES).default('CUSTOMER'),
});

export type SignupDto = z.infer<typeof SignupSchema>;

export const LoginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(128),
  role: z.enum(USER_ROLES).default('CUSTOMER'),
});

export type LoginDto = z.infer<typeof LoginSchema>;

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const last10 =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits;
  if (!/^[6-9]\d{9}$/.test(last10)) {
    return null;
  }
  return `+91${last10}`;
}

export const IndianPhoneSchema = z
  .string()
  .trim()
  .transform((val, ctx) => {
    const normalized = normalizeIndianPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid 10-digit Indian mobile number (+91)',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const SendPhoneOtpSchema = z.object({
  phone: IndianPhoneSchema,
  role: z.enum(USER_ROLES).default('CUSTOMER'),
});

export type SendPhoneOtpDto = z.infer<typeof SendPhoneOtpSchema>;

export const VerifyPhoneOtpSchema = z.object({
  phone: IndianPhoneSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(USER_ROLES).default('CUSTOMER'),
});

export type VerifyPhoneOtpDto = z.infer<typeof VerifyPhoneOtpSchema>;

export const VerifyFirebasePhoneSchema = z.object({
  idToken: z.string().min(10),
  role: z.enum(USER_ROLES).default('CUSTOMER'),
  name: z.string().trim().min(2).max(80).optional(),
});

export type VerifyFirebasePhoneDto = z.infer<typeof VerifyFirebasePhoneSchema>;

export const AddressSchema = z.object({
  label: z.string().min(1).max(32),
  fullAddress: z.string().min(5).max(300),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  instructions: z.string().max(200).optional(),
  isDefault: z.boolean().optional(),
});

export type AddressDto = z.infer<typeof AddressSchema>;

export const CartItemInputSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  variantId: z.string().optional(),
  addonIds: z.array(z.string()).default([]),
});

export const CreateOrderSchema = z.object({
  restaurantId: z.string().min(1),
  addressId: z.string().min(1),
  items: z.array(CartItemInputSchema).min(1),
  paymentMethod: z.enum(PAYMENT_METHODS),
  couponCode: z.string().trim().max(32).optional(),
  cookingInstructions: z.string().max(250).optional(),
});

export type CreateOrderDto = z.infer<typeof CreateOrderSchema>;

export const VerifyRazorpayPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export type VerifyRazorpayPaymentDto = z.infer<typeof VerifyRazorpayPaymentSchema>;

export const RiderLocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export type RiderLocationDto = z.infer<typeof RiderLocationSchema>;

export { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES, USER_ROLES };
