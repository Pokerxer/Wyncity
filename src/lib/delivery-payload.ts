export function deliveryPayload(fields: FormData, method: string) {
  return method === 'standard'
    ? {
        shipping: {
          address: fields.get('address'),
          city: fields.get('city'),
          state: fields.get('state'),
          country: 'Nigeria',
          ...(fields.get('lga') ? { lga: fields.get('lga') } : {}),
          ...(fields.get('postalCode')
            ? { postalCode: fields.get('postalCode') }
            : {}),
          ...(fields.get('latitude') && fields.get('longitude')
            ? {
                coordinates: {
                  latitude: Number(fields.get('latitude')),
                  longitude: Number(fields.get('longitude')),
                },
              }
            : {}),
        },
      }
    : {};
}
