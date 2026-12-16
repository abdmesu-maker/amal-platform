import crypto from 'node:crypto';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required storage configuration: ${name}`);
  return value;
}

function encode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, char =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function hmac(key: Buffer | string, value: string, encoding?: 'hex'): Buffer | string {
  const digest = crypto.createHmac('sha256', key).update(value, 'utf8');
  return encoding ? digest.digest(encoding) : digest.digest();
}

export function presignStorageObject(method: 'GET' | 'PUT', objectKey: string, expiresSeconds = 300): string {
  const endpoint = new URL(required('NEON_STORAGE_ENDPOINT'));
  const region = required('NEON_STORAGE_REGION');
  const accessKeyId = required('NEON_STORAGE_ACCESS_KEY_ID');
  const secretAccessKey = required('NEON_STORAGE_SECRET_ACCESS_KEY');
  const bucket = required('NEON_STORAGE_BUCKET');
  if (!/^[a-z0-9][a-z0-9._-]{0,254}$/.test(bucket)) throw new Error('Invalid storage bucket');
  if (!Number.isInteger(expiresSeconds) || expiresSeconds < 1 || expiresSeconds > 604800) {
    throw new Error('Invalid storage URL expiry');
  }

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const canonicalUri = `${endpoint.pathname.replace(/\/$/, '')}/${encode(bucket)}/${objectKey.split('/').map(encode).join('/')}`;
  const host = endpoint.host;
  const query: Array<[string, string]> = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${accessKeyId}/${credentialScope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expiresSeconds)],
    ['X-Amz-SignedHeaders', 'host'],
  ];
  const canonicalQuery = query
    .map(([key, value]) => [encode(key), encode(value)] as const)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuery,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');
  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp) as Buffer;
  const kRegion = hmac(kDate, region) as Buffer;
  const kService = hmac(kRegion, 's3') as Buffer;
  const kSigning = hmac(kService, 'aws4_request') as Buffer;
  const signature = hmac(kSigning, stringToSign, 'hex') as string;
  return `${endpoint.origin}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

export async function uploadStorageObject(
  objectKey: string,
  contentType: string,
  body: Buffer,
): Promise<void> {
  const url = presignStorageObject('PUT', objectKey, 300);
  const uploadBody = new Uint8Array(body.byteLength);
  uploadBody.set(body);
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: uploadBody,
  });
  if (!response.ok) {
    throw new Error(`Storage upload failed with status ${response.status}`);
  }
}
