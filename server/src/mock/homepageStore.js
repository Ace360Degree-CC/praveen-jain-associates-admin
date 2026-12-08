import { randomUUID, randomBytes } from 'node:crypto';
import { open, mkdir, readFile, rename, unlink } from 'node:fs/promises';
import { dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BrandingSettingsValidationError, normalizeBrandingSettings } from '../settings/brandingPolicy.js';
import { createSampleHomepage, HOMEPAGE_SECTION_TYPES } from './homepageSample.js';
import {
  CONTACT_PAGE_BLOCK_ID,
  CONTACT_PAGE_BLOCK_TYPE,
  createDefaultContactPageContent,
  createSampleContactPage
} from './contactPageSample.js';
import {
  PRIVACY_POLICY_BLOCK_ID,
  PRIVACY_POLICY_BLOCK_TYPE,
  createSamplePrivacyPolicy
} from './privacyPolicySample.js';
import {
  PHOTOS_VIDEOS_BLOCK_ID,
  PHOTOS_VIDEOS_BLOCK_TYPE,
  createSamplePhotosVideos
} from './photosVideosSample.js';
import {
  CONSULTATION_PAGE_BLOCK_ID,
  CONSULTATION_PAGE_BLOCK_TYPE,
  CONSULTATION_SERVICE_SLUGS,
  createSampleConsultationPage
} from './consultationPageSample.js';

const DEFAULT_DATA_FILE = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../local-data/cms-data.json'
);

export class HomepageValidationError extends Error {}
export class PublishedPageDraftConflictError extends Error {}

const invalidInput = (message) => new HomepageValidationError(message);
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string';
const isPlainContactText = (value, maxLength = 3000) =>
  isText(value) &&
  value.length <= maxLength &&
  !/[<>]/.test(value) &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);

const OFFICE_ADDRESS_STORAGE_PREFIX = '__pjaa_office_address_v1__\n';
const OFFICE_ADDRESS_FIELD_LIMITS = {
  businessName: 120,
  addressLine1: 500,
  addressLine2: 150,
  locality: 120,
  city: 100,
  state: 100,
  pinCode: 20,
  country: 80
};

const emptyOfficeAddressFields = () =>
  Object.fromEntries(Object.keys(OFFICE_ADDRESS_FIELD_LIMITS).map((field) => [field, '']));

const SOCIAL_SETTING_DOMAINS = {
  social_linkedin_url: ['linkedin.com'],
  social_instagram_url: ['instagram.com'],
  social_facebook_url: ['facebook.com'],
  social_youtube_url: ['youtube.com']
};

const isAllowedSocialUrl = (value, domains) => {
  if (typeof value !== 'string' || value.length > 2048 || value !== value.trim() || /[\u0000-\u0020\\]/.test(value)) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      domains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`)) &&
      !url.username &&
      !url.password;
  } catch {
    return false;
  }
};

export const normalizeOfficeAddressFields = (value) => {
  if (!isRecord(value) ||
    Object.keys(value).length !== Object.keys(OFFICE_ADDRESS_FIELD_LIMITS).length ||
    Object.keys(value).some((field) => !Object.hasOwn(OFFICE_ADDRESS_FIELD_LIMITS, field))) {
    throw invalidInput('Office address fields are invalid.');
  }

  const fields = {};
  for (const [field, maxLength] of Object.entries(OFFICE_ADDRESS_FIELD_LIMITS)) {
    if (!isPlainContactText(value[field], maxLength)) {
      throw invalidInput(`${field} must be plain text of ${maxLength} characters or fewer.`);
    }
    fields[field] = value[field].trim();
  }

  if (fields.pinCode !== '') {
    const validPin = fields.country.toLowerCase() === 'india'
      ? /^\d{6}$/.test(fields.pinCode)
      : /^[A-Za-z0-9][A-Za-z0-9 -]{1,14}$/.test(fields.pinCode);
    if (!validPin) {
      throw invalidInput(fields.country.toLowerCase() === 'india'
        ? 'PIN code must contain exactly six digits for an Indian address.'
        : 'Postal code contains invalid characters or length.');
    }
  }

  if (Object.values(fields).filter(Boolean).join('\n').length > 500) {
    throw invalidInput('The formatted office address must be 500 characters or fewer.');
  }
  return fields;
};

export const parseOfficeAddressFields = (value) => {
  if (!isText(value) || value === '') return emptyOfficeAddressFields();
  if (!value.startsWith(OFFICE_ADDRESS_STORAGE_PREFIX)) {
    return { ...emptyOfficeAddressFields(), addressLine1: value };
  }

  let fields;
  try {
    fields = JSON.parse(value.slice(OFFICE_ADDRESS_STORAGE_PREFIX.length));
  } catch {
    throw invalidInput('Stored office address data is invalid.');
  }
  return normalizeOfficeAddressFields(fields);
};

export const formatOfficeAddress = (value) =>
  Object.values(parseOfficeAddressFields(value)).filter(Boolean).join('\n');

export const serializeOfficeAddressFields = (value) =>
  `${OFFICE_ADDRESS_STORAGE_PREFIX}${JSON.stringify(normalizeOfficeAddressFields(value))}`;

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

export const validateGlobalSettings = (settings) => {
  if (!isRecord(settings)) throw invalidInput('Global settings must be a JSON object.');
  let brandingSettings;
  try {
    brandingSettings = normalizeBrandingSettings(settings);
  } catch (error) {
    if (error instanceof BrandingSettingsValidationError) throw invalidInput(error.message);
    throw error;
  }
  const normalized = {};
  for (const [key, value] of Object.entries(settings)) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,99}$/.test(key) ||
      !['string', 'number', 'boolean'].includes(typeof value) ||
      (typeof value === 'number' && !Number.isFinite(value))) {
      throw invalidInput(`Global setting ${key} has an invalid value.`);
    }
    const text = Object.hasOwn(brandingSettings, key) ? brandingSettings[key] : String(value);
    if (text.length > 10000) throw invalidInput(`Global setting ${key} is too long.`);
    if (key === 'contact_phone' || key === 'whatsapp_number') {
      const digits = text.replace(/\D/g, '');
      if (text !== '' && (text.length > 30 || !/^\+?[\d ()-]+$/.test(text) || digits.length < 7 || digits.length > 15)) {
        throw invalidInput(`${key} must be a valid phone number.`);
      }
    }
    if (key === 'contact_email' && text !== '' &&
      !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(text)) {
      throw invalidInput('contact_email must be a valid email address.');
    }
    if (Object.hasOwn(SOCIAL_SETTING_DOMAINS, key) && text !== '' &&
      !isAllowedSocialUrl(text, SOCIAL_SETTING_DOMAINS[key])) {
      throw invalidInput(`${key} must be a valid HTTPS profile URL for its social platform.`);
    }
    if (key === 'office_address') {
      if (text.startsWith(OFFICE_ADDRESS_STORAGE_PREFIX)) {
        const fields = parseOfficeAddressFields(text);
        if (Object.values(fields).filter(Boolean).join('\n').length > 500) {
          throw invalidInput('The formatted office address must be 500 characters or fewer.');
        }
      } else if (!isPlainContactText(text, 500)) {
        throw invalidInput('office_address must be plain text of 500 characters or fewer.');
      }
    }
    normalized[key] = text;
  }
  return normalized;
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

const validateStore = (store) => {
  if (!isRecord(store) || store.version !== 1 || !Array.isArray(store.pages)) {
    throw new Error('Local CMS data file must contain version 1 and a pages array.');
  }
  if (store.settings !== undefined && !isRecord(store.settings)) {
    throw new Error('Local CMS settings must be a JSON object.');
  }
  if (store.pages.some((page) => !isRecord(page) || !isText(page.slug))) {
    throw new Error('Local CMS data file contains an invalid page record.');
  }
  return store;
};

export const createHomepageStore = ({ dataFilePath = DEFAULT_DATA_FILE } = {}) => {
  let writeQueue = Promise.resolve();
  const serializeWrite = (operation) => {
    const pending = writeQueue.then(operation, operation);
    writeQueue = pending.catch(() => {});
    return pending;
  };

  const readStore = async () => {
    const raw = await readFile(dataFilePath, 'utf8');
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(`Local CMS data file is not valid JSON: ${error.message}`);
    }
    return validateStore(parsed);
  };

  const writeStore = async (store) => {
    validateStore(store);
    const directory = dirname(dataFilePath);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const tempPath = resolve(directory, `.${basename(dataFilePath)}.${process.pid}.${randomBytes(8).toString('hex')}.tmp`);
    let file;
    try {
      file = await open(tempPath, 'wx', 0o600);
      await file.writeFile(`${JSON.stringify(store, null, 2)}\n`, 'utf8');
      await file.sync();
      await file.close();
      file = undefined;
      await rename(tempPath, dataFilePath);
    } catch (error) {
      if (file) await file.close();
      try {
        await unlink(tempPath);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') throw cleanupError;
      }
      throw error;
    }
  };

  const initialize = () => serializeWrite(async () => {
    let store;
    try {
      store = await readStore();
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      store = { version: 1, pages: [] };
    }
    let changed = false;
    if (!store.pages.some((page) => page.slug === 'homepage')) {
      store.pages.push(createSampleHomepage());
      changed = true;
    }
    if (!store.pages.some((page) => page.slug === 'contact-us')) {
      store.pages.push(createSampleContactPage());
      changed = true;
    } else {
      const contactPage = store.pages.find((page) => page.slug === 'contact-us');
      const contactBlock = contactPage.blocks_json?.[0];
      if (isRecord(contactBlock?.data) && contactBlock.data.heroForm === undefined) {
        contactBlock.data.heroForm = createDefaultContactPageContent().heroForm;
        changed = true;
      }
    }
    if (!store.pages.some((page) => page.slug === 'privacy-policy')) {
      store.pages.push(createSamplePrivacyPolicy());
      changed = true;
    }
    if (!store.pages.some((page) => page.slug === 'photos-videos')) {
      store.pages.push(createSamplePhotosVideos());
      changed = true;
    }
    if (!store.pages.some((page) => page.slug === 'consultation')) {
      store.pages.push(createSampleConsultationPage());
      changed = true;
    }
    if (changed) await writeStore(store);
    return store;
  });

  const listPages = async ({ includeTrash = false } = {}) => {
    const store = await readStore();
    return store.pages
      .filter((page) => includeTrash || !page.deleted_at)
      .map(({ id, title, slug, status, template, deleted_at, created_at, updated_at }) => ({
        id,
        title,
        slug,
        status,
        template,
        deleted_at: deleted_at || null,
        created_at,
        updated_at
      }));
  };

  const getPageBySlug = async (slug, { includeTrash = false } = {}) => {
    const store = await readStore();
    const page = store.pages.find((entry) => entry.slug === slug);
    if (!page || (page.deleted_at && !includeTrash)) return null;
    if (page.slug === 'homepage') {
      return normalizeHomepage(page, { requirePublishable: page.status === 'published' });
    }
    if (page.slug === 'contact-us') {
      return normalizeContactPage(page, { requirePublishable: page.status === 'published' });
    }
    if (page.slug === 'privacy-policy') {
      return normalizePrivacyPolicy(page, { requirePublishable: page.status === 'published' });
    }
    if (page.slug === 'photos-videos') {
      return normalizePhotosVideos(page, { requirePublishable: page.status === 'published' });
    }
    if (page.slug === 'consultation') {
      return normalizeConsultationPage(page, { requirePublishable: page.status === 'published' });
    }
    return page;
  };

  const getPageById = async (id) => {
    const store = await readStore();
    return store.pages.find((entry) => String(entry.id) === String(id)) || null;
  };

  const createPage = (input) => serializeWrite(async () => {
    if (!isRecord(input) || !isText(input.title) || !isText(input.slug) || input.title.trim() === '') {
      throw invalidInput('Title and slug are required.');
    }
    const slug = input.slug.toLowerCase().trim().replace(/[^a-z0-9-/]/g, '-').replace(/-+/g, '-');
    const store = await readStore();
    if (store.pages.some((page) => page.slug === slug)) {
      throw invalidInput('A page with this URL slug already exists.');
    }
    const now = new Date().toISOString();
    const page = {
      id: slug === 'homepage' ? 'homepage' : `local-${randomUUID()}`,
      title: input.title,
      slug,
      meta_title: input.meta_title || input.title,
      meta_description: input.meta_description || '',
      status: input.status || 'draft',
      template: input.template || (slug === 'homepage' ? 'homepage' : 'builder'),
      blocks_json: input.blocks ?? input.blocks_json ?? [],
      created_at: now,
      updated_at: now
    };
    if (!Array.isArray(page.blocks_json)) throw invalidInput('Page blocks must be an array.');
    const savedPage = slug === 'homepage'
      ? normalizeHomepage(page, { requirePublishable: page.status === 'published' })
      : slug === 'contact-us'
        ? normalizeContactPage(page, { requirePublishable: page.status === 'published' })
        : slug === 'privacy-policy'
          ? normalizePrivacyPolicy(page, { requirePublishable: page.status === 'published' })
          : slug === 'photos-videos'
            ? normalizePhotosVideos(page, { requirePublishable: page.status === 'published' })
            : slug === 'consultation'
              ? normalizeConsultationPage(page, { requirePublishable: page.status === 'published' })
              : page;
    store.pages.push(savedPage);
    await writeStore(store);
    return { id: page.id, slug: page.slug };
  });

  const updatePage = (id, input) => serializeWrite(async () => {
    if (!isRecord(input)) throw invalidInput('Page update must be a JSON object.');
    const store = await readStore();
    const index = store.pages.findIndex((entry) => String(entry.id) === String(id));
    if (index < 0) return null;
    const previous = store.pages[index];
    if (previous.deleted_at) return null;
    if (['homepage', 'contact-us', 'privacy-policy', 'photos-videos', 'consultation'].includes(previous.slug) &&
      previous.status === 'published' &&
      input.status !== 'published') {
      throw new PublishedPageDraftConflictError(
        'Published page updates require an explicit publish or separate draft storage.'
      );
    }
    if (previous.slug === 'homepage' && input.slug !== undefined && input.slug !== 'homepage') {
      throw new Error('The reserved homepage slug cannot be changed.');
    }
    if (!isRecord(input)) throw invalidInput('Page update must be a JSON object.');
    if (previous.slug === 'contact-us' && input.slug !== undefined && input.slug !== 'contact-us') {
      throw invalidInput('The reserved contact-us slug cannot be changed.');
    }
    if (previous.slug === 'privacy-policy' && input.slug !== undefined && input.slug !== 'privacy-policy') {
      throw invalidInput('The reserved privacy-policy slug cannot be changed.');
    }
    if (previous.slug === 'consultation' && input.slug !== undefined && input.slug !== 'consultation') {
      throw invalidInput('The reserved consultation slug cannot be changed.');
    }
    const allowedFields = ['title', 'slug', 'meta_title', 'meta_description', 'status', 'template'];
    const updates = Object.fromEntries(allowedFields
      .filter((field) => Object.hasOwn(input, field))
      .map((field) => [field, input[field]]));
    const updated = { ...previous, ...updates, updated_at: new Date().toISOString() };
    if (input.blocks !== undefined) updated.blocks_json = input.blocks;
    if (input.blocks_json !== undefined) updated.blocks_json = input.blocks_json;
    delete updated.blocks;
    if (updated.slug !== previous.slug) {
      if (!isText(updated.slug)) throw invalidInput('Page slug must be text.');
      updated.slug = updated.slug.toLowerCase().trim().replace(/[^a-z0-9-/]/g, '-').replace(/-+/g, '-');
    }
    if (updated.slug !== previous.slug && store.pages.some((page) => page.slug === updated.slug)) {
      throw invalidInput('Another page is already using this URL slug.');
    }
    if (updated.slug === 'privacy-policy' && previous.slug !== 'privacy-policy') {
      throw invalidInput('The reserved privacy-policy slug cannot be reassigned.');
    }
    if (updated.slug === 'photos-videos' && previous.slug !== 'photos-videos') {
      throw invalidInput('The reserved photos-videos slug cannot be reassigned.');
    }
    if (updated.slug === 'consultation' && previous.slug !== 'consultation') {
      throw invalidInput('The reserved consultation slug cannot be reassigned.');
    }
    if (updated.slug === 'homepage') {
      updated.slug = 'homepage';
      updated.template = 'homepage';
      const normalized = normalizeHomepage(updated, { requirePublishable: updated.status === 'published' });
      store.pages[index] = normalized;
    } else if (updated.slug === 'contact-us') {
      updated.template = 'contact-us';
      store.pages[index] = normalizeContactPage(updated, { requirePublishable: updated.status === 'published' });
    } else if (updated.slug === 'privacy-policy') {
      updated.template = 'privacy-policy';
      store.pages[index] = normalizePrivacyPolicy(updated, { requirePublishable: updated.status === 'published' });
    } else if (updated.slug === 'photos-videos') {
      updated.template = 'photos-videos';
      store.pages[index] = normalizePhotosVideos(updated, { requirePublishable: updated.status === 'published' });
    } else if (updated.slug === 'consultation') {
      updated.template = 'consultation';
      store.pages[index] = normalizeConsultationPage(updated, { requirePublishable: updated.status === 'published' });
    } else {
      if (!Array.isArray(updated.blocks_json)) throw invalidInput('Page blocks must be an array.');
      store.pages[index] = updated;
    }
    await writeStore(store);
    return store.pages[index];
  });

  const deletePage = (id) => serializeWrite(async () => {
    const store = await readStore();
    const index = store.pages.findIndex((entry) => String(entry.id) === String(id));
    if (index < 0) return false;
    store.pages.splice(index, 1);
    await writeStore(store);
    return true;
  });

  const archivePage = (id) => serializeWrite(async () => {
    const store = await readStore();
    const page = store.pages.find((entry) => String(entry.id) === String(id));
    if (!page || page.deleted_at) return false;
    page.deleted_at = new Date().toISOString();
    page.updated_at = page.deleted_at;
    await writeStore(store);
    return true;
  });

  const restorePage = (id) => serializeWrite(async () => {
    const store = await readStore();
    const page = store.pages.find((entry) => String(entry.id) === String(id));
    if (!page || !page.deleted_at) return false;
    delete page.deleted_at;
    page.updated_at = new Date().toISOString();
    await writeStore(store);
    return true;
  });

  const resetHomepage = () => serializeWrite(async () => {
    const store = await readStore();
    const sample = createSampleHomepage();
    const index = store.pages.findIndex((entry) => entry.slug === 'homepage');
    if (index < 0) {
      store.pages.push(sample);
    } else {
      store.pages[index] = { ...sample, id: store.pages[index].id, created_at: store.pages[index].created_at || sample.created_at };
    }
    await writeStore(store);
    return normalizeHomepage(store.pages.find((entry) => entry.slug === 'homepage'), { requirePublishable: true });
  });

  const getSettings = async ({ includeOfficeAddressFields = false } = {}) => {
    const store = await readStore();
    const settings = { ...(store.settings || {}) };
    if (Object.hasOwn(settings, 'office_address')) {
      settings.office_address = formatOfficeAddress(settings.office_address);
    }
    if (includeOfficeAddressFields) {
      settings.office_address_fields = parseOfficeAddressFields(store.settings?.office_address || '');
    }
    return settings;
  };

  const updateSettings = (settings) => serializeWrite(async () => {
    const input = isRecord(settings) ? { ...settings } : settings;
    if (isRecord(input) && Object.hasOwn(input, 'office_address_fields')) {
      input.office_address = serializeOfficeAddressFields(input.office_address_fields);
      delete input.office_address_fields;
    }
    const normalized = validateGlobalSettings(input);
    const store = await readStore();
    store.settings = { ...(store.settings || {}), ...normalized };
    await writeStore(store);
    const updatedSettings = { ...store.settings };
    if (Object.hasOwn(updatedSettings, 'office_address')) {
      updatedSettings.office_address = formatOfficeAddress(updatedSettings.office_address);
    }
    updatedSettings.office_address_fields = parseOfficeAddressFields(store.settings.office_address || '');
    return updatedSettings;
  });

  return {
    initialize,
    listPages,
    getPageBySlug,
    getPageById,
    createPage,
    updatePage,
    deletePage,
    archivePage,
    restorePage,
    resetHomepage,
    getSettings,
    updateSettings
  };
};

export const homepageStore = createHomepageStore();
