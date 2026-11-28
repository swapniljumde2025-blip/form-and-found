import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema({
  eyebrow: { type: String, default: '', trim: true, maxlength: 80 },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, default: '', trim: true, maxlength: 300 },
  note: { type: String, default: '', trim: true, maxlength: 100 },
  buttonText: { type: String, default: 'Explore the collection', trim: true, maxlength: 40 },
  buttonLink: { type: String, default: '#shop', trim: true, maxlength: 300 },
  image: { type: String, required: true },
  imagePublicId: { type: String, default: '' },
  mobileImage: { type: String, default: '' },
  mobileImagePublicId: { type: String, default: '' },
  active: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model('Banner', bannerSchema);
