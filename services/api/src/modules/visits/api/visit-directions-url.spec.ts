import { visitDirectionsUrl } from './visit-directions-url';

it('builds the Google Maps directions link from the coordinates', () => {
  expect(visitDirectionsUrl(24.7136, 46.6753)).toBe(
    'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753',
  );
});
