import { z } from 'zod';
const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(254);
const password = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(128)
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    'Use uppercase, lowercase, a number and a special character (@$!%*?&).',
  );
const matchingPasswords = { password, confirmPassword: z.string() };
const schemas = {
  'sign-in': z
    .object({
      email,
      password: z.string().min(1, 'Enter your password.').max(128),
    })
    .strict(),
  'sign-up': z
    .object({
      ...matchingPasswords,
      email,
      firstName: z.string().trim().min(1, 'Enter your first name.').max(50),
      lastName: z.string().trim().min(1, 'Enter your last name.').max(50),
    })
    .strict()
    .refine((v) => v.password === v.confirmPassword, {
      message: 'Passwords do not match.',
      path: ['confirmPassword'],
    }),
  'forgot-password': z.object({ email }).strict(),
  'resend-verification': z.object({ email }).strict(),
  'verify-email': z
    .object({
      email,
      code: z.string().regex(/^\d{6}$/, 'Enter the six-digit code.'),
    })
    .strict(),
  mfa: z.object({ code: z.string().min(6).max(8) }).strict(),
  'reset-password': z
    .object({
      ...matchingPasswords,
      token: z
        .string()
        .min(1, 'Open the reset link from your email.')
        .max(256)
        .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid reset link.'),
    })
    .strict()
    .refine((v) => v.password === v.confirmPassword, {
      message: 'Passwords do not match.',
      path: ['confirmPassword'],
    }),
  'sign-out': z.object({}).strict(),
};
export type AuthAction = keyof typeof schemas;
export function authInput(
  action: string,
  value: unknown,
): Record<string, string> {
  if (!Object.hasOwn(schemas, action))
    throw new Error('Unknown account operation.');
  const result = schemas[action as AuthAction].parse(value);
  const { confirmPassword, ...body } = result as Record<string, string>;
  return body;
}
const profile = z.object({
  _id: z.string().optional(),
  id: z.string().optional(),
  firstName: z.string(),
  lastName: z.string().optional(),
  email,
  phone: z.string().optional(),
  role: z.literal('customer'),
  isEmailVerified: z.boolean().optional(),
  status: z.string().optional(),
});
export function publicCustomer(value: unknown) {
  const p = profile.parse(value);
  if (p.status && p.status !== 'active')
    throw new Error('This account is not active.');
  return {
    id: p._id || p.id || '',
    firstName: p.firstName,
    lastName: p.lastName || '',
    email: p.email,
    phone: p.phone || '',
    isEmailVerified: p.isEmailVerified === true,
  };
}
export type Customer = ReturnType<typeof publicCustomer>;
export function safeReturn(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[\\\x00-\x20]/.test(value) ||
    value.length > 2000
  )
    return '/account';
  try {
    const decoded = decodeURIComponent(value);
    if (/[\\\x00-\x20]/.test(decoded) || decoded.startsWith('//'))
      return '/account';
    const url = new URL(value, 'https://store.invalid');
    if (
      url.origin !== 'https://store.invalid' ||
      /^\/(?:api|sign-in|sign-up|verify-email|forgot-password|reset-password)(?:\/|$)/.test(
        url.pathname,
      )
    )
      return '/account';
    return url.pathname + url.search + url.hash;
  } catch {
    return '/account';
  }
}
