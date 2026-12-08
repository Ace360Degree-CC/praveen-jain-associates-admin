import React, { useEffect, useState } from 'react';
import { NavLink, useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { 
  Save, 
  ArrowLeft, 
  Plus, 
  Trash2, 
  MoveUp, 
  MoveDown, 
  Layers, 
  Globe,
  Eye,
  EyeOff,
  RotateCcw
} from 'lucide-react';
import { HomepageSectionEditor } from '../components/HomepageSectionEditor';
import { ContactUsBlockEditor } from '../components/ContactUsBlockEditor';
import { PhotosVideosBlockEditor } from '../components/PhotosVideosBlockEditor';
import { ConsultationBlockEditor } from '../components/ConsultationBlockEditor';
import { isSuperAdmin } from '../utils/auth';

interface Block {
  id: string;
  type: 'hero' | 'problems' | 'whatIs' | 'whoFor' | 'benefits' | 'process' | 'documents' | 'trust' | 'faqs' | 'moreKeywords' | 'finalCta' | 'cta' | 'coreServices' | 'businessPackages' | 'whyChooseUs' | 'aboutSnapshot' | 'freeTools' | 'reviews' | 'consultationCTA' | 'finalCTA' | 'contactUs' | 'privacyPolicy' | 'photosVideos' | 'consultationPage';
  data: any;
  visibility?: boolean;
  order?: number;
}

interface WebsitePageTemplate {
  title: string;
  slug: string;
  meta_title: string;
  meta_description: string;
  blocks_json: Block[];
}

const isWebsitePageTemplate = (value: unknown, expectedSlug?: string): value is WebsitePageTemplate => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const page = value as Record<string, unknown>;
  return typeof page.title === 'string' &&
    page.title.trim() !== '' &&
    typeof page.slug === 'string' &&
    page.slug.trim() !== '' &&
    (expectedSlug === undefined || page.slug === expectedSlug) &&
    (page.meta_title === undefined || typeof page.meta_title === 'string') &&
    (page.meta_description === undefined || typeof page.meta_description === 'string') &&
    Array.isArray(page.blocks_json) &&
    page.blocks_json.length > 0 &&
    page.blocks_json.every(
      (block) => Boolean(block) &&
        typeof block === 'object' &&
        !Array.isArray(block) &&
        typeof block.id === 'string' &&
        typeof block.type === 'string' &&
        Boolean(block.data) &&
        typeof block.data === 'object' &&
        !Array.isArray(block.data)
    );
};

const HOMEPAGE_SECTION_TYPES: Block['type'][] = [
  'hero',
  'coreServices',
  'businessPackages',
  'whyChooseUs',
  'aboutSnapshot',
  'freeTools',
  'reviews',
  'consultationCTA',
  'finalCTA'
];

const flattenText = (value: any): string[] => {
  if (typeof value === 'string') return value.trim() ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(flattenText);
  if (value && typeof value === 'object') return Object.values(value).flatMap(flattenText);
  return [];
};

export const PageBuilder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const isHomepage = id === 'homepage';
  const isContactUs = id === 'contact-us';
  const isPrivacyPolicy = id === 'privacy-policy';
  const isPhotosVideos = id === 'photos-videos';
  const isConsultation = id === 'consultation';
  const isDedicatedCmsPage = isHomepage || isContactUs || isPrivacyPolicy || isPhotosVideos || isConsultation;
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [status, setStatus] = useState('published');
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [recordId, setRecordId] = useState<string | number | null>(null);
  const [hasPublishedRecord, setHasPublishedRecord] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [loadingWebsiteContent, setLoadingWebsiteContent] = useState(false);
  const [bundledContentLoaded, setBundledContentLoaded] = useState(false);

  const applyWebsitePageTemplate = (page: WebsitePageTemplate, startAsDraft = false) => {
    setTitle(page.title);
    setSlug(page.slug);
    setMetaTitle(page.meta_title || page.title);
    setMetaDescription(page.meta_description || '');
    setBlocks(page.blocks_json.map((block, index) => ({
      ...block,
      visibility: block.visibility === undefined ? true : block.visibility,
      order: block.order === undefined ? index : block.order
    })));
    if (startAsDraft) setStatus('draft');
    setPreviewMode(false);
  };

  useEffect(() => {
    if (isContactUs) {
      fetchContactUsDetails();
      return;
    }
    if (isPrivacyPolicy) {
      fetchPrivacyPolicyDetails();
      return;
    }
    if (isPhotosVideos) {
      fetchPhotosVideosDetails();
      return;
    }
    if (isConsultation) {
      fetchConsultationDetails();
      return;
    }
    if (isHomepage) {
      fetchHomepageDetails();
      return;
    }
    if (!isNew) {
      fetchPageDetails();
    } else {
      setBlocks([
        {
          id: 'b-' + Date.now(),
          type: 'hero',
          data: {
            badge: '⚡ Fast Online CA Service',
            title: 'GST Audit & Compliance Service',
            heroLead: 'Complete GST Return Filing, Notice Resolution, and Annual Audit Support.',
            subtitle: 'Managed directly by qualified Chartered Accountants with 100% Online Processing.',
            primaryCtaText: 'Get Free CA Consultation',
            showForm: true,
          }
        },
        {
          id: 'b-' + (Date.now() + 1),
          type: 'problems',
          data: {
            heading: 'Common GST Issues Business Owners Face:',
            subheading: 'Ignoring GST notices or missing filing deadlines can lead to heavy penalties.',
            items: [
              'Received Mismatch Notice (GSTR-2B vs GSTR-3B)',
              'Cancelled GST Registration Due to Non-Filing',
              'Complex E-Way Bill & E-Invoicing Mismatches'
            ]
          }
        },
        {
          id: 'b-' + (Date.now() + 2),
          type: 'whatIs',
          data: {
            heading: 'What is Included in Our GST Audit Service?',
            points: [
              'Thorough reconciliation of Purchase & Sales registers',
              'Input Tax Credit (ITC) optimization to maximize tax savings',
              'Filing of Form GSTR-9 and GSTR-9C reconciliation statements'
            ],
            note: 'All filings are verified by senior Chartered Accountants before submission.'
          }
        },
        {
          id: 'b-' + (Date.now() + 3),
          type: 'process',
          data: {
            heading: 'OUR 4-STEP PROCESS',
            steps: [
              'Submit Details & Documents',
              'CA Reconciliation & Verification',
              'Draft Review & Client Approval',
              'Official GST Portal Filing'
            ]
          }
        },
        {
          id: 'b-' + (Date.now() + 4),
          type: 'faqs',
          data: {
            heading: 'Frequently Asked Questions',
            faqs: [
              { q: 'Is physical presence required for GST audit?', a: 'No, the entire process is conducted online via digital signature.' },
              { q: 'How fast can a GST notice be responded to?', a: 'Within 24 to 48 hours once all supporting invoices are shared.' }
            ]
          }
        },
        {
          id: 'b-' + (Date.now() + 5),
          type: 'finalCta',
          data: {
            heading: 'Ready to resolve your GST compliance with expert CAs?',
            text: 'Talk to our team today for fast, confidential assistance.',
            buttonText: 'Request Callback'
          }
        }
      ]);
    }
  }, [id]);

  const fetchContactUsDetails = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const response = await api.get('/admin/pages/slug/contact-us');
      const page = response.data;
      setRecordId(page.id);
      setHasPublishedRecord(page.status === 'published');
      setBundledContentLoaded(false);
      setTitle(page.title || 'Contact Us');
      setSlug('contact-us');
      setMetaTitle(page.meta_title || page.title || '');
      setMetaDescription(page.meta_description || '');
      setStatus(page.status || 'draft');
      setBlocks(page.blocks_json || []);
    } catch (error: any) {
      if (error.response?.status === 404) {
        setRecordId(null);
        setHasPublishedRecord(false);
        try {
          const response = await api.get<unknown>('/admin/pages/templates/contact-us');
          if (!isWebsitePageTemplate(response.data, 'contact-us')) throw new Error('The bundled Contact Us content has an invalid format.');
          applyWebsitePageTemplate(response.data, true);
          setBundledContentLoaded(true);
        } catch (templateError: any) {
          setErrorMessage(templateError.response?.data?.error || templateError.message || 'Unable to load bundled Contact Us content.');
        }
      } else {
        setErrorMessage(error.response?.data?.error || 'Unable to load Contact Us page content.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchHomepageDetails = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const response = await api.get('/admin/pages/slug/homepage');
      const page = response.data;
      setRecordId(page.id);
      setHasPublishedRecord(page.status === 'published');
      setBundledContentLoaded(false);
      setTitle(page.title || 'Homepage');
      setSlug('homepage');
      setMetaTitle(page.meta_title || page.title || '');
      setMetaDescription(page.meta_description || '');
      setStatus(page.status || 'draft');
      setBlocks((page.blocks_json || []).map((block: Block, index: number) => ({
        ...block,
        visibility: block.visibility === undefined ? true : block.visibility,
        order: block.order === undefined ? index : block.order
      })));
    } catch (error: any) {
      if (error.response?.status === 404) {
        setRecordId(null);
        setHasPublishedRecord(false);
        try {
          const response = await api.get<unknown>('/admin/pages/templates/homepage');
          if (!isWebsitePageTemplate(response.data, 'homepage')) throw new Error('The bundled Homepage content has an invalid format.');
          applyWebsitePageTemplate(response.data, true);
          setBundledContentLoaded(true);
        } catch (templateError: any) {
          setErrorMessage(templateError.response?.data?.error || templateError.message || 'Unable to load bundled Homepage content.');
        }
      } else {
        setErrorMessage(error.response?.data?.error || 'Unable to load homepage content.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchPrivacyPolicyDetails = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const response = await api.get('/admin/pages/slug/privacy-policy');
      const page = response.data;
      setRecordId(page.id);
      setHasPublishedRecord(page.status === 'published');
      setBundledContentLoaded(false);
      setTitle(page.title || 'Privacy Policy');
      setSlug('privacy-policy');
      setMetaTitle(page.meta_title || page.title || '');
      setMetaDescription(page.meta_description || '');
      setStatus(page.status || 'draft');
      setBlocks(page.blocks_json || []);
    } catch (error: any) {
      if (error.response?.status === 404) {
        setRecordId(null);
        setHasPublishedRecord(false);
        try {
          const response = await api.get<unknown>('/admin/pages/templates/privacy-policy');
          if (!isWebsitePageTemplate(response.data, 'privacy-policy')) throw new Error('The bundled Privacy Policy content has an invalid format.');
          applyWebsitePageTemplate(response.data, true);
          setBundledContentLoaded(true);
        } catch (templateError: any) {
          setErrorMessage(templateError.response?.data?.error || templateError.message || 'Unable to load bundled Privacy Policy content.');
        }
      } else {
        setErrorMessage(error.response?.data?.error || 'Unable to load Privacy Policy content.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchPhotosVideosDetails = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const response = await api.get('/admin/pages/slug/photos-videos');
      const page = response.data;
      setRecordId(page.id);
      setHasPublishedRecord(page.status === 'published');
      setBundledContentLoaded(false);
      setTitle(page.title || 'Photos & Videos');
      setSlug('photos-videos');
      setMetaTitle(page.meta_title || page.title || '');
      setMetaDescription(page.meta_description || '');
      setStatus(page.status || 'draft');
      setBlocks(page.blocks_json || []);
    } catch (error: any) {
      if (error.response?.status === 404) {
        setRecordId(null);
        setHasPublishedRecord(false);
        try {
          const response = await api.get<unknown>('/admin/pages/templates/photos-videos');
          if (!isWebsitePageTemplate(response.data, 'photos-videos')) throw new Error('The bundled Photos & Videos content has an invalid format.');
          applyWebsitePageTemplate(response.data, true);
          setBundledContentLoaded(true);
        } catch (templateError: any) {
          setErrorMessage(templateError.response?.data?.error || templateError.message || 'Unable to load bundled Photos & Videos content.');
        }
      } else {
        setErrorMessage(error.response?.data?.error || 'Unable to load Photos & Videos content.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchConsultationDetails = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const response = await api.get('/admin/pages/slug/consultation');
      const page = response.data;
      setRecordId(page.id);
      setHasPublishedRecord(page.status === 'published');
      setBundledContentLoaded(false);
      setTitle(page.title || 'Consultation');
      setSlug('consultation');
      setMetaTitle(page.meta_title || page.title || '');
      setMetaDescription(page.meta_description || '');
      setStatus(page.status || 'draft');
      setBlocks(page.blocks_json || []);
    } catch (error: any) {
      if (error.response?.status === 404) {
        setRecordId(null);
        setHasPublishedRecord(false);
        try {
          const response = await api.get<unknown>('/admin/pages/templates/consultation');
          if (!isWebsitePageTemplate(response.data, 'consultation')) throw new Error('The bundled Consultation content has an invalid format.');
          applyWebsitePageTemplate(response.data, true);
          setBundledContentLoaded(true);
        } catch (templateError: any) {
          setErrorMessage(templateError.response?.data?.error || templateError.message || 'Unable to load bundled Consultation content.');
        }
      } else {
        setErrorMessage(error.response?.data?.error || 'Unable to load Consultation page content.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchPageDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/pages`);
      const page = res.data.find((p: any) => String(p.id) === String(id));
      if (page) {
        const detailRes = await api.get(`/admin/pages/slug/${encodeURIComponent(page.slug)}`);
        setRecordId(detailRes.data.id);
        setTitle(detailRes.data.title);
        setSlug(detailRes.data.slug);
        setMetaTitle(detailRes.data.meta_title || detailRes.data.title);
        setMetaDescription(detailRes.data.meta_description || '');
        setStatus(detailRes.data.status || 'published');
        setBlocks(detailRes.data.blocks_json || []);
      }
    } catch {
      setErrorMessage('Unable to load page content.');
    } finally {
      setLoading(false);
    }
  };

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    if (isNew && !slug) {
      setSlug(newTitle.toLowerCase().trim().replace(/[^a-z0-9-/]/g, '-').replace(/-+/g, '-'));
    }
  };

  const addBlock = (type: Block['type']) => {
    const newId = 'b-' + Date.now();
    let defaultData: any = {};

    if (type === 'hero') {
      defaultData = { badge: '⚡ Service', title: 'Page Title', heroLead: 'Lead explanation', subtitle: 'Sub text', primaryCtaText: 'Request Callback', showForm: true };
    } else if (type === 'problems') {
      defaultData = { heading: 'Common Challenges Owners Face:', items: ['Problem 1', 'Problem 2'] };
    } else if (type === 'whatIs') {
      defaultData = { heading: 'What is Included?', points: ['Point 1', 'Point 2'], note: 'Important note...' };
    } else if (type === 'whoFor') {
      defaultData = { heading: 'WHO SHOULD APPLY?', items: ['Private Limited Companies', 'LLP & Partnerships'] };
    } else if (type === 'benefits') {
      defaultData = { benefitsHeading: 'BENEFITS OF SERVICE', items: ['Benefit 1'], importantHeading: 'IMPORTANT POINTS', important: ['Point 1'] };
    } else if (type === 'process') {
      defaultData = { heading: 'OUR PROCESS', steps: ['Step 1: Submit Details', 'Step 2: CA Review', 'Step 3: Filing'] };
    } else if (type === 'documents') {
      defaultData = { heading: 'DOCUMENTS REQUIRED', items: ['PAN Card & Aadhaar', 'Bank Statements'] };
    } else if (type === 'trust') {
      defaultData = { heading: 'Trusted by Businesses', reviews: ['Great CA service!', 'Quick resolution.'] };
    } else if (type === 'faqs') {
      defaultData = { heading: 'Frequently Asked Questions', faqs: [{ q: 'Question?', a: 'Answer.' }] };
    } else if (type === 'moreKeywords') {
      defaultData = { title: 'Related Topics & Keywords', keywords: ['GST Return', 'CA Audit', 'Tax Notice'] };
    } else if (type === 'finalCta' || type === 'cta') {
      defaultData = { heading: 'Ready to proceed?', text: 'Contact our CA team today.', buttonText: 'Request Callback' };
    }

    setBlocks([...blocks, { id: newId, type, data: defaultData }]);
  };

  const updateBlockData = (blockId: string, newData: any) => {
    setBlocks(blocks.map((b) => (b.id === blockId ? { ...b, data: newData } : b)));
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= blocks.length) return;
    const updated = [...blocks];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;
    setBlocks(updated);
  };

  const removeBlock = (blockId: string) => {
    setBlocks(blocks.filter((b) => b.id !== blockId));
  };

  const updateHomepageBlockData = (blockId: string, data: Record<string, any>) => {
    setBlocks((current) => current.map((block) => block.id === blockId ? { ...block, data } : block));
  };

  const moveHomepageSection = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= blocks.length) return;
    setBlocks((current) => {
      const reordered = [...current];
      [reordered[index], reordered[newIndex]] = [reordered[newIndex], reordered[index]];
      return reordered.map((block, order) => ({ ...block, order }));
    });
  };

  const validateHomepage = () => {
    if (blocks.length !== HOMEPAGE_SECTION_TYPES.length ||
      new Set(blocks.map((block) => block.type)).size !== HOMEPAGE_SECTION_TYPES.length ||
      HOMEPAGE_SECTION_TYPES.some((type) => !blocks.some((block) => block.type === type))) {
      return 'Homepage must include each of its nine sections exactly once.';
    }

    if (status === 'published') {
      const requiredFields: Record<string, string[]> = {
        hero: ['heading', 'description'],
        coreServices: ['heading'],
        businessPackages: ['heading', 'description'],
        whyChooseUs: ['heading', 'description'],
        aboutSnapshot: ['heading', 'description'],
        freeTools: ['heading', 'description'],
        reviews: ['ctaText'],
        consultationCTA: ['heading', 'description', 'ctaLabel'],
        finalCTA: ['heading', 'description', 'ctaLabel']
      };
      for (const block of blocks) {
        if (requiredFields[block.type]?.some((field) => typeof block.data[field] !== 'string' || !block.data[field].trim())) {
          return `Add the required content in the ${block.type} section before publishing.`;
        }
      }
    }
    return '';
  };

  const validateContactUs = () => {
    if (blocks.length !== 1 || blocks[0].id !== 'contact-us-content' || blocks[0].type !== 'contactUs') {
      return 'Contact Us must contain its supported content block.';
    }
    if (status === 'published') {
      const requiredFields = [
        ['intro', 'badge'], ['intro', 'heading'], ['intro', 'subheading'], ['intro', 'description'],
        ['intro', 'callCtaLabel'], ['intro', 'whatsappCtaLabel'],
        ['heroForm', 'heading'], ['heroForm', 'description'], ['heroForm', 'submitLabel'],
        ['getInTouch', 'heading'], ['getInTouch', 'description'], ['getInTouch', 'closingText'],
        ['contactDetails', 'heading'], ['contactDetails', 'addressLabel'], ['contactDetails', 'phoneLabel'],
        ['contactDetails', 'emailLabel'], ['contactDetails', 'hoursLabel'], ['contactDetails', 'officeHours'],
        ['map', 'heading'], ['map', 'description'], ['map', 'embedUrl'], ['map', 'linkLabel'],
        ['quickForm', 'heading'], ['quickForm', 'description'], ['quickForm', 'submitLabel'],
        ['finalCta', 'heading'], ['finalCta', 'description'],
        ['finalCta', 'callCtaLabel'], ['finalCta', 'whatsappCtaLabel']
      ] as const;
      if (requiredFields.some(([group, field]) => !blocks[0].data[group]?.[field]?.trim())) {
        return 'Complete the required Contact Us content before publishing.';
      }
    }
    return '';
  };

  const validatePrivacyPolicy = () => {
    if (blocks.length !== 1 || blocks[0].id !== 'privacy-policy-content' || blocks[0].type !== 'privacyPolicy') {
      return 'Privacy Policy must contain its supported content block.';
    }
    return '';
  };

  const validatePhotosVideos = () => {
    if (blocks.length !== 1 || blocks[0].id !== 'photos-videos-content' || blocks[0].type !== 'photosVideos') {
      return 'Photos & Videos must contain its supported content block.';
    }
    if (status === 'published') {
      const content = blocks[0].data;
      if (!content || typeof content !== 'object' ||
        !content.heading?.trim() || !content.description?.trim() || !content.items?.length) {
        return 'Add a heading, introduction, and at least one media item before publishing.';
      }
      if (content.items.some((item: any) =>
        !item.title?.trim() ||
        !item.src?.trim() ||
        (item.kind === 'photo' && !item.altText?.trim()))) {
        return 'Complete each media item before publishing.';
      }
    }
    return '';
  };

  const validateConsultation = () => {
    if (blocks.length !== 1 || blocks[0].id !== 'consultation-content' || blocks[0].type !== 'consultationPage') {
      return 'Consultation must contain its supported content block.';
    }
    if (status === 'published') {
      const missingText = (value: any): boolean => {
        if (typeof value === 'string') return !value.trim();
        if (Array.isArray(value)) return value.length === 0 || value.some(missingText);
        if (value && typeof value === 'object') return Object.values(value).some(missingText);
        return false;
      };
      if (missingText(blocks[0].data)) {
        return 'Complete all Consultation content before publishing.';
      }
    }
    return '';
  };

  const handleLoadWebsiteContent = async () => {
    const templateSlug = isHomepage
      ? 'homepage'
      : isContactUs
        ? 'contact-us'
        : isPrivacyPolicy
          ? 'privacy-policy'
          : isPhotosVideos
            ? 'photos-videos'
            : isConsultation
              ? 'consultation'
              : null;
    if (!templateSlug) return;
    if (!window.confirm(
      'Load the bundled sample content into this editor? This changes the form only and makes no database request. Saving over an existing published page is blocked because separate draft storage is not configured.'
    )) return;

    setLoadingWebsiteContent(true);
    setErrorMessage('');
    setSaveMessage('');
    try {
      const response = await api.get<unknown>(`/admin/pages/templates/${templateSlug}`);
      if (!isWebsitePageTemplate(response.data, templateSlug)) {
        throw new Error('The bundled page content has an invalid format.');
      }
      applyWebsitePageTemplate(response.data);
      setBundledContentLoaded(true);
      setSaveMessage(hasPublishedRecord
        ? 'Bundled sample content loaded in the editor only. Saving it over this published page is blocked until separate draft storage is available.'
        : 'Bundled sample content loaded into the editor only. Nothing has been saved.');
    } catch (error: any) {
      setErrorMessage(error.response?.data?.error || error.message || 'Unable to load bundled page content.');
    } finally {
      setLoadingWebsiteContent(false);
    }
  };

  const handleSave = async () => {
    if (isDedicatedCmsPage && hasPublishedRecord && bundledContentLoaded) {
      setErrorMessage('This published page cannot be replaced with bundled content without separate draft storage.');
      setSaveMessage('');
      return;
    }
    if (isDedicatedCmsPage && hasPublishedRecord && status === 'draft') {
      setErrorMessage('Cannot save a draft over a published page without separate draft storage.');
      setSaveMessage('');
      return;
    }
    if (!title || !slug) {
      setErrorMessage('Please fill in Page Title and URL Slug.');
      return;
    }
    if (isHomepage) {
      const validationError = validateHomepage();
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }
    }
    if (isContactUs) {
      const validationError = validateContactUs();
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }
    }
    if (isPrivacyPolicy) {
      const validationError = validatePrivacyPolicy();
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }
    }
    if (isPhotosVideos) {
      const validationError = validatePhotosVideos();
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }
    }
    if (isConsultation) {
      const validationError = validateConsultation();
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }
    }
    setSaving(true);
    setErrorMessage('');
    setSaveMessage('');
    try {
      const payload = {
        title,
        slug: isHomepage ? 'homepage' : isContactUs ? 'contact-us' : isPrivacyPolicy ? 'privacy-policy' : isPhotosVideos ? 'photos-videos' : isConsultation ? 'consultation' : slug,
        meta_title: metaTitle || title,
        meta_description: metaDescription,
        status,
        template: isHomepage ? 'homepage' : isContactUs ? 'contact-us' : isPrivacyPolicy ? 'privacy-policy' : isPhotosVideos ? 'photos-videos' : isConsultation ? 'consultation' : 'builder',
        blocks: isHomepage
          ? blocks.map((block, order) => ({ ...block, order, visibility: block.visibility !== false }))
          : isContactUs
            ? blocks.map((block) => ({ ...block, order: 0, visibility: true }))
            : isPrivacyPolicy || isPhotosVideos || isConsultation
              ? blocks.map((block) => ({ ...block, order: 0, visibility: true }))
            : blocks,
      };

      if (isHomepage) {
        const response = recordId
          ? await api.put(`/admin/pages/${recordId}`, payload)
          : await api.post('/admin/pages', payload);
        if (response.data.id !== undefined) setRecordId(response.data.id);
        setSlug('homepage');
        setSaveMessage(status === 'published' ? 'Homepage saved and published.' : 'Homepage draft saved.');
      } else if (isContactUs) {
        const response = recordId
          ? await api.put(`/admin/pages/${recordId}`, payload)
          : await api.post('/admin/pages', payload);
        if (response.data.id !== undefined) setRecordId(response.data.id);
        setSlug('contact-us');
        setSaveMessage(status === 'published' ? 'Contact Us page saved and published.' : 'Contact Us draft saved.');
      } else if (isPrivacyPolicy) {
        const response = recordId
          ? await api.put(`/admin/pages/${recordId}`, payload)
          : await api.post('/admin/pages', payload);
        if (response.data.id !== undefined) setRecordId(response.data.id);
        setSlug('privacy-policy');
        setSaveMessage(status === 'published' ? 'Privacy Policy saved and published.' : 'Privacy Policy draft saved.');
      } else if (isPhotosVideos) {
        const response = recordId
          ? await api.put(`/admin/pages/${recordId}`, payload)
          : await api.post('/admin/pages', payload);
        if (response.data.id !== undefined) setRecordId(response.data.id);
        setSlug('photos-videos');
        setSaveMessage(status === 'published' ? 'Photos & Videos saved and published.' : 'Photos & Videos draft saved.');
      } else if (isConsultation) {
        const response = recordId
          ? await api.put(`/admin/pages/${recordId}`, payload)
          : await api.post('/admin/pages', payload);
        if (response.data.id !== undefined) setRecordId(response.data.id);
        setSlug('consultation');
        setSaveMessage(status === 'published' ? 'Consultation page saved and published.' : 'Consultation draft saved.');
      } else {
        if (isNew) {
          await api.post('/admin/pages', payload);
        } else {
          await api.put(`/admin/pages/${recordId ?? id}`, payload);
        }
        alert('Page saved successfully!');
        navigate('/pages');
      }
      if (isDedicatedCmsPage) {
        setHasPublishedRecord(status === 'published');
        setBundledContentLoaded(false);
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || 'Failed to save page.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-xs text-slate-500">Loading Page Builder...</div>;
  }

  return (
    <div className="space-y-8 pb-24 max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-5">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/pages')}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{isHomepage ? 'Homepage Editor' : isContactUs ? 'Contact Us Editor' : isPrivacyPolicy ? 'Privacy Policy Editor' : isPhotosVideos ? 'Photos & Videos Editor' : isConsultation ? 'Consultation Editor' : isNew ? 'Create New Page' : `Edit: ${title}`}</h1>
            <p className="text-xs text-red-600 font-mono font-semibold">/{slug || 'url-slug'}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {isDedicatedCmsPage && (
            <button
              type="button"
              onClick={handleLoadWebsiteContent}
              disabled={loadingWebsiteContent}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              {loadingWebsiteContent ? 'Loading Website Content...' : 'Load Website Content'}
            </button>
          )}
          {isDedicatedCmsPage && (
            <button
              type="button"
              onClick={() => setPreviewMode((current) => !current)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-4 w-4" />
              {previewMode ? 'Back to Editor' : status === 'draft' ? 'Preview Draft' : 'Preview Changes'}
            </button>
          )}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-white border border-slate-200 text-xs font-semibold text-slate-800 px-3 py-2.5 rounded-xl outline-none shadow-xs"
          >
            <option value="published">Published — visible on Website</option>
            <option value="draft">Draft — hidden; separate storage unavailable for published pages</option>
          </select>

          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-md shadow-red-600/20 flex items-center space-x-2 text-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : isDedicatedCmsPage
              ? status === 'published'
                ? bundledContentLoaded && hasPublishedRecord ? 'Save blocked' : 'Save & Publish'
                : hasPublishedRecord ? 'Draft save unavailable' : 'Save Draft'
              : 'Save & Publish Page'}</span>
          </button>
        </div>
      </div>

      {isDedicatedCmsPage && (
        <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-900">
          Published content stays in the existing page record. Preview uses the editor state only. Because separate draft storage is not configured, saving a draft over a published page or saving loaded bundled content over it is blocked; valid published edits can still be saved explicitly.
        </p>
      )}

      {errorMessage && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {errorMessage}
        </div>
      )}
      {saveMessage && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {saveMessage}
        </div>
      )}

      {/* Page Metadata Settings / Page Name */}
      {isSuperAdmin() ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <Globe className="w-4 h-4 text-red-600" />
            <span>SEO & Page Settings</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{isHomepage ? 'Homepage Title' : isContactUs ? 'Contact Us Page Title' : isPrivacyPolicy ? 'Privacy Policy Title' : isPhotosVideos ? 'Photos & Videos Title' : isConsultation ? 'Consultation Page Title' : 'Page Title'}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder={isHomepage ? 'Homepage title' : 'e.g. GST Audit & Notice Resolution'}
                className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">URL Slug</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                readOnly={isHomepage || isContactUs || isPrivacyPolicy || isPhotosVideos || isConsultation}
                placeholder={isHomepage ? 'homepage' : isPrivacyPolicy ? 'privacy-policy' : isPhotosVideos ? 'photos-videos' : isConsultation ? 'consultation' : 'e.g. gst-audit-guidance'}
                className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-red-600 font-mono font-bold outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Meta Title</label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Google Search Title"
                className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Meta Description</label>
              <input
                type="text"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Search description snippet..."
                className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Page Name</span>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">{title || 'Untitled Page'}</h2>
          </div>
          <span className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">/{slug}</span>
        </div>
      )}

      {/* Block Selector Toolbar */}
      {!isDedicatedCmsPage && <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-xs">
        <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-2">
          <Layers className="w-4 h-4 text-red-600" />
          <span>Add Section Block:</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => addBlock('hero')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>1. Hero Section</span>
          </button>
          <button onClick={() => addBlock('problems')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>2. Problems Cards</span>
          </button>
          <button onClick={() => addBlock('whatIs')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>3. Overview & Points</span>
          </button>
          <button onClick={() => addBlock('whoFor')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>4. Who Should Apply</span>
          </button>
          <button onClick={() => addBlock('benefits')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>5. Benefits & Notes</span>
          </button>
          <button onClick={() => addBlock('process')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>6. Process Steps</span>
          </button>
          <button onClick={() => addBlock('documents')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>7. Documents Required</span>
          </button>
          <button onClick={() => addBlock('trust')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>8. Client Reviews</span>
          </button>
          <button onClick={() => addBlock('faqs')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>9. FAQs</span>
          </button>
          <button onClick={() => addBlock('moreKeywords')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>10. Topics / Tags</span>
          </button>
          <button onClick={() => addBlock('finalCta')} className="bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 flex items-center space-x-1 cursor-pointer transition-colors">
            <Plus className="w-3.5 h-3.5 text-red-600" />
            <span>11. Final Call-to-Action</span>
          </button>
        </div>
      </div>}

      {isHomepage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Homepage sections</h2>
            <p className="mt-1 text-xs text-slate-500">Reorder sections, hide or show each section on the Website, and edit its content.</p>
          </div>
        </div>
      )}

      {isContactUs && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Contact Us page content</h2>
            <p className="mt-1 text-xs text-slate-500">Address and contact details are managed in Global Site Settings. Map, directions, and working hours are managed here.</p>
          </div>
          <NavLink to="/settings" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Edit Global Contact Settings
          </NavLink>
        </div>
      )}

      {isPrivacyPolicy && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Privacy Policy content</h2>
          <p className="mt-1 text-xs text-slate-500">
            Edit the existing policy text and lists below. The Website’s current section order, layout, and design stay fixed.
          </p>
        </div>
      )}

      {isPhotosVideos && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Photos & Videos gallery</h2>
          <p className="mt-1 text-xs text-slate-500">
            Manage the public gallery with hosted media links. Uploads and a media library are not part of this editor.
          </p>
        </div>
      )}

      {isConsultation && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Consultation page content</h2>
          <p className="mt-1 text-xs text-slate-500">
            Edit all existing Consultation page copy while preserving its sections, design, callback flow, and service destinations.
          </p>
        </div>
      )}

      {/* Rendered Block Forms */}
      <div className="space-y-4">
        {isDedicatedCmsPage && previewMode ? (
          blocks
            .map((block, index) => ({ block, index }))
            .filter(({ block }) => block.visibility !== false)
            .sort((left, right) => (left.block.order ?? left.index) - (right.block.order ?? right.index))
            .map(({ block, index }) => (
              <article key={block.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-600">
                  Section {index + 1} · {block.type}
                </p>
                <h2 className="mt-2 text-lg font-bold text-slate-900">
                  {block.data.heading || block.data.title || block.data.hero?.title || block.data.badge || block.type}
                </h2>
                <div className="mt-3 space-y-1">
                  {flattenText(block.data).slice(0, 6).map((text, textIndex) => (
                    <p key={`${block.id}-${textIndex}`} className="text-xs leading-relaxed text-slate-600">{text}</p>
                  ))}
                </div>
              </article>
            ))
        ) : blocks.map((block, index) => (
          <div key={block.id} className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-xs">
            {/* Header controls */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center space-x-2">
                <span className="w-5 h-5 rounded-full bg-red-50 text-red-600 text-[10px] flex items-center justify-center font-bold border border-red-200">
                  {index + 1}
                </span>
                <span>{block.type.toUpperCase()} SECTION BLOCK</span>
              </span>

              <div className="flex items-center space-x-1">
                {!isContactUs && !isPrivacyPolicy && !isPhotosVideos && !isConsultation && (
                  <>
                    <button
                      type="button"
                      onClick={() => isHomepage ? moveHomepageSection(index, 'up') : moveBlock(index, 'up')}
                      disabled={index === 0}
                      className="p-1.5 text-slate-400 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      aria-label={`Move ${block.type} section up`}
                    >
                      <MoveUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => isHomepage ? moveHomepageSection(index, 'down') : moveBlock(index, 'down')}
                      disabled={index === blocks.length - 1}
                      className="p-1.5 text-slate-400 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                      aria-label={`Move ${block.type} section down`}
                    >
                      <MoveDown className="w-4 h-4" />
                    </button>
                    {isHomepage ? (
                      <button
                        type="button"
                        onClick={() => setBlocks((current) => current.map((item) => item.id === block.id
                          ? { ...item, visibility: item.visibility === false }
                          : item))}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                        aria-label={`${block.visibility === false ? 'Show' : 'Hide'} ${block.type} section on Website`}
                      >
                        {block.visibility === false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        {block.visibility === false ? 'Show on Website' : 'Hide on Website'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => removeBlock(block.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${block.type} section`}
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove section
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {isHomepage ? (
              <HomepageSectionEditor
                data={block.data}
                onChange={(data) => updateHomepageBlockData(block.id, data)}
              />
            ) : isContactUs ? (
              <ContactUsBlockEditor
                data={block.data}
                onChange={(data) => updateBlockData(block.id, data)}
              />
            ) : isPrivacyPolicy ? (
              <HomepageSectionEditor
                data={block.data}
                onChange={(data) => updateBlockData(block.id, data)}
              />
            ) : isPhotosVideos ? (
              <PhotosVideosBlockEditor
                data={block.data}
                onChange={(data) => updateBlockData(block.id, data)}
              />
            ) : isConsultation ? (
              <ConsultationBlockEditor
                data={block.data}
                onChange={(data) => updateBlockData(block.id, data)}
              />
            ) : (
            <>
            {/* HERO BLOCK */}
            {block.type === 'hero' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 mb-1 font-semibold">Badge Tagline</label>
                    <input
                      type="text"
                      value={block.data.badge || ''}
                      onChange={(e) => updateBlockData(block.id, { ...block.data, badge: e.target.value })}
                      placeholder="e.g. GST · Registration & Audit"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1 font-semibold">Primary CTA Button Label</label>
                    <input
                      type="text"
                      value={block.data.primaryCtaText || ''}
                      onChange={(e) => updateBlockData(block.id, { ...block.data, primaryCtaText: e.target.value })}
                      placeholder="e.g. Request Callback"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Main Heading (H1)</label>
                  <input
                    type="text"
                    value={block.data.title || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, title: e.target.value })}
                    placeholder="Headline"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 font-bold outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Hero Lead Description</label>
                  <input
                    type="text"
                    value={block.data.heroLead || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, heroLead: e.target.value })}
                    placeholder="Short introduction paragraph..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>
              </div>
            )}

            {/* PROBLEMS BLOCK */}
            {block.type === 'problems' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Section Heading</label>
                  <input
                    type="text"
                    value={block.data.heading || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, heading: e.target.value })}
                    placeholder="e.g. Common Problems Business Owners Face:"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-semibold text-red-600">Problem Items List</label>
                  {(block.data.items || []).map((item: string, i: number) => (
                    <div key={i} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const updated = [...block.data.items];
                          updated[i] = e.target.value;
                          updateBlockData(block.id, { ...block.data, items: updated });
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                      />
                      <button
                        onClick={() => {
                          const updated = block.data.items.filter((_: any, idx: number) => idx !== i);
                          updateBlockData(block.id, { ...block.data, items: updated });
                        }}
                        className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const updated = [...(block.data.items || []), 'New Problem Point'];
                      updateBlockData(block.id, { ...block.data, items: updated });
                    }}
                    className="text-red-600 hover:underline text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Problem Point</span>
                  </button>
                </div>
              </div>
            )}

            {/* WHAT IS BLOCK */}
            {block.type === 'whatIs' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Section Heading</label>
                  <input
                    type="text"
                    value={block.data.heading || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, heading: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-semibold text-red-600">Key Points (With Checkmarks)</label>
                  {(block.data.points || []).map((point: string, i: number) => (
                    <div key={i} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={point}
                        onChange={(e) => {
                          const updated = [...block.data.points];
                          updated[i] = e.target.value;
                          updateBlockData(block.id, { ...block.data, points: updated });
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                      />
                      <button
                        onClick={() => {
                          const updated = block.data.points.filter((_: any, idx: number) => idx !== i);
                          updateBlockData(block.id, { ...block.data, points: updated });
                        }}
                        className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const updated = [...(block.data.points || []), 'New Overview Point'];
                      updateBlockData(block.id, { ...block.data, points: updated });
                    }}
                    className="text-red-600 hover:underline text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Key Point</span>
                  </button>
                </div>
              </div>
            )}

            {/* PROCESS STEPS BLOCK */}
            {block.type === 'process' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Section Heading</label>
                  <input
                    type="text"
                    value={block.data.heading || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, heading: e.target.value })}
                    placeholder="OUR PROCESS"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-semibold text-red-600">Sequential Process Steps</label>
                  {(block.data.steps || []).map((step: string, i: number) => (
                    <div key={i} className="flex items-center space-x-2">
                      <span className="w-6 text-center font-bold text-red-600">{i + 1}.</span>
                      <input
                        type="text"
                        value={step}
                        onChange={(e) => {
                          const updated = [...block.data.steps];
                          updated[i] = e.target.value;
                          updateBlockData(block.id, { ...block.data, steps: updated });
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                      />
                      <button
                        onClick={() => {
                          const updated = block.data.steps.filter((_: any, idx: number) => idx !== i);
                          updateBlockData(block.id, { ...block.data, steps: updated });
                        }}
                        className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const updated = [...(block.data.steps || []), 'Next Step Description'];
                      updateBlockData(block.id, { ...block.data, steps: updated });
                    }}
                    className="text-red-600 hover:underline text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Step</span>
                  </button>
                </div>
              </div>
            )}

            {/* FAQS BLOCK */}
            {block.type === 'faqs' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Section Heading</label>
                  <input
                    type="text"
                    value={block.data.heading || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, heading: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-semibold text-red-600">Questions & Answers</label>
                  {(block.data.faqs || []).map((faq: any, i: number) => (
                    <div key={i} className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-500">FAQ #{i + 1}</span>
                        <button
                          onClick={() => {
                            const updated = block.data.faqs.filter((_: any, idx: number) => idx !== i);
                            updateBlockData(block.id, { ...block.data, faqs: updated });
                          }}
                          className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Question?"
                        value={faq.q}
                        onChange={(e) => {
                          const updated = [...block.data.faqs];
                          updated[i].q = e.target.value;
                          updateBlockData(block.id, { ...block.data, faqs: updated });
                        }}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-900 font-semibold outline-none"
                      />
                      <textarea
                        rows={2}
                        placeholder="Answer explanation..."
                        value={faq.a}
                        onChange={(e) => {
                          const updated = [...block.data.faqs];
                          updated[i].a = e.target.value;
                          updateBlockData(block.id, { ...block.data, faqs: updated });
                        }}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 outline-none"
                      />
                    </div>
                  ))}

                  <button
                    onClick={() => {
                      const updated = [...(block.data.faqs || []), { q: 'Question text?', a: 'Answer text.' }];
                      updateBlockData(block.id, { ...block.data, faqs: updated });
                    }}
                    className="text-red-600 hover:underline text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question & Answer</span>
                  </button>
                </div>
              </div>
            )}

            {/* FINAL CTA BLOCK */}
            {(block.type === 'finalCta' || block.type === 'cta') && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">CTA Headline</label>
                  <input
                    type="text"
                    value={block.data.heading || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, heading: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Subheading / Supporting Text</label>
                  <input
                    type="text"
                    value={block.data.text || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, text: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Primary Button Label</label>
                  <input
                    type="text"
                    value={block.data.buttonText || ''}
                    onChange={(e) => updateBlockData(block.id, { ...block.data, buttonText: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-900 outline-none"
                  />
                </div>
              </div>
            )}
            </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
