export const CONTACT_PAGE_BLOCK_ID = 'contact-us-content';
export const CONTACT_PAGE_BLOCK_TYPE = 'contactUs';

export const createDefaultContactPageContent = () => ({
  intro: {
    badge: 'Free Consultation',
    heading: 'Contact Praveen J & Associates — Expert Tax & CA Services in India',
    subheading: "Let's solve your tax & business queries today.",
    description: 'Get in touch with experienced Chartered Accountants for expert help in tax, GST, compliance, and business setup. Quick response. Expert guidance. Trusted support.',
    callCtaLabel: 'Call Now',
    whatsappCtaLabel: 'Chat on WhatsApp'
  },
  heroForm: {
    heading: 'Get a Callback within 24 Hours',
    description: 'Tell us what you need — our CA team will reach out.',
    submitLabel: 'Request Callback'
  },
  getInTouch: {
    heading: 'Get in Touch',
    description: 'Have a question or need professional assistance? Reach out to us for:',
    closingText: "We're here to help you at every step."
  },
  contactDetails: {
    heading: 'Contact Details',
    addressLabel: 'Office Address',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    hoursLabel: 'Working Hours',
    officeHours: 'Mon – Sat: 10:00 AM – 7:00 PM\nSunday: Closed'
  },
  map: {
    heading: 'Find Us on Map',
    description: 'Visit our office or connect with us online for quick support.',
    embedUrl: 'https://www.google.com/maps?q=PRAVEEN+J+and+ASSOCIATES+(Chartered+Accountants)&output=embed',
    linkLabel: 'Get directions',
    directionsUrl: ''
  },
  quickForm: {
    heading: 'Quick Contact Form',
    description: 'Fill out the form and our team will get back to you shortly.',
    submitLabel: 'Request Callback'
  },
  finalCta: {
    heading: 'Talk to a CA Today — Get Expert Help Instantly',
    description: "Don't wait — solve your tax and compliance issues now.",
    callCtaLabel: 'Call Now',
    whatsappCtaLabel: 'Chat on WhatsApp'
  }
});

export const createSampleContactPage = () => ({
  id: 'contact-us',
  title: 'Contact Us',
  slug: 'contact-us',
  meta_title: 'Contact Praveen J & Associates — Expert Tax & CA Services in India',
  meta_description: 'Talk to expert Chartered Accountants for tax, GST, MCA, compliance & business setup. Quick callback, WhatsApp & call support. Mumbai-based, pan-India service.',
  status: 'draft',
  template: 'contact-us',
  blocks_json: [{
    id: CONTACT_PAGE_BLOCK_ID,
    type: CONTACT_PAGE_BLOCK_TYPE,
    data: createDefaultContactPageContent(),
    visibility: true,
    order: 0
  }]
});
