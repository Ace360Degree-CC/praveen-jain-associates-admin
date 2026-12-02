import React from 'react';

type ContactUsContent = Record<string, Record<string, string>>;

interface ContactUsBlockEditorProps {
  data: ContactUsContent;
  onChange: (data: ContactUsContent) => void;
}

const fields = [
  { group: 'intro', title: 'Hero', items: [
    ['badge', 'Badge'], ['heading', 'Main heading'], ['subheading', 'Subheading'],
    ['description', 'Description', true], ['callCtaLabel', 'Call button label'],
    ['whatsappCtaLabel', 'WhatsApp button label']
  ] },
  { group: 'heroForm', title: 'Hero Callback Form', items: [
    ['heading', 'Form heading'], ['description', 'Form description', true], ['submitLabel', 'Submit button label']
  ] },
  { group: 'getInTouch', title: 'Get in Touch', items: [
    ['heading', 'Section heading'], ['description', 'Description', true], ['closingText', 'Closing text']
  ] },
  { group: 'contactDetails', title: 'Contact Details', items: [
    ['heading', 'Section heading'], ['addressLabel', 'Address label'], ['phoneLabel', 'Phone label'],
    ['emailLabel', 'Email label'], ['hoursLabel', 'Working hours label'], ['officeHours', 'Working hours', true]
  ] },
  { group: 'map', title: 'Map', items: [
    ['heading', 'Section heading'], ['description', 'Description', true],
    ['embedUrl', 'Google Maps embed URL'], ['linkLabel', 'Directions link label'], ['directionsUrl', 'Google Maps directions URL']
  ] },
  { group: 'quickForm', title: 'Quick Contact Form', items: [
    ['heading', 'Section heading'], ['description', 'Description', true], ['submitLabel', 'Submit button label']
  ] },
  { group: 'finalCta', title: 'Final Call to Action', items: [
    ['heading', 'Heading'], ['description', 'Description', true],
    ['callCtaLabel', 'Call button label'], ['whatsappCtaLabel', 'WhatsApp button label']
  ] }
] as const;

export const ContactUsBlockEditor: React.FC<ContactUsBlockEditorProps> = ({ data, onChange }) => {
  const updateField = (group: string, field: string, value: string) => {
    onChange({
      ...data,
      [group]: {
        ...(data[group] || {}),
        [field]: value
      }
    });
  };

  return (
    <div className="space-y-5">
      {fields.map(({ group, title, items }) => (
        <section key={group} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">{title}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {items.map(([field, label, multiline]) => (
              <label key={field} className="block text-xs font-semibold text-slate-600">
                <span>{label}</span>
                {multiline ? (
                  <textarea
                    rows={field === 'officeHours' ? 3 : 2}
                    value={data[group]?.[field] || ''}
                    onChange={(event) => updateField(group, field, event.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-red-500"
                  />
                ) : (
                  <input
                    type="text"
                    value={data[group]?.[field] || ''}
                    onChange={(event) => updateField(group, field, event.target.value)}
                    placeholder={field.includes('Url') ? 'https://www.google.com/maps/...' : ''}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-red-500"
                  />
                )}
              </label>
            ))}
          </div>
          {group === 'map' && (
            <p className="text-[11px] leading-relaxed text-slate-500">
              Use an HTTPS Google Maps URL. The embed must use a Google Maps embed URL; arbitrary iframe HTML is not accepted.
            </p>
          )}
        </section>
      ))}
    </div>
  );
};
