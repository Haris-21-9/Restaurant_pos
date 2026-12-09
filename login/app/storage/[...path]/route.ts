import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const MIME_TYPES: Record<string, string> = {
  '.jfif': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
) {
  try {
    const { path: pathSegments } = await context.params;
    if (!pathSegments || pathSegments.length === 0) {
      return new NextResponse('Not Found', { status: 404 });
    }

    const relativePath = pathSegments.join('/');

    // 1. Check local public/storage path
    const localPublicPath = path.join(process.cwd(), 'public', 'storage', ...pathSegments);
    if (fs.existsSync(localPublicPath)) {
      const ext = path.extname(localPublicPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const fileBuffer = fs.readFileSync(localPublicPath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    }

    // 2. Check backend storage path
    const backendStoragePath = path.resolve(
      process.cwd(),
      '..',
      'backend',
      'storage',
      'app',
      'public',
      ...pathSegments
    );
    if (fs.existsSync(backendStoragePath)) {
      const ext = path.extname(backendStoragePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const fileBuffer = fs.readFileSync(backendStoragePath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    }

    // 3. Fallback: If backend is online, attempt proxy with timeout
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${backendUrl}/storage/${relativePath}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const blob = await res.arrayBuffer();
        const contentType = res.headers.get('content-type') || 'application/octet-stream';
        return new NextResponse(blob, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=86400',
          },
        });
      }
    } catch {
      // Backend offline, ignore
    }

    return new NextResponse('File Not Found', { status: 404 });
  } catch {
    return new NextResponse('File Not Found', { status: 404 });
  }
}
