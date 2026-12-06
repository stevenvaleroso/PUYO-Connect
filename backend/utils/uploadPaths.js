import path from 'path';
import { randomBytes } from 'crypto';
import { fileURLToPath } from 'url';

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configuredUploadsDirectory = process.env.UPLOADS_DIR?.trim();

export const UPLOADS_ROOT = configuredUploadsDirectory
  ? path.resolve(configuredUploadsDirectory)
  : path.join(backendDirectory, 'uploads');

export function createStoredFilename(originalName) {
  const extension = path.extname(String(originalName || '')).toLowerCase();
  const safeExtension = /^\.[a-z0-9]{1,10}$/.test(extension) ? extension : '.bin';
  return `${Date.now()}-${randomBytes(8).toString('hex')}${safeExtension}`;
}
