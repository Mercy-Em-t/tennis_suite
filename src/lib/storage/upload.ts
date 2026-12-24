import fs from 'fs';
import path from 'path';

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export class StorageUnconfiguredError extends Error {
  readonly code = 'STORAGE_UNCONFIGURED';
  constructor() {
    super('Object storage is not configured in production.');
    this.name = 'StorageUnconfiguredError';
  }
}

export function sanitizeUploadFilename(originalName: string): string {
  const base = path.basename(originalName || 'upload');
  const cleaned = base.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  return `${Date.now()}-${cleaned}`;
}

export async function persistUploadedFile(params: {
  buffer: Buffer;
  fileName: string;
  contentType: string;
}): Promise<string> {
  const { buffer, fileName, contentType } = params;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'tournament-assets';

  if (supabaseUrl && serviceKey) {
    const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${bucket}/${fileName}`;
    const res = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(buffer),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Supabase storage upload failed (${res.status}): ${errText}`);
    }

    return `${supabaseUrl}/storage/v1/object/public/${bucket}/${fileName}`;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new StorageUnconfiguredError();
  }

  // Development / test fallback: local public/uploads directory
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const filePath = path.join(uploadDir, fileName);
  fs.writeFileSync(filePath, buffer);
  return `/uploads/${fileName}`;
}
