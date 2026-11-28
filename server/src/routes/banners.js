import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'node:stream';
import Banner from '../models/Banner.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => /^image\/(jpeg|png|webp)$/.test(file.mimetype)
    ? cb(null, true) : cb(new Error('Use a JPG, PNG or WEBP image.')),
});
const uploadToCloudinary = (file) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    { folder: 'trimerge/banners', resource_type: 'image' },
    (error, result) => error ? reject(error) : resolve(result)
  );
  Readable.from(file.buffer).pipe(stream);
});
const removeCloudImage = async (publicId) => {
  if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
};

// Public storefront: only active banners, in dashboard display order.
router.get('/', async (_req, res, next) => {
  try {
    res.json(await Banner.find({ active: true }).sort({ sortOrder: 1, createdAt: 1 }));
  } catch (error) { next(error); }
});

router.get('/admin/all', requireAdmin, async (_req, res, next) => {
  try { res.json(await Banner.find().sort({ sortOrder: 1, createdAt: -1 })); }
  catch (error) { next(error); }
});

router.post('/upload', requireAdmin, upload.fields([
  { name: 'image', maxCount: 1 }, { name: 'mobileImage', maxCount: 1 }
]), async (req, res, next) => {
  try {
    if (!req.files?.image?.[0]) return res.status(400).json({ message: 'Please select a desktop banner image.' });
    const [desktop, mobile] = await Promise.all([
      uploadToCloudinary(req.files.image[0]),
      req.files.mobileImage?.[0] ? uploadToCloudinary(req.files.mobileImage[0]) : Promise.resolve(null),
    ]);
    res.json({
      image: desktop.secure_url,
      imagePublicId: desktop.public_id,
      mobileImage: mobile?.secure_url || '',
      mobileImagePublicId: mobile?.public_id || '',
    });
  } catch (error) { next(error); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const banner = await Banner.create(req.body);
    res.status(201).json(banner);
  } catch (error) { next(error); }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const banner = await Banner.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!banner) return res.status(404).json({ message: 'Banner not found.' });
    res.json(banner);
  } catch (error) { next(error); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) return res.status(404).json({ message: 'Banner not found.' });
    await Promise.all([removeCloudImage(banner.imagePublicId), removeCloudImage(banner.mobileImagePublicId)]);
    await banner.deleteOne();
    res.json({ ok: true });
  } catch (error) { next(error); }
});

export default router;
