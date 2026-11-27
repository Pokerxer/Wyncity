import { z } from 'zod';
export const states = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];
export function matchState(value: string) {
  const normalized = value.trim().replace(/\s+state$/i, '');
  if (
    /^(fct(?:\s*-\s*abuja)?|abuja|federal capital territory)$/i.test(normalized)
  )
    return 'FCT';
  return (
    states.find((state) => state.toLowerCase() === normalized.toLowerCase()) ||
    ''
  );
}
export const coordinateSchema = z
  .object({
    latitude: z.number().finite().min(-90).max(90),
    longitude: z.number().finite().min(-180).max(180),
  })
  .strict();
export const addressSchema = z.object({
  formatted: z.string().max(300),
  street: z.string().max(300),
  city: z.string().max(100),
  state: z.string().max(100),
  postcode: z.string().max(20),
  country: z.string().regex(/^(Nigeria|NG)$/i),
  lat: z.number().finite().min(-90).max(90),
  lon: z.number().finite().min(-180).max(180),
});
export type DeliveryAddress = z.infer<typeof addressSchema>;
export const predictionsSchema = z
  .array(
    z.object({
      place_id: z.string().min(1).max(256),
      description: z.string().max(500),
      structured_formatting: z.object({
        main_text: z.string().max(300),
        secondary_text: z.string().max(500).optional(),
      }),
    }),
  )
  .max(20);
export type Prediction = z.infer<typeof predictionsSchema>[number];
export async function deliveryRequest(
  action: string,
  params: Record<string, string>,
  signal?: AbortSignal,
) {
  const response = await fetch(
    '/api/delivery/' + action + '?' + new URLSearchParams(params),
    { signal, cache: 'no-store' },
  );
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      data.message ||
        'Location lookup is unavailable. Enter your address manually.',
    );
  return data as unknown;
}
