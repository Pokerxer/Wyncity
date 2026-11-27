import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@/lib/drinks';
import {
  addressSchema,
  predictionsSchema,
  states,
  matchState,
} from '@/lib/delivery-location';
import { failure, json } from '@/lib/route-utils';
export async function GET(
  request: Request,
  context: { params: Promise<{ action: string }> },
) {
  try {
    const site = request.headers.get('sec-fetch-site');
    if (site && !['same-origin', 'none'].includes(site))
      throw new ApiError('Request origin is not allowed.', 403);
    const { action } = await context.params;
    const query = Object.fromEntries(new URL(request.url).searchParams);
    let path: string;
    if (action === 'autocomplete') {
      const value = z
        .object({ input: z.string().trim().min(3).max(300) })
        .strict()
        .parse(query);
      path = '/api/places/autocomplete?' + new URLSearchParams(value);
    } else if (action === 'details') {
      const value = z
        .object({ place_id: z.string().min(1).max(256) })
        .strict()
        .parse(query);
      path = '/api/places/details?' + new URLSearchParams(value);
    } else if (action === 'reverse') {
      const value = z
        .object({
          lat: z.coerce.number().finite().min(-90).max(90),
          lon: z.coerce.number().finite().min(-180).max(180),
        })
        .strict()
        .parse(query);
      path =
        '/api/places/reverse?' +
        new URLSearchParams({ lat: String(value.lat), lon: String(value.lon) });
    } else if (action === 'lgas') {
      const value = z
        .object({ state: z.string().refine((state) => states.includes(state)) })
        .strict()
        .parse(query);
      path =
        '/api/shipping/lgas?' +
        new URLSearchParams({
          state:
            value.state === 'FCT' ? 'Federal Capital Territory' : value.state,
        });
    } else if (action === 'maps-script') {
      if (Object.keys(query).length)
        throw new ApiError('Invalid map request.', 400);
      path = '/api/places/maps-script?callback=__wynMapsReady&libraries=marker';
    } else throw new ApiError('Unknown delivery operation.', 404);
    const configured = process.env.DRINKSHARBOUR_API_URL;
    if (!configured)
      throw new ApiError(
        'Location lookup is not configured. Enter your address manually.',
        503,
      );
    const base = new URL(configured);
    if (!base.pathname.replace(/\/$/, '').endsWith('/api/integrations/v1'))
      throw new ApiError('Location lookup is unavailable.', 503);
    base.pathname =
      base.pathname.replace(/\/api\/integrations\/v1\/?$/, '') +
      path.split('?')[0];
    base.search = path.split('?')[1];
    const response = await fetch(base, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok)
      throw new ApiError(
        'Location lookup is unavailable. Enter your address manually.',
        503,
      );
    if (action === 'maps-script')
      return new NextResponse(await response.text(), {
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    const result = await response.json();
    if (!result.success)
      throw new ApiError(
        'Location lookup is unavailable. Enter your address manually.',
        503,
      );
    if (action === 'autocomplete')
      return json(predictionsSchema.parse(result.data));
    if (action === 'lgas')
      return json(
        z.array(z.string().min(1).max(100)).max(100).parse(result.data),
      );
    const address = addressSchema.parse(result.data);
    if (!matchState(address.state))
      throw new ApiError(
        'Choose a location in Nigeria or enter your address manually.',
        400,
      );
    return json(address);
  } catch (error) {
    return failure(
      error instanceof z.ZodError
        ? new ApiError(
            'Invalid location lookup. Check the address and try again.',
            400,
          )
        : error instanceof ApiError
          ? error
          : new ApiError(
              'Location lookup is unavailable. Enter your address manually.',
              503,
            ),
    );
  }
}
