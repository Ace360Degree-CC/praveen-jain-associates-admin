import { HOMEPAGE_SECTION_TYPES } from './homepageSample.js';
import {
  CONTACT_PAGE_BLOCK_ID,
  CONTACT_PAGE_BLOCK_TYPE,
  createDefaultContactPageContent
} from './contactPageSample.js';
import { PRIVACY_POLICY_BLOCK_ID, PRIVACY_POLICY_BLOCK_TYPE } from './privacyPolicySample.js';
import { PHOTOS_VIDEOS_BLOCK_ID, PHOTOS_VIDEOS_BLOCK_TYPE } from './photosVideosSample.js';
import {
  CONSULTATION_PAGE_BLOCK_ID,
  CONSULTATION_PAGE_BLOCK_TYPE,
  CONSULTATION_SERVICE_SLUGS
} from './consultationPageSample.js';

export class HomepageValidationError extends Error {}

const invalidInput = (message) => new HomepageValidationError(message);
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string';
const isPlainContactText = (value, maxLength = 3000) =>
  isText(value) &&
  value.length <= maxLength &&
  !/[<>]/.test(value) &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);

const CONTACT_TEXT_FIELDS = {
  intro: ['badge', 'heading', 'subheading', 'description', 'callCtaLabel', 'whatsappCtaLabel'],
  heroForm: ['heading', 'description', 'submitLabel'],
  getInTouch: ['heading', 'description', 'closingText'],
  contactDetails: ['heading', 'addressLabel', 'phoneLabel', 'emailLabel', 'hoursLabel', 'officeHours'],
  map: ['heading', 'description', 'embedUrl', 'linkLabel', 'directionsUrl'],
  quickForm: ['heading', 'description', 'submitLabel'],
  finalCta: ['heading', 'description', 'callCtaLabel', 'whatsappCtaLabel']
};

const isSafeGoogleMapsUrl = (value, { requireEmbed = false } = {}) => {
  if (!isText(value) || value === '') return false;
  try {
    const url = new URL(value);
    const approvedHost = ['google.com', 'www.google.com', 'maps.google.com'].includes(url.hostname);
    const approvedPath = /^\/maps(?:\/|$)/i.test(url.pathname);
    const isEmbed = url.pathname.toLowerCase().startsWith('/maps/embed') || url.searchParams.get('output') === 'embed';
    return url.protocol === 'https:' &&
      approvedHost &&
      approvedPath &&
      (!requireEmbed || isEmbed) &&
      !url.username &&
      !url.password;
  } catch {
    return false;
  }
};

const validateContactPageData = (data) => {
  if (!isRecord(data) || Object.keys(data).length !== Object.keys(CONTACT_TEXT_FIELDS).length) return false;
  for (const [group, fields] of Object.entries(CONTACT_TEXT_FIELDS)) {
    if (!isRecord(data[group]) ||
      Object.keys(data[group]).length !== fields.length ||
      Object.keys(data[group]).some((field) => !fields.includes(field))) return false;
    for (const field of fields) {
      const maxLength = group === 'map' && ['embedUrl', 'directionsUrl'].includes(field) ? 2000 : undefined;
      if (!isPlainContactText(data[group][field], maxLength)) return false;
    }
  }
  return (data.map.embedUrl === '' || isSafeGoogleMapsUrl(data.map.embedUrl, { requireEmbed: true })) &&
    (data.map.directionsUrl === '' || isSafeGoogleMapsUrl(data.map.directionsUrl));
};

export const normalizeContactPage = (page, { requirePublishable = false } = {}) => {
  if (!isRecord(page) || page.slug !== 'contact-us' || !isPlainContactText(page.title, 255) || page.title.trim() === '') {
    throw invalidInput('Contact Us page must have a title and the reserved contact-us slug.');
  }
  if (!['draft', 'published'].includes(page.status)) {
    throw invalidInput('Contact Us page status must be draft or published.');
  }
  if (page.meta_title !== undefined && !isPlainContactText(page.meta_title, 255)) {
    throw invalidInput('Contact Us meta_title must be plain text of 255 characters or fewer.');
  }
  if (page.meta_description !== undefined && !isPlainContactText(page.meta_description, 2000)) {
    throw invalidInput('Contact Us meta_description must be plain text of 2000 characters or fewer.');
  }
  if (!Array.isArray(page.blocks_json) || page.blocks_json.length !== 1) {
    throw invalidInput('Contact Us page must contain its supported content block.');
  }

  const [block] = page.blocks_json;
  const blockData = isRecord(block?.data) ? { ...block.data } : null;
  if (blockData && blockData.heroForm === undefined) {
    blockData.heroForm = createDefaultContactPageContent().heroForm;
  }
  if (!isRecord(block) ||
    block.id !== CONTACT_PAGE_BLOCK_ID ||
    block.type !== CONTACT_PAGE_BLOCK_TYPE ||
    !blockData ||
    !validateContactPageData(blockData) ||
    block.visibility === false ||
    (block.visibility !== undefined && typeof block.visibility !== 'boolean') ||
    (block.order !== undefined && (!Number.isFinite(block.order) || block.order !== 0))) {
    throw invalidInput('Contact Us page contains invalid content or an unsafe map URL.');
  }

  if (requirePublishable) {
    const requiredFields = Object.entries(CONTACT_TEXT_FIELDS)
      .flatMap(([group, fields]) => fields
        .filter((field) => !(group === 'map' && field === 'directionsUrl'))
        .map((field) => [group, field]));
    if (requiredFields.some(([group, field]) => blockData[group][field].trim() === '') ||
      (blockData.map.directionsUrl !== '' && blockData.map.linkLabel.trim() === '')) {
      throw invalidInput('Contact Us page is missing required content.');
    }
  }

  return {
    ...page,
    meta_title: page.meta_title || page.title,
    meta_description: page.meta_description || '',
    template: 'contact-us',
    blocks_json: [{
      ...block,
      data: blockData,
      visibility: true,
      order: 0
    }]
  };
};

const PRIVACY_POLICY_CONTENT_KEYS = [
  'hero', 'introduction', 'coverage', 'policySections', 'collection', 'usage',
  'security', 'sharing', 'cookies', 'rights', 'updates', 'finalNote', 'contact',
  'testimonials', 'seo', 'callToAction'
];

const isTextList = (value) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.length <= 50 &&
  value.every((item) => isPlainContactText(item, 1000));

const validatePrivacyPolicyContent = (data) => {
  const hasExactKeys = (value, keys) => isRecord(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key));
  const textSection = (section, keys) => hasExactKeys(section, keys) &&
    Object.values(section).every((value) => isPlainContactText(value));
  const listSection = (section, keys, listKey) => hasExactKeys(section, keys) &&
    Object.entries(section).every(([key, value]) =>
      key === listKey ? isTextList(value) : isPlainContactText(value));

  if (!hasExactKeys(data, PRIVACY_POLICY_CONTENT_KEYS) ||
    !textSection(data.hero, ['label', 'title', 'tagline', 'description']) ||
    !listSection(data.introduction, ['label', 'title', 'body', 'assurances'], 'assurances') ||
    !listSection(data.coverage, ['label', 'title', 'points'], 'points') ||
    !textSection(data.policySections, ['label', 'title', 'description']) ||
    !listSection(data.usage, ['title', 'introduction', 'items', 'note'], 'items') ||
    !listSection(data.security, ['title', 'introduction', 'items', 'note'], 'items') ||
    !listSection(data.sharing, ['title', 'introduction', 'items', 'note'], 'items') ||
    !textSection(data.cookies, ['title', 'body']) ||
    !listSection(data.rights, ['title', 'introduction', 'items', 'note'], 'items') ||
    !textSection(data.updates, ['title', 'body']) ||
    !textSection(data.finalNote, ['label', 'title', 'body', 'updatedLabel', 'updatedAt']) ||
    !textSection(data.contact, ['label', 'title', 'email', 'phone', 'description']) ||
    !listSection(data.testimonials, ['rating', 'quotes'], 'quotes') ||
    !listSection(data.seo, ['label', 'phrases'], 'phrases') ||
    !textSection(data.callToAction, ['title', 'description', 'contactLabel', 'whatsappLabel']) ||
    !hasExactKeys(data.collection, ['title', 'introduction', 'groups', 'note']) ||
    !isPlainContactText(data.collection.title) ||
    !isPlainContactText(data.collection.introduction) ||
    !isPlainContactText(data.collection.note) ||
    !Array.isArray(data.collection.groups) ||
    data.collection.groups.length === 0 ||
    data.collection.groups.length > 20 ||
    !data.collection.groups.every((group) =>
      hasExactKeys(group, ['title', 'items']) &&
      isPlainContactText(group.title) &&
      isTextList(group.items))) {
    return false;
  }

  const email = data.contact.email;
  const phone = data.contact.phone;
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email) &&
    /^\+?[\d ()-]+$/.test(phone) &&
    phone.replace(/\D/g, '').length >= 7 &&
    phone.replace(/\D/g, '').length <= 15;
};

export const normalizePrivacyPolicy = (page, { requirePublishable = false } = {}) => {
  if (!isRecord(page) ||
    page.slug !== 'privacy-policy' ||
    !isPlainContactText(page.title, 255) ||
    page.title.trim() === '') {
    throw invalidInput('Privacy Policy must have a title and the reserved privacy-policy slug.');
  }
  if (!['draft', 'published'].includes(page.status)) {
    throw invalidInput('Privacy Policy status must be draft or published.');
  }
  if (page.meta_title !== undefined && !isPlainContactText(page.meta_title, 255)) {
    throw invalidInput('Privacy Policy meta_title must be plain text of 255 characters or fewer.');
  }
  if (page.meta_description !== undefined && !isPlainContactText(page.meta_description, 2000)) {
    throw invalidInput('Privacy Policy meta_description must be plain text of 2000 characters or fewer.');
  }
  if (!Array.isArray(page.blocks_json) || page.blocks_json.length !== 1) {
    throw invalidInput('Privacy Policy must contain its supported content block.');
  }

  const [block] = page.blocks_json;
  if (!isRecord(block) ||
    block.id !== PRIVACY_POLICY_BLOCK_ID ||
    block.type !== PRIVACY_POLICY_BLOCK_TYPE ||
    !isRecord(block.data) ||
    !validatePrivacyPolicyContent(block.data) ||
    block.visibility === false ||
    (block.visibility !== undefined && typeof block.visibility !== 'boolean') ||
    (block.order !== undefined && (!Number.isFinite(block.order) || block.order !== 0))) {
    throw invalidInput('Privacy Policy contains invalid content.');
  }

  if (requirePublishable) {
    const hasMissingText = (value) => {
      if (typeof value === 'string') return value.trim() === '';
      if (Array.isArray(value)) return value.some(hasMissingText);
      if (isRecord(value)) return Object.values(value).some(hasMissingText);
      return false;
    };
    if (hasMissingText(block.data)) {
      throw invalidInput('Privacy Policy is missing required content.');
    }
  }

  return {
    ...page,
    meta_title: page.meta_title || page.title,
    meta_description: page.meta_description || '',
    template: 'privacy-policy',
    blocks_json: [{ ...block, visibility: true, order: 0 }]
  };
};

const isSafePhotoSource = (value) => {
  if (!isPlainContactText(value, 2048) || value.trim() !== value || value === '') return false;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname !== '' && !url.username && !url.password;
  } catch {
    return false;
  }
};

const isSafeVideoSource = (value) => {
  if (!isPlainContactText(value, 2048) || value.trim() !== value || value === '') return false;
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return false;
  if (/\.(mp4|webm|ogg)$/i.test(url.pathname)) return true;
  if (['youtube.com', 'www.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
    return /^\/embed\/[A-Za-z0-9_-]+$/.test(url.pathname);
  }
  return url.hostname === 'player.vimeo.com' && /^\/video\/\d+$/.test(url.pathname);
};

const validatePhotosVideosContent = (data) => {
  if (!isRecord(data) ||
    Object.keys(data).length !== 3 ||
    !Object.hasOwn(data, 'heading') ||
    !Object.hasOwn(data, 'description') ||
    !Object.hasOwn(data, 'items') ||
    !isPlainContactText(data.heading, 255) ||
    !isPlainContactText(data.description, 2000) ||
    !Array.isArray(data.items) ||
    data.items.length > 60) return false;

  const ids = new Set();
  return data.items.every((item) => {
    if (!isRecord(item) ||
      Object.keys(item).length !== 6 ||
      !['id', 'kind', 'title', 'caption', 'src', 'altText'].every((key) => Object.hasOwn(item, key)) ||
      !isText(item.id) ||
      !/^[A-Za-z0-9_-]{1,80}$/.test(item.id) ||
      ids.has(item.id) ||
      !['photo', 'video'].includes(item.kind) ||
      !isPlainContactText(item.title, 160) ||
      !isPlainContactText(item.caption, 1000) ||
      !isPlainContactText(item.altText, 200) ||
      !isText(item.src) ||
      (item.src !== '' && !(item.kind === 'photo' ? isSafePhotoSource(item.src) : isSafeVideoSource(item.src)))) {
      return false;
    }
    ids.add(item.id);
    return true;
  });
};

export const normalizePhotosVideos = (page, { requirePublishable = false } = {}) => {
  if (!isRecord(page) ||
    page.slug !== 'photos-videos' ||
    !isPlainContactText(page.title, 255) ||
    page.title.trim() === '') {
    throw invalidInput('Photos & Videos page must have a title and the reserved photos-videos slug.');
  }
  if (!['draft', 'published'].includes(page.status)) {
    throw invalidInput('Photos & Videos page status must be draft or published.');
  }
  if (page.meta_title !== undefined && !isPlainContactText(page.meta_title, 255)) {
    throw invalidInput('Photos & Videos meta_title must be plain text of 255 characters or fewer.');
  }
  if (page.meta_description !== undefined && !isPlainContactText(page.meta_description, 2000)) {
    throw invalidInput('Photos & Videos meta_description must be plain text of 2000 characters or fewer.');
  }
  if (!Array.isArray(page.blocks_json) || page.blocks_json.length !== 1) {
    throw invalidInput('Photos & Videos page must contain its supported content block.');
  }

  const [block] = page.blocks_json;
  if (!isRecord(block) ||
    block.id !== PHOTOS_VIDEOS_BLOCK_ID ||
    block.type !== PHOTOS_VIDEOS_BLOCK_TYPE ||
    !validatePhotosVideosContent(block.data) ||
    block.visibility === false ||
    (block.visibility !== undefined && typeof block.visibility !== 'boolean') ||
    (block.order !== undefined && (!Number.isFinite(block.order) || block.order !== 0))) {
    throw invalidInput('Photos & Videos page contains invalid content or an unsafe media URL.');
  }

  if (requirePublishable) {
    const { heading, description, items } = block.data;
    if (!heading.trim() || !description.trim() || items.length === 0 ||
      items.some((item) => !item.title.trim() || !item.src.trim() || (item.kind === 'photo' && !item.altText.trim()))) {
      throw invalidInput('Photos & Videos page needs a heading, description, and complete media items before publishing.');
    }
  }

  return {
    ...page,
    meta_title: page.meta_title || page.title,
    meta_description: page.meta_description || '',
    template: 'photos-videos',
    blocks_json: [{ ...block, visibility: true, order: 0 }]
  };
};

const CONSULTATION_SECTION_FIELDS = {
  hero: [
    'badge', 'heading', 'subheading', 'description', 'primaryCtaLabel', 'whatsappCtaLabel',
    'trustMetrics', 'formHeading', 'formDescription', 'formSubmitLabel', 'namePlaceholder',
    'phonePlaceholder', 'emailPlaceholder', 'privacyNote'
  ],
  about: ['heading', 'description', 'focusHeading', 'focusAreas', 'closingText'],
  consultationAreas: [
    'heading', 'description', 'categories', 'categoryCtaLabel', 'servicesHeading',
    'serviceCardLinkLabel', 'serviceCards'
  ],
  whyConsultCA: ['heading', 'points', 'closingText'],
  commonProblems: ['heading', 'description', 'items'],
  howWeHelp: ['heading', 'description', 'items'],
  process: ['heading', 'description', 'steps'],
  audience: ['heading', 'items'],
  trust: ['heading', 'ratingLabel', 'reviews', 'ctaLabel'],
  faq: ['heading', 'items'],
  finalCta: ['heading', 'description', 'bookingLabel', 'whatsappLabel']
};

const isStringList = (value, maximum = 30) =>
  Array.isArray(value) && value.length <= maximum && value.every((item) => isPlainContactText(item));

const validateConsultationContent = (data) => {
  if (!isRecord(data) ||
    Object.keys(data).length !== Object.keys(CONSULTATION_SECTION_FIELDS).length ||
    Object.keys(data).some((section) => !Object.hasOwn(CONSULTATION_SECTION_FIELDS, section))) return false;

  for (const [section, fields] of Object.entries(CONSULTATION_SECTION_FIELDS)) {
    const sectionData = data[section];
    if (!isRecord(sectionData) ||
      Object.keys(sectionData).length !== fields.length ||
      Object.keys(sectionData).some((field) => !fields.includes(field))) return false;

    for (const [field, value] of Object.entries(sectionData)) {
      if (field === 'items' && section === 'faq') {
        if (!Array.isArray(value) || value.length > 30 ||
          !value.every((item) => isRecord(item) &&
            Object.keys(item).length === 2 &&
            Object.hasOwn(item, 'question') &&
            Object.hasOwn(item, 'answer') &&
            isPlainContactText(item.question) &&
            isPlainContactText(item.answer))) return false;
      } else if (['trustMetrics', 'focusAreas', 'points', 'items', 'reviews'].includes(field)) {
        if (!isStringList(value)) return false;
      } else if (field === 'categories') {
        if (!Array.isArray(value) || value.length > 12 ||
          !value.every((category) => isRecord(category) &&
            Object.keys(category).length === 2 &&
            Object.hasOwn(category, 'title') &&
            Object.hasOwn(category, 'points') &&
            isPlainContactText(category.title) &&
            isStringList(category.points, 20))) return false;
      } else if (field === 'serviceCards') {
        const slugs = new Set();
        if (!Array.isArray(value) || value.length > CONSULTATION_SERVICE_SLUGS.length ||
          !value.every((card) => isRecord(card) &&
            Object.keys(card).length === 3 &&
            Object.hasOwn(card, 'slug') &&
            Object.hasOwn(card, 'title') &&
            Object.hasOwn(card, 'description') &&
            CONSULTATION_SERVICE_SLUGS.includes(card.slug) &&
            !slugs.has(card.slug) &&
            isPlainContactText(card.title) &&
            isPlainContactText(card.description) &&
            slugs.add(card.slug))) return false;
      } else if (field === 'steps') {
        if (!Array.isArray(value) || value.length > 20 ||
          !value.every((step) => isRecord(step) &&
            Object.keys(step).length === 2 &&
            Object.hasOwn(step, 'title') &&
            Object.hasOwn(step, 'text') &&
            isPlainContactText(step.title) &&
            isPlainContactText(step.text))) return false;
      } else if (!isPlainContactText(value)) {
        return false;
      }
    }
  }
  return true;
};

const hasMissingConsultationText = (value) => {
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0 || value.some(hasMissingConsultationText);
  if (isRecord(value)) return Object.values(value).some(hasMissingConsultationText);
  return false;
};

export const normalizeConsultationPage = (page, { requirePublishable = false } = {}) => {
  if (!isRecord(page) ||
    page.slug !== 'consultation' ||
    !isPlainContactText(page.title, 255) ||
    page.title.trim() === '') {
    throw invalidInput('Consultation page must have a title and the reserved consultation slug.');
  }
  if (!['draft', 'published'].includes(page.status)) {
    throw invalidInput('Consultation page status must be draft or published.');
  }
  if (page.meta_title !== undefined && !isPlainContactText(page.meta_title, 255)) {
    throw invalidInput('Consultation meta_title must be plain text of 255 characters or fewer.');
  }
  if (page.meta_description !== undefined && !isPlainContactText(page.meta_description, 2000)) {
    throw invalidInput('Consultation meta_description must be plain text of 2000 characters or fewer.');
  }
  if (!Array.isArray(page.blocks_json) || page.blocks_json.length !== 1) {
    throw invalidInput('Consultation page must contain its supported content block.');
  }

  const [block] = page.blocks_json;
  if (!isRecord(block) ||
    block.id !== CONSULTATION_PAGE_BLOCK_ID ||
    block.type !== CONSULTATION_PAGE_BLOCK_TYPE ||
    !validateConsultationContent(block.data) ||
    block.visibility === false ||
    (block.visibility !== undefined && typeof block.visibility !== 'boolean') ||
    (block.order !== undefined && (!Number.isFinite(block.order) || block.order !== 0))) {
    throw invalidInput('Consultation page contains invalid content.');
  }

  if (requirePublishable && hasMissingConsultationText(block.data)) {
    throw invalidInput('Consultation page is missing required content.');
  }

  return {
    ...page,
    meta_title: page.meta_title || page.title,
    meta_description: page.meta_description || '',
    template: 'consultation',
    blocks_json: [{ ...block, visibility: true, order: 0 }]
  };
};

const isSafeTarget = (value) => {
  if (value === '') return true;
  if (typeof value !== 'string' || value.startsWith('//')) return false;
  if (value.startsWith('/') || value.startsWith('#')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
};

const isSafeVideo = (value) => {
  if (!isText(value) || value === '') return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'youtu.be'].includes(url.hostname) &&
      !url.username &&
      !url.password;
  } catch {
    return false;
  }
};

const validateSafeUrls = (value, key = '') => {
  if (Array.isArray(value)) {
    return value.every((item) => validateSafeUrls(item));
  }
  if (!isRecord(value)) {
    if (/(?:href|target|imageRef)$/i.test(key)) return isSafeTarget(value);
    if (/^videoUrl$/i.test(key)) return isSafeVideo(value);
    return true;
  }
  return Object.entries(value).every(([childKey, childValue]) => validateSafeUrls(childValue, childKey));
};

const validateHomepageBlockData = (block) => {
  const data = block.data;
  const textFields = {
    hero: ['badge', 'heading', 'highlightedText', 'description', 'primaryCtaLabel', 'primaryCtaTarget', 'whatsappCtaLabel', 'whatsappTarget', 'servicesCtaLabel', 'servicesTarget', 'imageRef', 'imageAlt', 'videoUrl'],
    coreServices: ['heading'],
    businessPackages: ['heading', 'description'],
    whyChooseUs: ['heading', 'description', 'closingStatement'],
    aboutSnapshot: ['imageRef', 'imageAlt', 'heading', 'description', 'linkLabel', 'linkTarget'],
    freeTools: ['heading', 'description'],
    reviews: ['ctaText', 'ctaTarget'],
    consultationCTA: ['heading', 'description', 'ctaLabel'],
    finalCTA: ['heading', 'description', 'ctaLabel']
  }[block.type];

  if (!textFields || !textFields.every((field) => isText(data[field]))) return false;

  const isTextArray = (items) => Array.isArray(items) && items.every(isText);
  const isObjectArray = (items, fields) => Array.isArray(items) &&
    items.every((item) => isRecord(item) && fields.every((field) => isText(item[field])));

  switch (block.type) {
    case 'hero':
      return isTextArray(data.bulletPoints) &&
        Array.isArray(data.trustMetrics) &&
        data.trustMetrics.every((metric) => isRecord(metric) && isText(metric.value) && isText(metric.label)) &&
        isSafeVideo(data.videoUrl);
    case 'coreServices':
      return Array.isArray(data.groups) && data.groups.every((group) =>
        isRecord(group) &&
        isText(group.id) &&
        isText(group.title) &&
        isText(group.description) &&
        isText(group.benefit) &&
        isText(group.cta) &&
        Array.isArray(group.links) &&
        group.links.every((link) => isRecord(link) && isText(link.label) && isText(link.href) && isSafeTarget(link.href))
      );
    case 'businessPackages':
      return Array.isArray(data.packages) && data.packages.every((item) =>
        (isText(item) && item.trim() !== '') ||
        (isRecord(item) &&
          isText(item.name) &&
          isText(item.description) &&
          isTextArray(item.benefits) &&
          isText(item.ctaText) &&
          isText(item.ctaTarget) &&
          isSafeTarget(item.ctaTarget))
      );
    case 'whyChooseUs':
      return isObjectArray(data.reasons, ['title', 'detail']);
    case 'aboutSnapshot':
      return isSafeTarget(data.imageRef) && isSafeTarget(data.linkTarget);
    case 'freeTools':
      return Array.isArray(data.tools) && data.tools.every((item) =>
        isRecord(item) && isText(item.title) && isText(item.href) && isSafeTarget(item.href)
      );
    case 'reviews':
      return typeof data.rating === 'number' &&
        Number.isFinite(data.rating) &&
        data.rating >= 0 &&
        data.rating <= 5 &&
        isObjectArray(data.reviews, ['text', 'author', 'badge']) &&
        isSafeTarget(data.ctaTarget);
    case 'consultationCTA':
    case 'finalCTA':
      return true;
    default:
      return false;
  }
};

export const normalizeHomepage = (page, { requirePublishable = false } = {}) => {
  if (!isRecord(page) || page.slug !== 'homepage' || !isText(page.title) || page.title.trim() === '') {
    throw invalidInput('Homepage must have a title and the reserved homepage slug.');
  }
  if (!['draft', 'published'].includes(page.status)) {
    throw invalidInput('Homepage status must be draft or published.');
  }
  if (page.meta_title !== undefined && !isText(page.meta_title)) {
    throw invalidInput('Homepage meta_title must be text.');
  }
  if (page.meta_description !== undefined && !isText(page.meta_description)) {
    throw invalidInput('Homepage meta_description must be text.');
  }
  if (!Array.isArray(page.blocks_json) || page.blocks_json.length !== HOMEPAGE_SECTION_TYPES.length) {
    throw invalidInput('Homepage must contain all nine supported sections.');
  }

  const seenTypes = new Set();
  const seenIds = new Set();
  const normalizedBlocks = page.blocks_json.map((block, index) => {
    if (!isRecord(block) || !HOMEPAGE_SECTION_TYPES.includes(block.type) ||
      !isText(block.id) || block.id.trim() === '' || !isRecord(block.data)) {
      throw invalidInput('Homepage contains an invalid section.');
    }
    if (seenTypes.has(block.type) || seenIds.has(block.id)) {
      throw invalidInput('Homepage section types and IDs must be unique.');
    }
    if (block.visibility !== undefined && typeof block.visibility !== 'boolean') {
      throw invalidInput(`Homepage section ${block.type} visibility must be boolean.`);
    }
    if (block.order !== undefined && (!Number.isFinite(block.order) || block.order < 0)) {
      throw invalidInput(`Homepage section ${block.type} order must be a non-negative number.`);
    }
    if (!validateHomepageBlockData(block) || !validateSafeUrls(block.data)) {
      throw invalidInput(`Homepage section ${block.type} contains invalid content or an unsafe URL.`);
    }
    if (requirePublishable) {
      const requiredTextFields = {
        hero: ['heading', 'description'],
        coreServices: ['heading'],
        businessPackages: ['heading', 'description'],
        whyChooseUs: ['heading', 'description'],
        aboutSnapshot: ['heading', 'description'],
        freeTools: ['heading', 'description'],
        reviews: ['ctaText'],
        consultationCTA: ['heading', 'description', 'ctaLabel'],
        finalCTA: ['heading', 'description', 'ctaLabel']
      }[block.type];
      if (requiredTextFields.some((field) => block.data[field].trim() === '')) {
        throw invalidInput(`Homepage section ${block.type} is missing required content.`);
      }
    }
    seenTypes.add(block.type);
    seenIds.add(block.id);
    return {
      ...block,
      visibility: block.visibility === undefined ? true : block.visibility,
      order: block.order === undefined ? index : block.order
    };
  });

  if (seenTypes.size !== HOMEPAGE_SECTION_TYPES.length) {
    throw invalidInput('Homepage must include each supported section exactly once.');
  }
  const orders = normalizedBlocks.map((block) => block.order);
  if (new Set(orders).size !== orders.length) {
    throw invalidInput('Homepage section order values must be unique.');
  }

  return {
    ...page,
    meta_title: page.meta_title || page.title,
    meta_description: page.meta_description || '',
    template: 'homepage',
    blocks_json: normalizedBlocks.sort((left, right) => left.order - right.order)
  };
};

const pageNormalizers = Object.freeze({
  homepage: normalizeHomepage,
  'contact-us': normalizeContactPage,
  'privacy-policy': normalizePrivacyPolicy,
  'photos-videos': normalizePhotosVideos,
  consultation: normalizeConsultationPage
});

export const isDedicatedPageSlug = (slug) => Object.hasOwn(pageNormalizers, slug);

export const normalizeDedicatedPage = (page, options) => {
  const normalizer = pageNormalizers[page.slug];
  return normalizer ? normalizer(page, options) : page;
};
