import { createSampleHomepage } from '../mock/homepageSample.js';
import { createSampleContactPage } from '../mock/contactPageSample.js';
import { createSamplePrivacyPolicy } from '../mock/privacyPolicySample.js';
import { createSamplePhotosVideos } from '../mock/photosVideosSample.js';
import { createSampleConsultationPage } from '../mock/consultationPageSample.js';

const pageTemplateFactories = {
  homepage: createSampleHomepage,
  'contact-us': createSampleContactPage,
  'privacy-policy': createSamplePrivacyPolicy,
  'photos-videos': createSamplePhotosVideos,
  consultation: createSampleConsultationPage
};

export const getWebsitePageTemplate = (req, res) => {
  const createPage = Object.hasOwn(pageTemplateFactories, req.params.slug)
    ? pageTemplateFactories[req.params.slug]
    : null;
  if (!createPage) {
    return res.status(404).json({ error: 'Website content template not found' });
  }

  const { title, slug, meta_title, meta_description, template, blocks_json } = createPage();
  return res.json({ title, slug, meta_title, meta_description, template, blocks_json });
};
