// On-device metadata read + scrub. The photo never leaves the browser.
import exifr from 'exifr';

/** Same keys the old server endpoint returned, so the UI is unchanged. {} = clean. */
export async function readMeta(file) {
  let t;
  try { t = await exifr.parse(file, { tiff: true, gps: true, exif: true, xmp: false }); } catch { t = null; }
  if (!t) return {};
  const m = {};
  if (t.latitude != null && t.longitude != null) {
    m.Latitude = t.latitude.toFixed(6);
    m.Longitude = t.longitude.toFixed(6);
  } else if (t.GPSLatitude || t.GPSLongitude) m['GPS Info'] = 'Incomplete or corrupt';
  const d = t.DateTimeOriginal;
  if (d instanceof Date && !Number.isNaN(d.getTime())) {
    const p = (n) => String(n).padStart(2, '0');
    m['Date Taken'] = `${d.getFullYear()}:${p(d.getMonth() + 1)}:${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  if (t.Make) m['Camera Make'] = String(t.Make).trim();
  if (t.Model) m['Camera Model'] = String(t.Model).trim();
  if (t.Software) m.Software = String(t.Software).trim();
  return m;
}

/**
 * Redraw the pixels onto a canvas and re-encode: nothing but pixels survives.
 * createImageBitmap applies EXIF orientation, so rotated phone photos stay upright.
 * ponytail: JPEG/WEBP re-encode at q=0.95 loses a little quality; byte-level segment
 * stripping keeps it exact if anyone notices.
 */
export async function scrub(file) {
  const type = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? file.type : 'image/png';
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close?.();
  const blob = await new Promise((res) => c.toBlob(res, type, 0.95));
  if (!blob) throw new Error('Could not re-encode this image.');
  return blob;
}
