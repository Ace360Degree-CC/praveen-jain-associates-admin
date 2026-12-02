import { BrandingUploadError, uploadBrandingImage } from '../services/cpanelBrandingStorage.js';

export const uploadBrandingAsset = async (req, res) => {
  try {
    const url = await uploadBrandingImage(req.body || {});
    return res.status(201).json({ url });
  } catch (error) {
    if (error instanceof BrandingUploadError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Branding image upload failed:', error);
    return res.status(502).json({ error: 'Failed to upload the branding image.' });
  }
};
