import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createSampleContactPage } from '../src/mock/contactPageSample.js';
import { createSampleHomepage } from '../src/mock/homepageSample.js';
import { createSamplePrivacyPolicy } from '../src/mock/privacyPolicySample.js';
import { createSamplePhotosVideos } from '../src/mock/photosVideosSample.js';
import { createSampleConsultationPage } from '../src/mock/consultationPageSample.js';
import { selectPublicSettings } from '../src/routes/mockApi.js';
import {
  PublishedPageDraftConflictError,
  createHomepageStore,
  formatOfficeAddress,
  normalizeContactPage,
  normalizeHomepage,
  normalizePrivacyPolicy,
  normalizePhotosVideos,
  normalizeConsultationPage,
  validateGlobalSettings
} from '../src/mock/homepageStore.js';

test('homepage mock store persists updates and reset preserves other pages', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'pjaa-homepage-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const dataFilePath = join(directory, 'cms-data.json');
  const store = createHomepageStore({ dataFilePath });

  const initialStore = await store.initialize();
  assert.equal(initialStore.pages.length, 5);
  assert.equal(initialStore.pages[0].slug, 'homepage');
  assert.equal(initialStore.pages[0].status, 'published');
  assert.equal(initialStore.pages[1].slug, 'contact-us');
  assert.equal(initialStore.pages[1].status, 'draft');
  assert.equal(initialStore.pages[2].slug, 'privacy-policy');
  assert.equal(initialStore.pages[2].status, 'draft');
  assert.equal(initialStore.pages[3].slug, 'photos-videos');
  assert.equal(initialStore.pages[3].status, 'draft');
  assert.equal(initialStore.pages[4].slug, 'consultation');
  assert.equal(initialStore.pages[4].status, 'draft');

  await store.createPage({ title: 'Unrelated local page', slug: 'unrelated', blocks: [] });
  const homepage = await store.getPageBySlug('homepage');
  const updatedBlocks = homepage.blocks_json.map((block) =>
    block.type === 'hero'
      ? { ...block, data: { ...block.data, heading: 'Updated local heading' } }
      : block
  );
  await store.updatePage(homepage.id, { status: 'published', blocks: updatedBlocks });

  const restartedStore = createHomepageStore({ dataFilePath });
  await restartedStore.initialize();
  const persistedHomepage = await restartedStore.getPageBySlug('homepage');
  assert.equal(persistedHomepage.blocks_json[0].data.heading, 'Updated local heading');

  await restartedStore.resetHomepage();
  const resetHomepage = await restartedStore.getPageBySlug('homepage');
  const unrelatedPage = await restartedStore.getPageBySlug('unrelated');
  assert.equal(resetHomepage.blocks_json[0].data.heading, createSampleHomepage().blocks_json[0].data.heading);
  assert.equal(unrelatedPage.title, 'Unrelated local page');

  const storedData = JSON.parse(await readFile(dataFilePath, 'utf8'));
  assert.equal(storedData.pages.length, 6);
});

test('Consultation page validates publication content and persists changes', async (t) => {
  const sample = createSampleConsultationPage();
  assert.equal(normalizeConsultationPage(sample).template, 'consultation');
  assert.equal(
    normalizeConsultationPage({ ...sample, status: 'published' }, { requirePublishable: true }).status,
    'published'
  );

  const incomplete = structuredClone(sample);
  incomplete.status = 'published';
  incomplete.blocks_json[0].data.hero.heading = '';
  assert.throws(
    () => normalizeConsultationPage(incomplete, { requirePublishable: true }),
    /missing required content/
  );

  const invalidDestination = structuredClone(sample);
  invalidDestination.blocks_json[0].data.consultationAreas.serviceCards[0].slug = 'unrelated-page';
  assert.throws(() => normalizeConsultationPage(invalidDestination), /invalid content/);

  const directory = await mkdtemp(join(tmpdir(), 'pjaa-consultation-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const dataFilePath = join(directory, 'cms-data.json');
  const store = createHomepageStore({ dataFilePath });
  await store.initialize();
  const page = await store.getPageBySlug('consultation');
  await store.updatePage(page.id, {
    status: 'published',
    blocks: page.blocks_json.map((block) => ({
      ...block,
      data: { ...block.data, hero: { ...block.data.hero, heading: 'Updated Consultation heading' } }
    }))
  });

  const restartedStore = createHomepageStore({ dataFilePath });
  await restartedStore.initialize();
  const persisted = await restartedStore.getPageBySlug('consultation');
  assert.equal(persisted.status, 'published');
  assert.equal(persisted.blocks_json[0].data.hero.heading, 'Updated Consultation heading');
  assert.equal(await restartedStore.deletePage(persisted.id), true);
});

test('Privacy Policy sample validates, rejects unsafe content, and persists across restarts', async (t) => {
  const sample = createSamplePrivacyPolicy();
  assert.equal(normalizePrivacyPolicy(sample).template, 'privacy-policy');
  assert.equal(
    normalizePrivacyPolicy({ ...sample, status: 'published' }, { requirePublishable: true }).status,
    'published'
  );

  const unsafe = structuredClone(sample);
  unsafe.blocks_json[0].data.hero.description = '<script>alert(1)</script>';
  assert.throws(() => normalizePrivacyPolicy(unsafe), /invalid content/);

  const invalidEmail = structuredClone(sample);
  invalidEmail.blocks_json[0].data.contact.email = 'not-an-email';
  assert.throws(() => normalizePrivacyPolicy(invalidEmail), /invalid content/);

  const incomplete = structuredClone(sample);
  incomplete.status = 'published';
  incomplete.blocks_json[0].data.hero.title = '';
  assert.throws(
    () => normalizePrivacyPolicy(incomplete, { requirePublishable: true }),
    /missing required content/
  );

  const directory = await mkdtemp(join(tmpdir(), 'pjaa-privacy-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const dataFilePath = join(directory, 'cms-data.json');
  const store = createHomepageStore({ dataFilePath });
  await store.initialize();
  const privacyPolicy = await store.getPageBySlug('privacy-policy');
  await store.updatePage(privacyPolicy.id, {
    status: 'published',
    blocks: privacyPolicy.blocks_json.map((block) => ({
      ...block,
      data: { ...block.data, hero: { ...block.data.hero, title: 'Updated privacy policy title' } }
    }))
  });

  const restartedStore = createHomepageStore({ dataFilePath });
  await restartedStore.initialize();
  const persisted = await restartedStore.getPageBySlug('privacy-policy');
  assert.equal(persisted.status, 'published');
  assert.equal(persisted.blocks_json[0].data.hero.title, 'Updated privacy policy title');
  assert.equal(await restartedStore.deletePage(persisted.id), true);
});

test('Photos & Videos validates safe media sources and persists published items', async (t) => {
  const sample = createSamplePhotosVideos();
  assert.equal(normalizePhotosVideos(sample).status, 'draft');

  const incomplete = structuredClone(sample);
  incomplete.status = 'published';
  incomplete.blocks_json[0].data.items = [];
  assert.throws(
    () => normalizePhotosVideos(incomplete, { requirePublishable: true }),
    /needs a heading, description, and complete media items/
  );

  const published = structuredClone(sample);
  published.status = 'published';
  published.blocks_json[0].data.items = [
    {
      id: 'office-photo',
      kind: 'photo',
      title: 'Our office',
      caption: 'Visit our Mumbai office.',
      src: 'https://example.com/office.webp',
      altText: 'Office entrance'
    },
    {
      id: 'firm-video',
      kind: 'video',
      title: 'Firm introduction',
      caption: '',
      src: 'https://www.youtube.com/embed/Abc_123',
      altText: ''
    }
  ];
  assert.equal(
    normalizePhotosVideos(published, { requirePublishable: true }).blocks_json[0].data.items.length,
    2
  );

  const unsafe = structuredClone(published);
  unsafe.blocks_json[0].data.items[1].src = 'javascript:alert(1)';
  assert.throws(() => normalizePhotosVideos(unsafe), /unsafe media URL/);

  const unsupportedEmbed = structuredClone(published);
  unsupportedEmbed.blocks_json[0].data.items[1].src = 'https://www.youtube.com/watch?v=Abc_123';
  assert.throws(() => normalizePhotosVideos(unsupportedEmbed), /unsafe media URL/);

  const directory = await mkdtemp(join(tmpdir(), 'pjaa-photos-videos-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const dataFilePath = join(directory, 'cms-data.json');
  const store = createHomepageStore({ dataFilePath });
  await store.initialize();
  const page = await store.getPageBySlug('photos-videos');
  await store.updatePage(page.id, {
    status: 'published',
    blocks: published.blocks_json
  });

  const restartedStore = createHomepageStore({ dataFilePath });
  await restartedStore.initialize();
  const persisted = await restartedStore.getPageBySlug('photos-videos');
  assert.equal(persisted.status, 'published');
  assert.equal(persisted.blocks_json[0].data.items[1].src, 'https://www.youtube.com/embed/Abc_123');
  assert.equal(await restartedStore.deletePage(persisted.id), true);
});

test('mock pages can be temporarily trashed, restored, and then permanently deleted', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'pjaa-soft-delete-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = createHomepageStore({ dataFilePath: join(directory, 'cms-data.json') });
  await store.initialize();
  const { id } = await store.createPage({ title: 'Trash lifecycle', slug: 'trash-lifecycle' });

  assert.equal(await store.archivePage(id), true);
  assert.equal((await store.listPages()).some((page) => page.id === id), false);
  assert.equal((await store.listPages({ includeTrash: true })).find((page) => page.id === id).deleted_at !== null, true);
  assert.equal(await store.getPageBySlug('trash-lifecycle'), null);
  assert.equal(await store.updatePage(id, { title: 'Should not update in Trash' }), null);

  assert.equal(await store.restorePage(id), true);
  assert.equal((await store.listPages()).some((page) => page.id === id), true);
  assert.equal(await store.deletePage(id), true);
  assert.equal((await store.listPages({ includeTrash: true })).some((page) => page.id === id), false);
});

test('homepage validation rejects unsafe URLs and incomplete published content', () => {
  const sample = createSampleHomepage();
  const unsafe = structuredClone(sample);
  unsafe.blocks_json[0].data.whatsappTarget = 'javascript:alert(1)';
  assert.throws(() => normalizeHomepage(unsafe), /unsafe URL/);

  const incomplete = structuredClone(sample);
  incomplete.blocks_json[0].data.heading = '';
  assert.throws(() => normalizeHomepage(incomplete, { requirePublishable: true }), /missing required content/);
});

test('local mock store rejects draft saves over a published dedicated page', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'pjaa-published-draft-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = createHomepageStore({ dataFilePath: join(directory, 'cms-data.json') });
  await store.initialize();

  const before = await store.getPageBySlug('homepage');
  const updatedBlocks = before.blocks_json.map((block) => ({
    ...block,
    data: { ...block.data, heading: 'Draft must not replace published content' }
  }));
  for (const input of [
    { status: 'draft', blocks: updatedBlocks },
    { blocks: updatedBlocks }
  ]) {
    await assert.rejects(
      store.updatePage(before.id, input),
      PublishedPageDraftConflictError
    );
  }

  const after = await store.getPageBySlug('homepage');
  assert.equal(after.status, 'published');
  assert.equal(after.blocks_json[0].data.heading, before.blocks_json[0].data.heading);
});

test('Contact Us validation requires publishable copy and safe Google Maps URLs', () => {
  const sample = createSampleContactPage();
  assert.equal(normalizeContactPage(sample).template, 'contact-us');
  assert.equal(
    normalizeContactPage({ ...sample, status: 'published' }, { requirePublishable: true }).status,
    'published'
  );

  const legacy = structuredClone(sample);
  delete legacy.blocks_json[0].data.heroForm;
  assert.equal(
    normalizeContactPage(legacy).blocks_json[0].data.heroForm.heading,
    createSampleContactPage().blocks_json[0].data.heroForm.heading
  );

  const unsafeMap = structuredClone(sample);
  unsafeMap.blocks_json[0].data.map.embedUrl = 'https://example.com/maps/embed?output=embed';
  assert.throws(() => normalizeContactPage(unsafeMap), /unsafe map URL/);

  const duplicatedGlobalContact = structuredClone(sample);
  duplicatedGlobalContact.blocks_json[0].data.contactDetails.contact_phone = '+91 8123456789';
  assert.throws(() => normalizeContactPage(duplicatedGlobalContact), /invalid content or an unsafe map URL/);

  const incomplete = structuredClone(sample);
  incomplete.status = 'published';
  incomplete.blocks_json[0].data.heroForm.heading = '';
  assert.throws(
    () => normalizeContactPage(incomplete, { requirePublishable: true }),
    /missing required content/
  );
});

test('Contact Us pages and global contact settings persist without replacing other settings', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'pjaa-contact-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = createHomepageStore({ dataFilePath: join(directory, 'cms-data.json') });
  await store.initialize();

  const page = await store.getPageBySlug('contact-us');
  await store.updatePage(page.id, {
    blocks: page.blocks_json.map((block) => ({
      ...block,
      data: { ...block.data, intro: { ...block.data.intro, heading: 'Updated Contact Us heading' } }
    }))
  });
  await store.updateSettings({ contact_phone: '+91 8169887643', ga_tracking_id: 'G-LOCAL' });
  await store.updateSettings({ contact_email: 'contact@example.com' });
  await store.updateSettings({ social_linkedin_url: 'https://www.linkedin.com/company/example' });

  const restartedStore = createHomepageStore({ dataFilePath: join(directory, 'cms-data.json') });
  await restartedStore.initialize();
  assert.equal(
    (await restartedStore.getPageBySlug('contact-us')).blocks_json[0].data.intro.heading,
    'Updated Contact Us heading'
  );
  assert.deepEqual(await restartedStore.getSettings(), {
    contact_phone: '+91 8169887643',
    ga_tracking_id: 'G-LOCAL',
    contact_email: 'contact@example.com',
    social_linkedin_url: 'https://www.linkedin.com/company/example'
  });
  await assert.rejects(
    restartedStore.updateSettings({ contact_phone: 'javascript:alert(1)' }),
    /valid phone number/
  );
});

test('structured office address persists in the existing setting and validates Indian PIN codes', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'pjaa-address-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const dataFilePath = join(directory, 'cms-data.json');
  const store = createHomepageStore({ dataFilePath });
  await store.initialize();

  const officeAddressFields = {
    businessName: 'Praveen J & Associates',
    addressLine1: 'First Floor, Office no. 19',
    addressLine2: 'Evershine Mall, New Link Road',
    locality: 'Malad West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pinCode: '400064',
    country: 'India'
  };
  await store.updateSettings({
    office_address_fields: officeAddressFields,
    contact_email: 'office@example.com'
  });

  const restartedStore = createHomepageStore({ dataFilePath });
  await restartedStore.initialize();
  const settings = await restartedStore.getSettings({ includeOfficeAddressFields: true });
  assert.equal(
    settings.office_address,
    Object.values(officeAddressFields).filter(Boolean).join('\n')
  );
  assert.deepEqual(settings.office_address_fields, officeAddressFields);
  assert.equal(settings.contact_email, 'office@example.com');

  const persisted = JSON.parse(await readFile(dataFilePath, 'utf8'));
  assert.equal(Object.hasOwn(persisted.settings, 'office_address_fields'), false);
  assert.match(persisted.settings.office_address, /^__pjaa_office_address_v1__\n/);

  await assert.rejects(
    restartedStore.updateSettings({
      office_address_fields: { ...officeAddressFields, pinCode: '40006X' }
    }),
    /exactly six digits/
  );
  await assert.rejects(
    restartedStore.updateSettings({
      office_address_fields: { ...officeAddressFields, addressLine1: '<script>bad</script>' }
    }),
    /plain text/
  );
});

test('legacy office address strings remain readable as a single address line', () => {
  const legacyAddress = 'First Floor, Office no. 19\nMalad West, Mumbai 400064';
  assert.equal(formatOfficeAddress(legacyAddress), legacyAddress);
});

test('branding settings validate safe URLs and bounded logo dimensions', () => {
  const settings = validateGlobalSettings({
    site_name: '  Praveen Jain Advisors  ',
    site_logo_url: 'https://cdn.example.com/brand/logo.webp',
    footer_logo_url: '',
    favicon_url: '/assets/favicon.ico',
    header_logo_height: '48',
    header_logo_scrolled_height: '34',
    header_logo_max_width: '240',
    footer_logo_height: '52',
    footer_logo_max_width: '260'
  });
  assert.equal(settings.site_name, 'Praveen Jain Advisors');
  assert.equal(settings.header_logo_height, '48');
  assert.equal(settings.footer_logo_max_width, '260');
  assert.throws(() => validateGlobalSettings({ site_name: '<script>name</script>' }), /plain text/);
  assert.throws(() => validateGlobalSettings({ site_logo_url: 'javascript:alert(1)' }), /HTTPS URL/);
  assert.throws(() => validateGlobalSettings({ header_logo_height: '200' }), /between 24 and 96/);
});

test('social profile settings accept approved HTTPS domains and reject unsafe destinations', () => {
  const settings = validateGlobalSettings({
    social_linkedin_url: 'https://www.linkedin.com/company/example',
    social_instagram_url: 'https://instagram.com/example',
    social_facebook_url: 'https://m.facebook.com/example',
    social_youtube_url: 'https://www.youtube.com/@example'
  });
  assert.equal(settings.social_linkedin_url, 'https://www.linkedin.com/company/example');
  assert.equal(settings.social_instagram_url, 'https://instagram.com/example');
  assert.equal(settings.social_facebook_url, 'https://m.facebook.com/example');
  assert.equal(settings.social_youtube_url, 'https://www.youtube.com/@example');
  assert.throws(
    () => validateGlobalSettings({ social_instagram_url: 'https://instagram.com.evil.example/profile' }),
    /valid HTTPS profile URL/
  );
  assert.throws(
    () => validateGlobalSettings({ social_facebook_url: 'http://facebook.com/example' }),
    /valid HTTPS profile URL/
  );
});

test('public settings expose approved contact, social, and branding keys only', () => {
  const settings = selectPublicSettings({
    contact_phone: '+91 8169887643',
    whatsapp_number: '+91 8169887643',
    contact_email: 'office@example.com',
    office_address: 'Malad West\nMumbai',
    social_linkedin_url: 'https://www.linkedin.com/company/example',
    social_instagram_url: 'https://www.instagram.com/example',
    social_facebook_url: 'https://www.facebook.com/example',
    social_youtube_url: 'https://www.youtube.com/@example',
    site_name: 'Praveen Jain Advisors',
    site_logo_url: 'https://cdn.example.com/logo.png',
    footer_logo_height: '48',
    ga_tracking_id: 'private-unrelated-setting',
    office_address_fields: { city: 'Mumbai' }
  });

  assert.deepEqual(settings, {
    contact_phone: '+91 8169887643',
    whatsapp_number: '+91 8169887643',
    contact_email: 'office@example.com',
    office_address: 'Malad West\nMumbai',
    social_linkedin_url: 'https://www.linkedin.com/company/example',
    social_instagram_url: 'https://www.instagram.com/example',
    social_facebook_url: 'https://www.facebook.com/example',
    social_youtube_url: 'https://www.youtube.com/@example',
    site_name: 'Praveen Jain Advisors',
    site_logo_url: 'https://cdn.example.com/logo.png',
    footer_logo_height: '48'
  });
});
