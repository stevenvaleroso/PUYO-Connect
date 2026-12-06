import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configuredUploadsDirectory = process.env.UPLOADS_DIR?.trim();

export const UPLOADS_DIR_CONFIGURED = Boolean(configuredUploadsDirectory);

export const UPLOADS_ROOT = configuredUploadsDirectory
  ? path.resolve(configuredUploadsDirectory)
  : path.join(backendDirectory, 'uploads');

export async function requirePersistentUploadStorage(req, res, next) {
  if (process.env.NODE_ENV !== 'production' || UPLOADS_DIR_CONFIGURED) {
    return next();
  }

  const groupedFiles = req.files && !Array.isArray(req.files) ? Object.values(req.files).flat() : [];
  const uploadedFiles = [
    ...(req.file ? [req.file] : []),
    ...(Array.isArray(req.files) ? req.files : groupedFiles),
  ];

  try {
    await Promise.all(
      uploadedFiles
        .filter((file) => file.path)
        .map(async (file) => {
          try {
            await fs.promises.unlink(file.path);
          } catch (error) {
            if (error.code !== 'ENOENT') throw error;
          }
        })
    );
  } catch (error) {
    console.error('Failed to remove a non-persistent uploaded file:', error);
    return res.status(500).json({
      message: 'Upload storage is not persistent and the temporary file could not be removed.',
    });
  }

  return res.status(503).json({
    message:
      'Uploads are disabled until UPLOADS_DIR points to a persistent storage mount. Configure the Render disk and redeploy the backend.',
  });
}
