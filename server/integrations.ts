import type {CourierProvider, PaymentMethod} from './types.js';

export interface GatewayStatus {
  method: PaymentMethod;
  label: string;
  configured: boolean;
  mode: 'LIVE_COD' | 'REQUIRES_CREDENTIALS';
  note: string;
}

export function getPaymentGatewayStatuses(): GatewayStatus[] {
  const bkashReady = Boolean(
    process.env.BKASH_APP_KEY &&
      process.env.BKASH_APP_SECRET &&
      process.env.BKASH_USERNAME &&
      process.env.BKASH_PASSWORD,
  );
  const nagadReady = Boolean(
    process.env.NAGAD_MERCHANT_ID && process.env.NAGAD_PUBLIC_KEY && process.env.NAGAD_PRIVATE_KEY,
  );
  const sslReady = Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASS);

  return [
    {
      method: 'COD',
      label: 'Cash on Delivery',
      configured: true,
      mode: 'LIVE_COD',
      note: 'Pay upon delivery anywhere in Bangladesh.',
    },
    {
      method: 'BKASH',
      label: 'bKash',
      configured: bkashReady,
      mode: bkashReady ? 'REQUIRES_CREDENTIALS' : 'REQUIRES_CREDENTIALS',
      note: bkashReady
        ? 'Credentials detected; connect sandbox/live callback handler before accepting real charges.'
        : 'Disabled until bKash merchant credentials are configured in environment variables.',
    },
    {
      method: 'NAGAD',
      label: 'Nagad',
      configured: nagadReady,
      mode: 'REQUIRES_CREDENTIALS',
      note: nagadReady
        ? 'Credentials detected; verify merchant callback signature before live capture.'
        : 'Disabled until Nagad merchant credentials are configured.',
    },
    {
      method: 'SSLCOMMERZ',
      label: 'SSLCommerz (Cards / MFS)',
      configured: sslReady,
      mode: 'REQUIRES_CREDENTIALS',
      note: sslReady
        ? 'Store ID detected; complete IPN webhook verification before live capture.'
        : 'Disabled until SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASS are configured.',
    },
  ];
}

export interface CourierStatus {
  provider: CourierProvider;
  label: string;
  configured: boolean;
  note: string;
}

export function getCourierStatuses(): CourierStatus[] {
  const pathaoReady = Boolean(
    process.env.PATHAO_CLIENT_ID && process.env.PATHAO_CLIENT_SECRET && process.env.PATHAO_USERNAME,
  );
  const sundarbanReady = Boolean(process.env.SUNDARBAN_API_KEY);

  return [
    {
      provider: 'MANUAL',
      label: 'Manual Delivery / In-House Dispatch',
      configured: true,
      note: 'Active fulfillment option with admin-assigned tracking numbers.',
    },
    {
      provider: 'PATHAO',
      label: 'Pathao Courier',
      configured: pathaoReady,
      note: pathaoReady
        ? 'Credentials present; verify pickup store ID before automated booking.'
        : 'Uses manual fulfillment until Pathao API credentials are configured.',
    },
    {
      provider: 'SUNDARBAN',
      label: 'Sundarban Courier',
      configured: sundarbanReady,
      note: sundarbanReady
        ? 'Credentials present.'
        : 'Uses manual fulfillment until SUNDARBAN_API_KEY is configured.',
    },
  ];
}

export const BD_DIVISIONS: Record<string, string[]> = {
  Dhaka: ['Dhaka', 'Gazipur', 'Narayanganj', 'Tangail', 'Narsingdi', 'Manikganj', 'Munshiganj'],
  Chattogram: ['Chattogram', "Cox's Bazar", 'Cumilla', 'Feni', 'Noakhali', 'Brahmanbaria'],
  Sylhet: ['Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  Rajshahi: ['Rajshahi', 'Bogura', 'Pabna', 'Naogaon', 'Sirajganj'],
  Khulna: ['Khulna', 'Jashore', 'Satkhira', 'Kushtia'],
  Barishal: ['Barishal', 'Patuakhali', 'Bhola'],
  Rangpur: ['Rangpur', 'Dinajpur', 'Nilphamari', 'Gaibandha'],
  Mymensingh: ['Mymensingh', 'Jamalpur', 'Netrokona'],
};
