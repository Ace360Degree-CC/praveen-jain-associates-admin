export const HOMEPAGE_SECTION_TYPES = [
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

export const createSampleHomepage = () => ({
  id: 'homepage',
  title: 'Praveen J & Associates Homepage',
  slug: 'homepage',
  meta_title: 'Praveen J & Associates — Chartered Accountants | Tax, Compliance aur Business Setup',
  meta_description: 'Apna Business Start, Manage aur Grow Karein. Expert CA support for tax, GST, MCA and business compliance — stress-free, enquiry-based assistance.',
  status: 'published',
  template: 'homepage',
  blocks_json: [
    {
      id: 'hero',
      type: 'hero',
      order: 0,
      visibility: true,
      data: {
        badge: 'Apna Business Start, Manage aur Grow Karein – Without Stress',
        heading: 'Tax, Compliance aur Business Setup –',
        highlightedText: 'Sab Kuch Ek Jagah, Expert CA ke Saath',
        description: 'Business start karna ho, GST handle karna ho ya tax planning karni ho — har step pe expert guidance milegi, bina confusion ke. Aap growth pe focus karein, compliance aur filings hum handle karenge.',
        bulletPoints: [
          'Registration se leke annual compliance tak – end-to-end support',
          'Startups, business owners aur professionals ka trusted partner'
        ],
        trustMetrics: [
          { value: '5/5', label: 'Client Rating' },
          { value: '1000+', label: 'Businesses Served' },
          { value: 'Experienced', label: 'Chartered Accountants' },
          { value: 'Pan India', label: 'Online Support' }
        ],
        primaryCtaLabel: 'Free Consultation Book Karein',
        primaryCtaTarget: '#lead',
        whatsappCtaLabel: 'WhatsApp pe Baat Karein',
        whatsappTarget: 'https://wa.me/918169887643',
        servicesCtaLabel: 'Services Explore Karein',
        servicesTarget: '#services',
        imageRef: '',
        imageAlt: 'CA Praveen Jain',
        videoUrl: 'https://www.youtube.com/embed/bpllR6l2A5s?si=EOZ4d4GvSjsPz4yj'
      }
    },
    {
      id: 'core-services',
      type: 'coreServices',
      order: 1,
      visibility: true,
      data: {
        heading: 'Aap growth pe focus karein, compliance hum handle karenge',
        groups: [
          {
            id: 'start',
            title: 'START YOUR BUSINESS',
            description: 'Business shuru karna confusing lag sakta hai—LLP ya Pvt Ltd? Compliance kya hoga? Yahin par hum aapko guide karte hain—from idea to registration.',
            benefit: 'Right structure choose karna = long-term tax saving + smooth growth',
            links: [
              { label: 'Private Limited Company Registration', href: '/private-limited-company-formation' },
              { label: 'LLP Formation', href: '/new-llp-formation' },
              { label: 'One Person Company (OPC)', href: '/one-person-company-registration' },
              { label: 'Section 8 (NGO)', href: '/section-8-company-registration' }
            ],
            cta: 'Start Your Business'
          },
          {
            id: 'manage',
            title: 'MANAGE YOUR COMPLIANCE',
            description: 'Compliance ignore karna = penalties + stress. Hum ensure karte hain ki aapka business fully compliant aur tension-free rahe.',
            benefit: 'Timely filing = no penalties + better credibility',
            links: [
              { label: 'ROC Compliance', href: '/annual-roc-compliance' },
              { label: 'GST Filing & Returns', href: '/gst' },
              { label: 'Income Tax Filing', href: '/income-tax/accounting-for-itr-filing' },
              { label: 'Annual Compliance', href: '/mca-roc-filing-services-india' }
            ],
            cta: 'Manage Compliance'
          },
          {
            id: 'grow',
            title: 'GROW YOUR BUSINESS',
            description: 'Sirf compliance nahi—growth planning bhi important hai. Hum aapko financial clarity aur tax strategy dete hain.',
            benefit: 'Smart planning = more profit + less tax',
            links: [
              { label: 'Accounting & Bookkeeping', href: '/complete-accounting-services' },
              { label: 'Tax Planning', href: '/gst-special-cases' },
              { label: 'Financial Advisory', href: '/accounting-audit-services' },
              { label: 'Business Consultation', href: '#lead' }
            ],
            cta: 'Grow Your Business'
          },
          {
            id: 'update',
            title: 'MAKE CHANGES & UPDATES',
            description: 'Business evolve hota hai—and changes zaruri hote hain. Hum ensure karte hain ki har update legally compliant ho.',
            benefit: 'Correct updates = smooth operations',
            links: [
              { label: 'Company Name Change', href: '/company-name-change-mca' },
              { label: 'Address Change', href: '/company-address-change-mca' },
              { label: 'Master Data Update', href: '/change-in-company-master-data' },
              { label: 'Partner / Director Changes', href: '/resignation-of-partner-in-llp' }
            ],
            cta: 'Update Your Business'
          }
        ]
      }
    },
    {
      id: 'business-packages',
      type: 'businessPackages',
      order: 2,
      visibility: true,
      data: {
        heading: 'All-in-One Compliance Packages – Simple, Affordable & Hassle-Free',
        description: 'Alag-alag services manage karna mushkil hota hai—isliye humne ready packages banaye hain jo complete compliance cover karte hain.',
        packages: [
          { name: 'Proprietorship Packages', description: 'Support for proprietorship compliance.', benefits: ['Cost-effective', 'Dedicated CA support'], ctaText: 'View Packages', ctaTarget: '#lead' },
          { name: 'Partnership Firm Packages', description: 'Support for partnership firm compliance.', benefits: ['Cost-effective', 'Timely filings'], ctaText: 'View Packages', ctaTarget: '#lead' },
          { name: 'LLP Packages', description: 'Support for LLP compliance and filings.', benefits: ['Dedicated CA support', 'Timely filings'], ctaText: 'View Packages', ctaTarget: '#lead' },
          { name: 'Private Limited Packages', description: 'Support for private limited company compliance.', benefits: ['Cost-effective', 'Dedicated CA support'], ctaText: 'View Packages', ctaTarget: '#lead' }
        ]
      }
    },
    {
      id: 'why-choose-us',
      type: 'whyChooseUs',
      order: 3,
      visibility: true,
      data: {
        heading: 'Why Choose Us',
        description: 'Aapko sirf CA nahi, ek long-term business partner chahiye. Humara approach simple hai—clarity, speed aur trust.',
        reasons: [
          { title: 'Clear guidance', detail: 'bina jargon ke' },
          { title: 'Fast process', detail: 'delays nahi' },
          { title: 'Transparent pricing', detail: 'no hidden cost' },
          { title: 'End-to-end support', detail: 'start se scale tak' }
        ],
        closingStatement: 'Hum sirf service nahi dete—aapka business simplify karte hain'
      }
    },
    {
      id: 'about-snapshot',
      type: 'aboutSnapshot',
      order: 4,
      visibility: true,
      data: {
        imageRef: '',
        imageAlt: 'Praveen J & Associates',
        heading: 'A Trusted CA Firm',
        description: 'Ek trusted CA firm jo businesses aur individuals ko help karta hai tax, compliance aur financial clarity ke saath grow karne mein.',
        linkLabel: 'Know More About Us',
        linkTarget: '/about'
      }
    },
    {
      id: 'free-tools',
      type: 'freeTools',
      order: 5,
      visibility: true,
      data: {
        heading: 'Free Tools & Guides',
        description: 'Tax samajhna mushkil nahi hona chahiye. Aap khud calculate karein, phir expert se confirm karein.',
        tools: [
          { title: 'Income Tax Calculator', href: '/tools/income-tax' },
          { title: 'Capital Gain Calculator', href: '/tools/capital-gain' },
          { title: 'Advance Tax Guide', href: '/tools/advance-tax' }
        ]
      }
    },
    {
      id: 'reviews',
      type: 'reviews',
      order: 6,
      visibility: true,
      data: {
        rating: 5,
        ctaText: 'See all reviews',
        ctaTarget: 'https://wa.me/918169887643',
        reviews: [
          { text: 'Very smooth company registration process. The team guided us perfectly.', author: 'Rishabh Y.', badge: 'Private Limited' },
          { text: 'GST aur compliance completely handled. Sab ekdum tension free.', author: 'Amit S.', badge: 'E-commerce' },
          { text: 'Reliable aur fast CA support. Timely ITR filed without any hassle.', author: 'Neha K.', badge: 'Individual' }
        ]
      }
    },
    {
      id: 'consultation-cta',
      type: 'consultationCTA',
      order: 7,
      visibility: true,
      data: {
        heading: 'Confused ho ki kya karna hai?',
        description: 'Koi problem nahi—ek quick consultation mein clarity mil jayegi. 15–30 min mein clear direction.',
        ctaLabel: 'Free Consultation Book Karein'
      }
    },
    {
      id: 'final-cta',
      type: 'finalCTA',
      order: 8,
      visibility: true,
      data: {
        heading: 'Ab Guesswork Band Karein – Expert Se Baat Karein',
        description: 'Chahe aap business start kar rahe ho ya grow—right guidance aapka time aur paisa dono bachata hai.',
        ctaLabel: 'Book Consultation'
      }
    }
  ],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
});
