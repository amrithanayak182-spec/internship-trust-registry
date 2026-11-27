import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { env, resolvedUploadDir } from '../config/env';

if (!fs.existsSync(resolvedUploadDir)) {
  fs.mkdirSync(resolvedUploadDir, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, resolvedUploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const uniqueSuffix = `${Date.now()}-${crypto.randomUUID()}`;
    cb(null, `evidence-${uniqueSuffix}${ext}`);
  },
});

export const evidenceUpload = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new Error(
          `Unsupported file type "${file.mimetype}". Allowed types: PNG, JPEG, WEBP, PDF, TXT.`
        )
      );
      return;
    }
    cb(null, true);
  },
});
