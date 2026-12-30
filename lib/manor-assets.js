// Public immutable villa assets only. Do not cache HTML, game API responses or
// mutable wrapper scripts (e.g. manor3d.js), which have different lifetimes.
const path = require('path');
function isVersionedManorAsset(file) {
  const name = path.basename(file), dir = path.basename(path.dirname(file));
  return (dir === 'manor3d' && /^(hall|library|maproom|study|recital|courtyard|upper|third)-v\d+\.glb(?:\.gz)?$/.test(name))
    || (dir === 'lab' && /^manor-(?:world-v\d+\.js|ui-v\d+\.css)$/.test(name));
}
function setManorAssetHeaders(res, file) {
  if (isVersionedManorAsset(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
}
function manorAssetBase(value = process.env.MANOR_ASSET_BASE) {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return '';
    return url.href.replace(/\/+$/, '') + '/';
  } catch { return ''; }
}
module.exports = {isVersionedManorAsset, setManorAssetHeaders, manorAssetBase};
