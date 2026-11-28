export interface PricedLineItem {
  unitPricePaise: number;
  addonsTotalPaise?: number;
  quantity: number;
}

export interface OrderQuoteInput {
  items: PricedLineItem[];
  deliveryFeePaise: number;
  platformFeePaise: number;
  packagingFeePaise?: number;
  discountPaise?: number;
  taxRateBps?: number; // Basis points, e.g. 500 = 5% GST
}

export interface OrderQuoteResult {
  subtotalPaise: number;
  taxPaise: number;
  deliveryFeePaise: number;
  platformFeePaise: number;
  packagingFeePaise: number;
  discountPaise: number;
  totalPaise: number;
}

export const MAX_COD_ORDER_PAISE = 200_000; // ₹2,000.00

/**
 * Calculates an order bill breakdown strictly in integer paise.
 */
export function calculateOrderQuote(input: OrderQuoteInput): OrderQuoteResult {
  if (input.items.length === 0) {
    throw new Error('Cannot calculate quote for an empty cart');
  }

  const subtotalPaise = input.items.reduce((sum, item) => {
    if (item.quantity <= 0 || !Number.isInteger(item.quantity)) {
      throw new Error('Item quantity must be a positive integer');
    }
    if (item.unitPricePaise < 0 || !Number.isInteger(item.unitPricePaise)) {
      throw new Error('Item unitPricePaise must be a non-negative integer');
    }
    const addons = item.addonsTotalPaise ?? 0;
    if (addons < 0 || !Number.isInteger(addons)) {
      throw new Error('Item addonsTotalPaise must be a non-negative integer');
    }
    return sum + (item.unitPricePaise + addons) * item.quantity;
  }, 0);

  const packagingFeePaise = input.packagingFeePaise ?? 0;
  const rawDiscount = input.discountPaise ?? 0;
  const discountPaise = Math.min(Math.max(0, rawDiscount), subtotalPaise);

  const taxableAmount = subtotalPaise - discountPaise;
  const taxRateBps = input.taxRateBps ?? 500; // Default 5% restaurant GST
  const taxPaise = Math.round((taxableAmount * taxRateBps) / 10_000);

  const totalPaise =
    taxableAmount +
    taxPaise +
    input.deliveryFeePaise +
    input.platformFeePaise +
    packagingFeePaise;

  return {
    subtotalPaise,
    taxPaise,
    deliveryFeePaise: input.deliveryFeePaise,
    platformFeePaise: input.platformFeePaise,
    packagingFeePaise,
    discountPaise,
    totalPaise,
  };
}

/**
 * Checks whether Cash on Delivery (COD) is allowed for a given order total and user state.
 */
export function isCodEligible(params: {
  totalPaise: number;
  isPhoneVerified: boolean;
  isCodBlocked?: boolean;
}): boolean {
  if (params.isCodBlocked) return false;
  if (!params.isPhoneVerified) return false;
  return params.totalPaise > 0 && params.totalPaise <= MAX_COD_ORDER_PAISE;
}
