// שמירת תמונות מוצרים: Cloud Storage בענן (GCS_BUCKET), או תיקייה מקומית בפיתוח.
// התמונות מוגשות דרך השרת עצמו (/uploads/...), כך שהדלי לא צריך להיות ציבורי.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BUCKET = process.env.GCS_BUCKET || '';
const localDir = path.join(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'uploads');
let bucket = null;
if (BUCKET) bucket = new (require('@google-cloud/storage').Storage)().bucket(BUCKET);
else fs.mkdirSync(localDir, { recursive: true });

const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const NAME_RE = /^[a-f0-9]{16}\.(jpg|png|webp|pdf)$/;

// בודק לפי תוכן הקובץ (ולא רק לפי מה שהדפדפן הצהיר) שזו באמת תמונה
function sniff(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

async function saveImage(buffer) {
  const type = sniff(buffer);
  if (!type) { const e = new Error('רק JPG, PNG או WEBP'); e.isUser = true; throw e; }
  return saveFile(buffer,type,TYPES[type]);
}

async function saveInstructions(buffer) {
  if(!buffer.subarray(0,5).equals(Buffer.from('%PDF-')) || !buffer.subarray(-2048).includes(Buffer.from('%%EOF')))
    throw Object.assign(new Error('יש לבחור קובץ הוראות PDF תקין'), {isUser:true});
  return saveFile(buffer,'application/pdf','.pdf');
}

async function saveFile(buffer,type,ext) {
  const name = crypto.randomBytes(8).toString('hex') + ext;
  if (bucket) await bucket.file(name).save(buffer, { contentType: type, resumable: false, metadata: { cacheControl: 'public, max-age=31536000' } });
  else fs.writeFileSync(path.join(localDir, name), buffer);
  return '/uploads/' + name;
}

async function serveImage(req, res) {
  const name = req.params.name;
  if (!NAME_RE.test(name)) return res.status(404).end();
  if(name.endsWith('.pdf'))res.setHeader('Content-Disposition','attachment; filename="instructions.pdf"');
  const type = { pdf:'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[name.split('.').pop()];
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  if (!bucket) {
    const p = path.join(localDir, name);
    return fs.existsSync(p) ? fs.createReadStream(p).pipe(res) : res.status(404).end();
  }
  bucket.file(name).createReadStream()
    .on('error', () => { if (!res.headersSent) res.status(404); res.end(); })
    .pipe(res);
}

module.exports = { saveInstructions, saveImage, serveImage, storage: bucket ? 'gcs' : 'local' };
