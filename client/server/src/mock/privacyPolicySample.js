export const PRIVACY_POLICY_BLOCK_ID = 'privacy-policy-content';
export const PRIVACY_POLICY_BLOCK_TYPE = 'privacyPolicy';

export const createDefaultPrivacyPolicyContent = () => ({
  hero: {
    label: 'Privacy Policy',
    title: 'Privacy Policy - Praveen J & Associates',
    tagline: 'Your Data is Safe with Us',
    description: 'At Praveen J & Associates, we are committed to protecting your personal and financial information with the highest standards of security and confidentiality.'
  },
  introduction: {
    label: 'Introduction',
    title: 'How we handle your information',
    body: 'This Privacy Policy explains how we collect, use, and safeguard your information when you visit our website or use our services. By accessing our website, you agree to the terms outlined in this policy.',
    assurances: [
      'Transparent handling of personal and financial data',
      'Use of security controls for sensitive information',
      'No sale or misuse of customer data',
      'Clear communication about how data is used'
    ]
  },
  coverage: {
    label: 'What This Covers',
    title: 'Key privacy themes',
    points: [
      'Personal information security',
      'Secure financial services',
      'Website privacy policy India',
      'Financial services data privacy',
      'Data protection policy India'
    ]
  },
  policySections: {
    label: 'Policy Sections',
    title: 'Everything you need to know',
    description: 'The sections below summarize how we manage the information you share with us.'
  },
  collection: {
    title: 'Information We Collect',
    introduction: 'We may collect the following types of information:',
    groups: [
      { title: 'Personal Information', items: ['Name', 'Phone number', 'Email address'] },
      { title: 'Business & Financial Information', items: ['Business details if shared', 'Financial data required for services'] },
      { title: 'Technical Information', items: ['IP address', 'Browser type', 'Website usage data'] }
    ],
    note: 'We only collect information necessary to provide our services.'
  },
  usage: {
    title: 'How We Use Your Information',
    introduction: 'Your information is used to:',
    items: [
      'Provide tax, GST, and financial services',
      'Respond to queries and consultations',
      'Improve our services and user experience',
      'Send updates or service-related communication'
    ],
    note: 'We do not sell, rent, or misuse your personal data.'
  },
  security: {
    title: 'Data Security',
    introduction: 'We implement appropriate security measures to protect your data:',
    items: [
      'Secure storage systems',
      'Restricted access to sensitive information',
      'Protection against unauthorized access'
    ],
    note: 'Your information is handled with strict confidentiality.'
  },
  sharing: {
    title: 'Data Sharing Policy',
    introduction: 'We do not share your personal information with third parties except:',
    items: [
      'When required by law',
      'With authorized professionals for service delivery',
      'With your consent'
    ],
    note: 'Your privacy is our priority.'
  },
  cookies: {
    title: 'Cookies Policy',
    body: 'Our website may use cookies to enhance user experience, analyze website performance, and personalize content. You can disable cookies through your browser settings.'
  },
  rights: {
    title: 'Your Rights',
    introduction: 'You have the right to:',
    items: [
      'Access your personal data',
      'Request correction of information',
      'Request deletion subject to legal requirements'
    ],
    note: 'Contact us for any data-related requests.'
  },
  updates: {
    title: 'Policy Updates',
    body: 'We may update this Privacy Policy from time to time. Users are advised to review this page periodically.'
  },
  finalNote: {
    label: 'Final Note',
    title: 'We keep your trust at the center',
    body: 'We are committed to maintaining trust, transparency, and data security in all our services.',
    updatedLabel: 'Last Updated',
    updatedAt: 'August 29, 2026'
  },
  contact: {
    label: 'Contact Us',
    title: 'For privacy-related concerns',
    email: 'info@praveenjandassociates.com',
    phone: '+91 8169887643',
    description: 'Contact us for data-related requests, corrections, or deletion requests subject to legal requirements.'
  },
  testimonials: {
    rating: '5/5 Client Rating',
    quotes: [
      'Transparent and professional service.',
      'Clear privacy standards and trustworthy firm.',
      'Reliable and ethical practices.'
    ]
  },
  seo: {
    label: 'SEO alignment',
    phrases: [
      'Data protection policy India',
      'Website privacy policy India',
      'Financial services data privacy',
      'Personal information security',
      'Secure financial services'
    ]
  },
  callToAction: {
    title: 'Need Help With Privacy Questions?',
    description: 'We are here to help clarify any concerns.',
    contactLabel: 'Contact Us',
    whatsappLabel: 'WhatsApp'
  }
});

export const createSamplePrivacyPolicy = () => ({
  id: 'privacy-policy',
  title: 'Privacy Policy',
  slug: 'privacy-policy',
  meta_title: 'Privacy Policy - Praveen J & Associates',
  meta_description: 'Read the Privacy Policy of Praveen J & Associates to understand how we collect, use and protect your personal and financial information.',
  status: 'draft',
  template: 'privacy-policy',
  blocks_json: [{
    id: PRIVACY_POLICY_BLOCK_ID,
    type: PRIVACY_POLICY_BLOCK_TYPE,
    data: createDefaultPrivacyPolicyContent(),
    visibility: true,
    order: 0
  }]
});
