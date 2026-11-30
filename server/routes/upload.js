const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const UPLOADS_DIR = path.join(__dirname, '../uploads');
const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// POST /api/upload - Upload an image from base64 payload and store in server/uploads
router.post('/', (req, res) => {
  try {
    const { dataBase64, mimeType, filename = 'imagen' } = req.body || {};

    if (!dataBase64 || typeof dataBase64 !== 'string') {
      return res.status(400).json({ error: 'No se recibió ninguna imagen válida' });
    }

    let resolvedMime = mimeType;
    let base64Body = dataBase64;

    // Support data URLs like "data:image/jpeg;base64,..."
    const dataUrlMatch = dataBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (dataUrlMatch) {
      resolvedMime = dataUrlMatch[1].toLowerCase();
      base64Body = dataUrlMatch[2];
    }

    const ext = ALLOWED_MIME_TYPES[resolvedMime];
    if (!ext) {
      return res.status(400).json({ error: 'Formato de imagen no soportado (usa JPG, PNG, WEBP o GIF)' });
    }

    const buffer = Buffer.from(base64Body, 'base64');
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'La imagen está vacía o dañada' });
    }
    if (buffer.length > 6 * 1024 * 1024) {
      return res.status(400).json({ error: 'La imagen excede el tamaño máximo permitido (6 MB)' });
    }

    const safeBase = String(filename)
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 32) || 'foto';
    const uniqueName = `${safeBase}-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}${ext}`;
    const targetPath = path.join(UPLOADS_DIR, uniqueName);

    fs.writeFileSync(targetPath, buffer);

    return res.status(201).json({
      message: 'Foto subida correctamente',
      url: `/uploads/${uniqueName}`
    });
  } catch (err) {
    console.error('Error subiendo imagen:', err);
    return res.status(500).json({ error: 'Error interno al guardar la imagen' });
  }
});

// GET /api/upload/gallery - List built-in and uploaded images for quick reuse
router.get('/gallery', (req, res) => {
  try {
    const builtIn = [
      '/images/hotdog_hero.png',
      '/images/burger_hero.png',
      '/images/combo_hero.png'
    ];

    let uploaded = [];
    if (fs.existsSync(UPLOADS_DIR)) {
      uploaded = fs
        .readdirSync(UPLOADS_DIR)
        .filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f))
        .sort()
        .reverse()
        .map((f) => `/uploads/${f}`);
    }

    return res.json({ images: [...uploaded, ...builtIn] });
  } catch (err) {
    console.error('Error listando galería:', err);
    return res.status(500).json({ error: 'Error al listar imágenes' });
  }
});

module.exports = router;
