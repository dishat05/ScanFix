import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import {
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_CLOUD_NAME,
  UPLOADS_DIR,
} from '../config.js';

const hasCloudinary = Boolean(
  CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET
);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });
}

export function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function getMediaStorageMode() {
  return hasCloudinary ? 'Cloudinary CDN' : 'Local Uploads Store';
}

export async function saveUploadedPhoto(file, prefix = 'ticket') {
  if (!file) return null;
  ensureUploadsDir();

  if (hasCloudinary && file.buffer) {
    try {
      const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      const result = await cloudinary.uploader.upload(dataUri, {
        folder: 'scanfix',
        public_id: `${prefix}-${Date.now()}`,
        resource_type: 'image',
      });
      return {
        url: result.secure_url,
        provider: 'cloudinary',
        publicId: result.public_id,
      };
    } catch (err) {
      console.warn('[media] Cloudinary upload failed, falling back to local store:', err.message);
    }
  }

  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(ext) ? ext : '.jpg';
  const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;
  const fullPath = path.join(UPLOADS_DIR, filename);

  if (file.buffer) {
    fs.writeFileSync(fullPath, file.buffer);
  } else if (file.path && fs.existsSync(file.path)) {
    fs.copyFileSync(file.path, fullPath);
  }

  return {
    url: `/uploads/${filename}`,
    provider: 'local',
    filename,
  };
}
