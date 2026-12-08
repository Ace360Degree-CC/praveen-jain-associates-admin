import { createSampleHomepage } from '../mock/homepageSample.js';
import { createSampleContactPage } from '../mock/contactPageSample.js';
import { createSamplePrivacyPolicy } from '../mock/privacyPolicySample.js';
import { createSamplePhotosVideos } from '../mock/photosVideosSample.js';
import { createSampleConsultationPage } from '../mock/consultationPageSample.js';
import { normalizeDedicatedPage } from '../mock/pageContentValidation.js';

const pageTemplateFactories = Object.freeze({
  homepage: createSampleHomepage,
  'contact-us': createSampleContactPage,
  'privacy-policy': createSamplePrivacyPolicy,
  'photos-videos': createSamplePhotosVideos,
  consultation: createSampleConsultationPage
});

export const getWebsitePageTemplate = (req, res) => {
  if (!['admin', 'superadmin'].includes(req.user?.role)) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  const factory = Object.hasOwn(pageTemplateFactories, req.params.slug)
    ? pageTemplateFactories[req.params.slug]
    : null;
  if (!factory) {
    return res.status(404).json({ error: 'Website content template not found' });
  }

  try {
    const page = normalizeDedicatedPage(factory());
    const { title, slug, meta_title, meta_description, template, blocks_json } = page;
    return res.json({ title, slug, meta_title, meta_description, template, blocks_json });
  } catch (error) {
    console.error('Failed to generate website template:', error);
    return res.status(500).json({ error: 'Unable to generate website content template' });
  }
};
