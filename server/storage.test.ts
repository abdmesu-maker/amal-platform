import { afterEach, describe, expect, it, vi } from 'vitest';
import { presignStorageObject } from './storage';

const envKeys = [
  'NEON_STORAGE_ENDPOINT', 'NEON_STORAGE_REGION', 'NEON_STORAGE_ACCESS_KEY_ID',
  'NEON_STORAGE_SECRET_ACCESS_KEY', 'NEON_STORAGE_BUCKET',
] as const;

afterEach(() => {
  for (const key of envKeys) delete process.env[key];
});

describe('Neon object storage signing', () => {
  it('requires all storage credentials and endpoint configuration', () => {
    expect(() => presignStorageObject('PUT', 'business-photo.webp')).toThrow(
      'NEON_STORAGE_ENDPOINT',
    );
  });

  it('creates a short-lived signed URL for a path-style bucket object', () => {
    process.env.NEON_STORAGE_ENDPOINT = 'https://storage.example.test';
    process.env.NEON_STORAGE_REGION = 'us-east-1';
    process.env.NEON_STORAGE_ACCESS_KEY_ID = 'test-access-key';
    process.env.NEON_STORAGE_SECRET_ACCESS_KEY = 'test-secret-key';
    process.env.NEON_STORAGE_BUCKET = 'uploads';

    const url = new URL(presignStorageObject('PUT', 'business-photo.webp', 300));
    expect(url.origin).toBe('https://storage.example.test');
    expect(url.pathname).toBe('/uploads/business-photo.webp');
    expect(url.searchParams.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[a-f0-9]{64}$/);
  });

  it('rejects invalid URL expiry values', () => {
    process.env.NEON_STORAGE_ENDPOINT = 'https://storage.example.test';
    process.env.NEON_STORAGE_REGION = 'us-east-1';
    process.env.NEON_STORAGE_ACCESS_KEY_ID = 'test-access-key';
    process.env.NEON_STORAGE_SECRET_ACCESS_KEY = 'test-secret-key';
    process.env.NEON_STORAGE_BUCKET = 'uploads';
    expect(() => presignStorageObject('GET', 'photo.webp', 0)).toThrow('Invalid storage URL expiry');
  });
});
