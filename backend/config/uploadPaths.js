import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const OFFICER_UPLOAD_DIR = path.resolve(__dirname, '../uploads/officers');
fs.mkdirSync(OFFICER_UPLOAD_DIR, { recursive: true });