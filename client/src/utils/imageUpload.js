/**
 * Reads an image File, resizes/compresses large photos on canvas if needed,
 * and uploads it to POST /api/upload. Returns the public `/uploads/...` URL.
 */
export async function uploadImageFile(file) {
  if (!file) throw new Error('Selecciona una imagen primero');
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('El archivo debe ser una imagen (JPG, PNG, WEBP o GIF)');
  }

  const dataUrl = await readAndOptimizeImage(file);

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: file.name || 'foto',
      mimeType: file.type,
      dataBase64: dataUrl,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Error subiendo la foto al servidor');
  }
  return data.url;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen'));
    reader.readAsDataURL(file);
  });
}

async function readAndOptimizeImage(file) {
  const rawDataUrl = await readAsDataUrl(file);
  // Keep animated GIFs or already small images untouched
  if (file.type === 'image/gif' || file.size <= 350 * 1024) {
    return rawDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const MAX_DIM = 1400;
      let { width, height } = img;
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width > height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      resolve(canvas.toDataURL(outputMime, 0.85));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}
