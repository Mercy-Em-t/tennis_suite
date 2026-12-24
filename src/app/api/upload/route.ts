import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/require-auth';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  StorageUnconfiguredError,
  persistUploadedFile,
  sanitizeUploadFilename,
} from '@/lib/storage/upload';

export async function POST(req: Request) {
  const authResult = await requireAuth(['HOST', 'ADMIN', 'DIRECTOR']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }

    if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { success: false, error: `Unsupported file type: ${file.type || 'unknown'}` },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, error: 'File exceeds maximum allowed size of 5 MB' },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileName = sanitizeUploadFilename(file.name);

    const url = await persistUploadedFile({
      buffer,
      fileName,
      contentType: file.type,
    });

    return NextResponse.json({ success: true, url });
  } catch (error: any) {
    if (error instanceof StorageUnconfiguredError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    console.error('File upload error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Upload failed' },
      { status: 500 }
    );
  }
}
