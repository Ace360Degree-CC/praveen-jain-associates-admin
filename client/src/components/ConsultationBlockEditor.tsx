import React from 'react';
import type { ConsultationContent } from '../data/consultationContent';

interface ConsultationBlockEditorProps {
  data: ConsultationContent;
  onChange: (data: ConsultationContent) => void;
}

const fieldClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500';

const TextField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}> = ({ label, value, onChange, multiline = false }) => (
  <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
    <span>{label}</span>
    {multiline ? (
      <textarea rows={3} value={value} onChange={(event) => onChange(event.target.value)} className={`${fieldClass} resize-y`} />
    ) : (
      <input type="text" value={value} onChange={(event) => onChange(event.target.value)} className={fieldClass} />
    )}
  </label>
);

const TextListEditor: React.FC<{
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  maximum?: number;
}> = ({ label, items, onChange, maximum = 30 }) => (
  <fieldset className="space-y-2 rounded-xl border border-slate-200 p-3">
    <legend className="px-1 text-[11px] font-bold text-slate-700">{label}</legend>
    {items.map((item, index) => (
      <div key={index} className="flex items-center gap-2">
        <input
          type="text"
          value={item}
          onChange={(event) => onChange(items.map((entry, itemIndex) => itemIndex === index ? event.target.value : entry))}
          className={fieldClass}
        />
        <button
          type="button"
          onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
          className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
          aria-label={`Remove ${label} item ${index + 1}`}
        >
          Remove
        </button>
      </div>
    ))}
    <button
      type="button"
      onClick={() => onChange([...items, ''])}
      disabled={items.length >= maximum}
      className="text-xs font-semibold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
    >
      + Add item
    </button>
  </fieldset>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-3 rounded-xl border border-slate-200 p-4">
    <h3 className="text-xs font-bold text-slate-800">{title}</h3>
    {children}
  </section>
);

export const ConsultationBlockEditor: React.FC<ConsultationBlockEditorProps> = ({ data, onChange }) => {
  const updateSection = <K extends keyof ConsultationContent>(
    section: K,
    patch: Partial<ConsultationContent[K]>
  ) => onChange({ ...data, [section]: { ...data[section], ...patch } });

  return (
    <div className="space-y-4">
      <Section title="Hero, calls to action & callback form">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Badge" value={data.hero.badge} onChange={(value) => updateSection('hero', { badge: value })} />
          <TextField label="Main heading" value={data.hero.heading} onChange={(value) => updateSection('hero', { heading: value })} />
          <TextField label="Subheading" value={data.hero.subheading} onChange={(value) => updateSection('hero', { subheading: value })} />
          <TextField label="Description" value={data.hero.description} onChange={(value) => updateSection('hero', { description: value })} multiline />
          <TextField label="Booking button label" value={data.hero.primaryCtaLabel} onChange={(value) => updateSection('hero', { primaryCtaLabel: value })} />
          <TextField label="WhatsApp button label" value={data.hero.whatsappCtaLabel} onChange={(value) => updateSection('hero', { whatsappCtaLabel: value })} />
          <TextField label="Form heading" value={data.hero.formHeading} onChange={(value) => updateSection('hero', { formHeading: value })} />
          <TextField label="Form description" value={data.hero.formDescription} onChange={(value) => updateSection('hero', { formDescription: value })} multiline />
          <TextField label="Form submit label" value={data.hero.formSubmitLabel} onChange={(value) => updateSection('hero', { formSubmitLabel: value })} />
          <TextField label="Name placeholder" value={data.hero.namePlaceholder} onChange={(value) => updateSection('hero', { namePlaceholder: value })} />
          <TextField label="Phone placeholder" value={data.hero.phonePlaceholder} onChange={(value) => updateSection('hero', { phonePlaceholder: value })} />
          <TextField label="Email placeholder" value={data.hero.emailPlaceholder} onChange={(value) => updateSection('hero', { emailPlaceholder: value })} />
          <TextField label="Privacy note" value={data.hero.privacyNote} onChange={(value) => updateSection('hero', { privacyNote: value })} />
        </div>
        <TextListEditor label="Trust metrics" items={data.hero.trustMetrics} onChange={(trustMetrics) => updateSection('hero', { trustMetrics })} />
      </Section>

      <Section title="About consultation services">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Heading" value={data.about.heading} onChange={(value) => updateSection('about', { heading: value })} />
          <TextField label="Description" value={data.about.description} onChange={(value) => updateSection('about', { description: value })} multiline />
          <TextField label="Focus areas heading" value={data.about.focusHeading} onChange={(value) => updateSection('about', { focusHeading: value })} />
          <TextField label="Closing text" value={data.about.closingText} onChange={(value) => updateSection('about', { closingText: value })} />
        </div>
        <TextListEditor label="Focus areas" items={data.about.focusAreas} onChange={(focusAreas) => updateSection('about', { focusAreas })} />
      </Section>

      <Section title="Consultation areas & service cards">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Section heading" value={data.consultationAreas.heading} onChange={(value) => updateSection('consultationAreas', { heading: value })} />
          <TextField label="Introduction" value={data.consultationAreas.description} onChange={(value) => updateSection('consultationAreas', { description: value })} multiline />
          <TextField label="Category button label" value={data.consultationAreas.categoryCtaLabel} onChange={(value) => updateSection('consultationAreas', { categoryCtaLabel: value })} />
          <TextField label="Service cards heading" value={data.consultationAreas.servicesHeading} onChange={(value) => updateSection('consultationAreas', { servicesHeading: value })} />
          <TextField label="Service card link label" value={data.consultationAreas.serviceCardLinkLabel} onChange={(value) => updateSection('consultationAreas', { serviceCardLinkLabel: value })} />
        </div>
        <div className="space-y-3">
          {data.consultationAreas.categories.map((category, index) => (
            <fieldset key={index} className="space-y-3 rounded-xl border border-slate-200 p-3">
              <legend className="px-1 text-[11px] font-bold text-slate-700">Consultation category {index + 1}</legend>
              <TextField
                label="Category title"
                value={category.title}
                onChange={(title) => updateSection('consultationAreas', {
                  categories: data.consultationAreas.categories.map((item, itemIndex) => itemIndex === index ? { ...item, title } : item)
                })}
              />
              <TextListEditor
                label="Category points"
                items={category.points}
                maximum={20}
                onChange={(points) => updateSection('consultationAreas', {
                  categories: data.consultationAreas.categories.map((item, itemIndex) => itemIndex === index ? { ...item, points } : item)
                })}
              />
              <button
                type="button"
                onClick={() => updateSection('consultationAreas', {
                  categories: data.consultationAreas.categories.filter((_, itemIndex) => itemIndex !== index)
                })}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Remove category
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            onClick={() => updateSection('consultationAreas', {
              categories: [...data.consultationAreas.categories, { title: '', points: [''] }]
            })}
            disabled={data.consultationAreas.categories.length >= 12}
            className="text-xs font-semibold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add consultation category
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {data.consultationAreas.serviceCards.map((service, index) => (
            <fieldset key={service.slug} className="space-y-3 rounded-xl border border-slate-200 p-3">
              <legend className="px-1 text-[11px] font-bold text-slate-700">Existing service card {index + 1}</legend>
              <TextField
                label="Card title"
                value={service.title}
                onChange={(title) => updateSection('consultationAreas', {
                  serviceCards: data.consultationAreas.serviceCards.map((item, itemIndex) => itemIndex === index ? { ...item, title } : item)
                })}
              />
              <TextField
                label="Card description"
                value={service.description}
                onChange={(description) => updateSection('consultationAreas', {
                  serviceCards: data.consultationAreas.serviceCards.map((item, itemIndex) => itemIndex === index ? { ...item, description } : item)
                })}
                multiline
              />
              <p className="text-[10px] text-slate-500">Destination stays fixed: /consultation/{service.slug}</p>
            </fieldset>
          ))}
        </div>
      </Section>

      <Section title="Why consult a CA?">
        <TextField label="Heading" value={data.whyConsultCA.heading} onChange={(value) => updateSection('whyConsultCA', { heading: value })} />
        <TextListEditor label="Reasons" items={data.whyConsultCA.points} onChange={(points) => updateSection('whyConsultCA', { points })} />
        <TextField label="Closing text" value={data.whyConsultCA.closingText} onChange={(value) => updateSection('whyConsultCA', { closingText: value })} />
      </Section>

      <Section title="Common problems">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Heading" value={data.commonProblems.heading} onChange={(value) => updateSection('commonProblems', { heading: value })} />
          <TextField label="Introduction" value={data.commonProblems.description} onChange={(value) => updateSection('commonProblems', { description: value })} />
        </div>
        <TextListEditor label="Problems" items={data.commonProblems.items} onChange={(items) => updateSection('commonProblems', { items })} />
      </Section>

      <Section title="How we help">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Heading" value={data.howWeHelp.heading} onChange={(value) => updateSection('howWeHelp', { heading: value })} />
          <TextField label="Introduction" value={data.howWeHelp.description} onChange={(value) => updateSection('howWeHelp', { description: value })} />
        </div>
        <TextListEditor label="Steps to help" items={data.howWeHelp.items} onChange={(items) => updateSection('howWeHelp', { items })} />
      </Section>

      <Section title="Consultation process">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Heading" value={data.process.heading} onChange={(value) => updateSection('process', { heading: value })} />
          <TextField label="Introduction" value={data.process.description} onChange={(value) => updateSection('process', { description: value })} />
        </div>
        {data.process.steps.map((step, index) => (
          <fieldset key={index} className="grid gap-3 rounded-xl border border-slate-200 p-3 md:grid-cols-2">
            <legend className="px-1 text-[11px] font-bold text-slate-700">Step {index + 1}</legend>
            <TextField
              label="Step title"
              value={step.title}
              onChange={(title) => updateSection('process', {
                steps: data.process.steps.map((item, itemIndex) => itemIndex === index ? { ...item, title } : item)
              })}
            />
            <TextField
              label="Step description"
              value={step.text}
              onChange={(text) => updateSection('process', {
                steps: data.process.steps.map((item, itemIndex) => itemIndex === index ? { ...item, text } : item)
              })}
              multiline
            />
            <button type="button" onClick={() => updateSection('process', {
              steps: data.process.steps.filter((_, itemIndex) => itemIndex !== index)
            })} className="text-left text-xs font-semibold text-red-600 hover:underline">
              Remove step
            </button>
          </fieldset>
        ))}
        <button type="button" onClick={() => updateSection('process', {
          steps: [...data.process.steps, { title: '', text: '' }]
        })} disabled={data.process.steps.length >= 20} className="text-xs font-semibold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50">
          + Add process step
        </button>
      </Section>

      <Section title="Who should opt for this?">
        <TextField label="Heading" value={data.audience.heading} onChange={(value) => updateSection('audience', { heading: value })} />
        <TextListEditor label="Audience list" items={data.audience.items} onChange={(items) => updateSection('audience', { items })} />
      </Section>

      <Section title="Client reviews & trust">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Heading" value={data.trust.heading} onChange={(value) => updateSection('trust', { heading: value })} />
          <TextField label="Rating label" value={data.trust.ratingLabel} onChange={(value) => updateSection('trust', { ratingLabel: value })} />
          <TextField label="Consultation button label" value={data.trust.ctaLabel} onChange={(value) => updateSection('trust', { ctaLabel: value })} />
        </div>
        <TextListEditor label="Review statements" items={data.trust.reviews} onChange={(reviews) => updateSection('trust', { reviews })} />
      </Section>

      <Section title="Frequently asked questions">
        <TextField label="Heading" value={data.faq.heading} onChange={(value) => updateSection('faq', { heading: value })} />
        {data.faq.items.map((item, index) => (
          <fieldset key={index} className="space-y-3 rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-[11px] font-bold text-slate-700">FAQ {index + 1}</legend>
            <TextField
              label="Question"
              value={item.question}
              onChange={(question) => updateSection('faq', {
                items: data.faq.items.map((entry, itemIndex) => itemIndex === index ? { ...entry, question } : entry)
              })}
            />
            <TextField
              label="Answer"
              value={item.answer}
              onChange={(answer) => updateSection('faq', {
                items: data.faq.items.map((entry, itemIndex) => itemIndex === index ? { ...entry, answer } : entry)
              })}
              multiline
            />
            <button type="button" onClick={() => updateSection('faq', {
              items: data.faq.items.filter((_, itemIndex) => itemIndex !== index)
            })} className="text-xs font-semibold text-red-600 hover:underline">
              Remove FAQ
            </button>
          </fieldset>
        ))}
        <button type="button" onClick={() => updateSection('faq', {
          items: [...data.faq.items, { question: '', answer: '' }]
        })} disabled={data.faq.items.length >= 30} className="text-xs font-semibold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50">
          + Add FAQ
        </button>
      </Section>

      <Section title="Final call to action">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField label="Heading" value={data.finalCta.heading} onChange={(value) => updateSection('finalCta', { heading: value })} />
          <TextField label="Description" value={data.finalCta.description} onChange={(value) => updateSection('finalCta', { description: value })} multiline />
          <TextField label="Booking button label" value={data.finalCta.bookingLabel} onChange={(value) => updateSection('finalCta', { bookingLabel: value })} />
          <TextField label="WhatsApp button label" value={data.finalCta.whatsappLabel} onChange={(value) => updateSection('finalCta', { whatsappLabel: value })} />
        </div>
      </Section>
    </div>
  );
};
