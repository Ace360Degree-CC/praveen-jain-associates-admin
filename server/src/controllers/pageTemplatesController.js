import { createSampleHomepage } from '../mock/homepageSample.js';
import { createSampleContactPage } from '../mock/contactPageSample.js';
import { createSamplePrivacyPolicy } from '../mock/privacyPolicySample.js';
import { createSamplePhotosVideos } from '../mock/photosVideosSample.js';
import { createSampleConsultationPage } from '../mock/consultationPageSample.js';
import {
  normalizeContactPage,
  normalizeConsultationPage,
  normalizeHomepage,
  normalizePhotosVideos,
  normalizePrivacyPolicy
} from '../mock/homepageStore.js';

const pageTemplateFactories = {
  homepage: createSampleHomepage,
  'contact-us': createSampleContactPage,
  'privacy-policy': createSamplePrivacyPolicy,
  'photos-videos': createSamplePhotosVideos,
  consultation: createSampleConsultationPage
};

const pageTemplateNormalizers = {
  homepage: normalizeHomepage,
  'contact-us': normalizeContactPage,
  'privacy-policy': normalizePrivacyPolicy,
  'photos-videos': normalizePhotosVideos,
  consultation: normalizeConsultationPage
};

export const getWebsitePageTemplate = (req, res) => {
  if (!['admin', 'superadmin'].includes(req.user?.role)) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  const createPage = Object.hasOwn(pageTemplateFactories, req.params.slug)
    ? pageTemplateFactories[req.params.slug]
    : null;
  if (!createPage) {
    return res.status(404).json({ error: 'Website content template not found' });
  }

  const page = pageTemplateNormalizers[req.params.slug](createPage());
  const { title, slug, meta_title, meta_description, template, blocks_json } = page;
  return res.json({ title, slug, meta_title, meta_description, template, blocks_json });
};
