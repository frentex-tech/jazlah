import { toSignedFileResponse } from './to-signed-file-response';

describe('toSignedFileResponse', () => {
  it('writes the expiry as ISO, and null for no file', () => {
    expect(
      toSignedFileResponse({
        url: 'https://storage.example/a.jpg?sig',
        expiresAt: new Date('2026-12-26T09:05:00.000Z'),
        contentType: 'image/jpeg',
      }),
    ).toEqual({
      url: 'https://storage.example/a.jpg?sig',
      expiresAt: '2026-12-26T09:05:00.000Z',
      contentType: 'image/jpeg',
    });
    expect(toSignedFileResponse(null)).toBeNull();
  });
});
