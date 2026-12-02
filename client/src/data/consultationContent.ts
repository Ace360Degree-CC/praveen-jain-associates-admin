export interface ConsultationContent {
  hero: {
    badge: string;
    heading: string;
    subheading: string;
    description: string;
    primaryCtaLabel: string;
    whatsappCtaLabel: string;
    trustMetrics: string[];
    formHeading: string;
    formDescription: string;
    formSubmitLabel: string;
    namePlaceholder: string;
    phonePlaceholder: string;
    emailPlaceholder: string;
    privacyNote: string;
  };
  about: {
    heading: string;
    description: string;
    focusHeading: string;
    focusAreas: string[];
    closingText: string;
  };
  consultationAreas: {
    heading: string;
    description: string;
    categories: { title: string; points: string[] }[];
    categoryCtaLabel: string;
    servicesHeading: string;
    serviceCardLinkLabel: string;
    serviceCards: { slug: string; title: string; description: string }[];
  };
  whyConsultCA: { heading: string; points: string[]; closingText: string };
  commonProblems: { heading: string; description: string; items: string[] };
  howWeHelp: { heading: string; description: string; items: string[] };
  process: { heading: string; description: string; steps: { title: string; text: string }[] };
  audience: { heading: string; items: string[] };
  trust: { heading: string; ratingLabel: string; reviews: string[]; ctaLabel: string };
  faq: { heading: string; items: { question: string; answer: string }[] };
  finalCta: { heading: string; description: string; bookingLabel: string; whatsappLabel: string };
}

export const createDefaultConsultationContent = (): ConsultationContent => ({
  hero: {
    badge: "Quick consultation with practical, actionable advice",
    heading: "Expert Tax & Business Consultation Services in India – Talk to CA Today",
    subheading: "Get Clear Answers for Your Tax & Business Questions",
    description: "Talk to experienced Chartered Accountants for expert guidance on tax, GST, company setup, and compliance.",
    primaryCtaLabel: "Book Consultation Now",
    whatsappCtaLabel: "Chat with CA on WhatsApp",
    trustMetrics: ["5/5", "CA Verified", "100% Confidential"],
    formHeading: "Book Consultation / Callback",
    formDescription: "Share details, our CA will connect with you shortly.",
    formSubmitLabel: "Request Callback",
    namePlaceholder: "Full Name",
    phonePlaceholder: "Mobile Number",
    emailPlaceholder: "Email",
    privacyNote: "No spam. 100% confidential.",
  },
  about: {
    heading: "About Our Consultation Services",
    description: "Whether you’re starting a business or managing compliance, getting the right advice at the right time is crucial.",
    focusHeading: "We provide expert consultation for:",
    focusAreas: [
      "Business setup and registration",
      "GST and tax planning",
      "Company and LLP compliance",
      "Financial and legal guidance",
    ],
    closingText: "Get clarity before making important business decisions.",
  },
  consultationAreas: {
    heading: "Consultation Areas",
    description: "Get expert advice tailored to your business needs.",
    categories: [
      {
        title: "Business Setup Consultation",
        points: [
          "Pvt Ltd, LLP, Proprietorship guidance",
          "Structure selection advice",
          "Registration process understanding",
        ],
      },
      {
        title: "Tax & GST Consultation",
        points: [
          "Income tax planning",
          "GST registration and filing",
          "Tax saving strategies",
        ],
      },
      {
        title: "Compliance Consultation",
        points: [
          "ROC and MCA compliance",
          "Annual filing requirements",
          "Legal and regulatory guidance",
        ],
      },
      {
        title: "Business & Financial Advisory",
        points: [
          "Business structuring",
          "Financial planning",
          "Growth and scaling advice",
        ],
      },
    ],
    categoryCtaLabel: "Book Slot",
    servicesHeading: "Specific Tax Calculators & Live Sessions",
    serviceCardLinkLabel: "Learn more",
    serviceCards: [
      {
        slug: "live-tax-consultation",
        title: "Live Tax Consultation",
        description: "Talk to a CA LIVE – Get Instant Tax & Business Advice",
      },
      {
        slug: "income-tax-calculation",
        title: "Income Tax Calculation",
        description: "Easily Calculate Your Income Tax in India",
      },
      {
        slug: "advance-tax-calculation",
        title: "Advance Tax Calculation",
        description: "Calculate Your Advance Tax & Avoid Penalties",
      },
      {
        slug: "capital-gain-calculation",
        title: "Capital Gain Calculation",
        description: "Calculate Your Capital Gains Easily – Avoid Tax Mistakes",
      },
    ],
  },
  whyConsultCA: {
    heading: "Why Consult a CA?",
    points: [
      "Avoid costly mistakes",
      "Get expert insights",
      "Make informed decisions",
      "Save time and money",
      "Stay compliant with laws",
    ],
    closingText: "Right advice at the right time can save your business.",
  },
  commonProblems: {
    heading: "Common Problems People Face",
    description: "A quick consultation can solve these issues.",
    items: [
      "Confusion in business structure",
      "Lack of tax planning",
      "Compliance mistakes",
      "Wrong financial decisions",
      "Delayed filings",
    ],
  },
  howWeHelp: {
    heading: "How We Help You",
    description: "Simple, clear, and practical consultation.",
    items: [
      "Understand your business situation",
      "Provide clear and actionable advice",
      "Suggest best solutions",
      "Guide next steps",
      "Offer ongoing support",
    ],
  },
  process: {
    heading: "How It Works",
    description: "Quick and hassle-free process.",
    steps: [
      { title: "Book consultation", text: "Fill online form or WhatsApp us." },
      { title: "Share your query", text: "Tell us your specific question or goal." },
      { title: "Talk to CA", text: "Connect via Call, WhatsApp, or Online Meeting." },
      { title: "Get expert advice", text: "Receive clear, practical guidance." },
      { title: "Take action confidently", text: "Execute with zero confusion." },
    ],
  },
  audience: {
    heading: "Who Should Opt For This?",
    items: [
      "Entrepreneurs and startups",
      "Business owners",
      "Freelancers and professionals",
      "Companies and LLPs",
      "Anyone needing tax or compliance advice",
    ],
  },
  trust: {
    heading: "Client Reviews & Trust",
    ratingLabel: "5/5 Client Rating",
    reviews: [
      "Got clear guidance for my business setup.",
      "Very helpful tax consultation.",
      "Quick and practical advice.",
    ],
    ctaLabel: "Consult a CA Today",
  },
  faq: {
    heading: "Frequently Asked Questions",
    items: [
      {
        question: "What can I ask in consultation?",
        answer: "Anything related to tax, GST, business setup, or compliance.",
      },
      {
        question: "How is consultation provided?",
        answer: "Via call, WhatsApp, or online meeting.",
      },
      {
        question: "Is consultation paid?",
        answer: "Basic consultation may be free or chargeable depending on scope.",
      },
      {
        question: "How long is the consultation?",
        answer: "Typically 15–30 minutes.",
      },
      {
        question: "Can I continue services after consultation?",
        answer: "Yes, we offer complete end-to-end services.",
      },
    ],
  },
  finalCta: {
    heading: "Talk to a CA Today – Get Clarity & Take the Right Decision",
    description: "Don’t guess—get expert advice.",
    bookingLabel: "Book Consultation Now",
    whatsappLabel: "Chat with CA on WhatsApp",
  },
});
