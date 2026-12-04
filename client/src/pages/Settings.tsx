import React, { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import api from '../api/client';
import { Save, Phone, MapPin, Image, Upload, Share2 } from 'lucide-react';

type BrandingImageField = 'site_logo_url' | 'footer_logo_url' | 'favicon_url';

const readImageDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') resolve(reader.result);
    else reject(new Error('Could not read the selected image.'));
  };
  reader.onerror = () => reject(new Error('Could not read the selected image.'));
  reader.readAsDataURL(file);
});

interface OfficeAddressFields {
  businessName: string;
  addressLine1: string;
  addressLine2: string;
  locality: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
}

const EMPTY_ADDRESS_FIELDS: OfficeAddressFields = {
  businessName: '',
  addressLine1: '',
  addressLine2: '',
  locality: '',
  city: '',
  state: '',
  pinCode: '',
  country: '',
};

export const Settings: React.FC = () => {
  const [settings, setSettings] = useState({
    site_name: 'Praveen J & Associates',
    site_logo_url: '',
    footer_logo_url: '',
    favicon_url: '',
    header_logo_height: '44',
    header_logo_mobile_height: '36',
    header_logo_scrolled_height: '36',
    header_logo_scrolled_mobile_height: '32',
    header_logo_max_width: '220',
    footer_logo_height: '44',
    footer_logo_mobile_height: '36',
    footer_logo_max_width: '220',
    contact_phone: '',
    whatsapp_number: '',
    contact_email: '',
    office_address: '',
    social_linkedin_url: '',
    social_instagram_url: '',
    social_facebook_url: '',
    social_youtube_url: '',
    ga_tracking_id: 'G-XXXXXXXXXX',
    banner_announcement: '🔥 2026 Special Offer: Get 20% off on complete MCA Annual Filing Packages!',
  });
  const [officeAddressFields, setOfficeAddressFields] = useState<OfficeAddressFields>(EMPTY_ADDRESS_FIELDS);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [uploadingImageField, setUploadingImageField] = useState<BrandingImageField | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/settings');
      if (res.data && Object.keys(res.data).length > 0) {
        const { office_address_fields: addressFields, ...savedSettings } = res.data;
        setSettings((prev) => ({ ...prev, ...savedSettings }));
        setOfficeAddressFields(addressFields || {
          ...EMPTY_ADDRESS_FIELDS,
          addressLine1: savedSettings.office_address || '',
        });
      }
    } catch (err) {
      console.error('Error loading settings:', err);
      setErrorMessage('Unable to load global site settings.');
    } finally {
      setLoading(false);
    }
  };

  const updateAddressField = (field: keyof OfficeAddressFields, value: string) => {
    setOfficeAddressFields((current) => ({ ...current, [field]: value }));
  };

  const handleSave = async () => {
    const pinCode = officeAddressFields.pinCode.trim();
    const country = officeAddressFields.country.trim().toLowerCase();
    if (pinCode && (country === 'india' ? !/^\d{6}$/.test(pinCode) : !/^[A-Za-z0-9][A-Za-z0-9 -]{1,14}$/.test(pinCode))) {
      setErrorMessage(country === 'india'
        ? 'PIN code must contain exactly six digits for an Indian address.'
        : 'Postal code contains invalid characters or length.');
      setSaveMessage('');
      return;
    }

    setSaving(true);
    setErrorMessage('');
    setSaveMessage('');
    try {
      await api.put('/admin/settings', { ...settings, office_address_fields: officeAddressFields });
      setSaveMessage('Site settings updated successfully.');
    } catch (err: unknown) {
      setErrorMessage(
        isAxiosError<{ error?: unknown }>(err) && typeof err.response?.data?.error === 'string'
          ? err.response.data.error
          : 'Failed to save settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBrandingImageUpload = async (field: BrandingImageField, file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Branding images must be no larger than 2 MB.');
      setSaveMessage('');
      return;
    }

    setUploadingImageField(field);
    setErrorMessage('');
    setSaveMessage('');
    try {
      const dataUrl = await readImageDataUrl(file);
      const response = await api.post('/admin/media/branding', {
        mimeType: file.type,
        dataUrl,
      });
      if (typeof response.data?.url !== 'string' || !response.data.url) {
        throw new Error('Image storage did not return a usable URL.');
      }
      setSettings((current) => ({ ...current, [field]: response.data.url }));
      setSaveMessage('Image uploaded. Save Settings to publish this branding change.');
    } catch (error: unknown) {
      const message = isAxiosError<{ error?: unknown }>(error) && typeof error.response?.data?.error === 'string'
        ? error.response.data.error
        : error instanceof Error ? error.message : 'Failed to upload the image.';
      setErrorMessage(message);
    } finally {
      setUploadingImageField(null);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-xs text-slate-500">Loading site settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Global Site Settings</h1>
          <p className="text-xs text-slate-500 mt-1">Configure website branding, global contact details, and social links.</p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-md shadow-red-600/20 flex items-center space-x-2 text-xs transition-all cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-900">
        <p>
          Update the main website name, logos and favicon, contact details, WhatsApp number, and footer social links here. Save your changes; the website displays them after it reloads.
        </p>
        <p className="mt-1 text-blue-800">
          Note: Google Analytics and announcement-banner settings are saved here but are not currently connected to the public website.
        </p>
      </div>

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

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
          <Image className="w-4 h-4 text-red-600" />
          <span>Website Branding</span>
        </h2>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Update the public website name, header and footer logos, favicon, and display dimensions. Upload PNG, JPEG, WebP, or ICO images up to 2 MB to configured cPanel storage, or paste an existing HTTPS image URL.
        </p>

        <label className="block text-xs font-semibold text-slate-700">
          Website Name
          <input
            type="text"
            maxLength={120}
            required
            value={settings.site_name}
            onChange={(event) => setSettings({ ...settings, site_name: event.target.value })}
            className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
          />
        </label>

        {([
          ['site_logo_url', 'Header / Primary Logo'],
          ['footer_logo_url', 'Footer Logo'],
          ['favicon_url', 'Favicon']
        ] as const).map(([field, label]) => (
          <div key={field} className="grid gap-3 md:grid-cols-[1fr_auto] items-end">
            <label className="block text-xs font-semibold text-slate-700">
              {label} URL
              <input
                type="url"
                value={settings[field]}
                onChange={(event) => setSettings({ ...settings, [field]: event.target.value })}
                placeholder="https://example.com/assets/branding/logo.png"
                className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
              />
            </label>
            <label className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-xl text-xs cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploadingImageField === field ? 'Uploading...' : 'Upload image'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
                disabled={uploadingImageField !== null}
                onChange={(event) => {
                  void handleBrandingImageUpload(field, event.target.files?.[0]);
                  event.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            {settings[field] && (
              <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={settings[field]}
                  alt={`${settings.site_name} ${label.toLowerCase()} preview`}
                  className={field === 'favicon_url' ? 'h-10 w-10 object-contain' : 'h-12 max-w-full object-contain'}
                />
              </div>
            )}
          </div>
        ))}

        {!settings.footer_logo_url && (
          <p className="text-[11px] text-slate-500">If no footer logo is set, the Website uses the primary logo.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
          {([
            ['header_logo_height', 'Header logo height (px)', 24, 96],
            ['header_logo_mobile_height', 'Mobile header logo height (px)', 20, 80],
            ['header_logo_scrolled_height', 'Scrolled header height (px)', 20, 80],
            ['header_logo_scrolled_mobile_height', 'Scrolled mobile header height (px)', 16, 72],
            ['header_logo_max_width', 'Header logo max width (px)', 80, 400],
            ['footer_logo_height', 'Footer logo height (px)', 24, 120],
            ['footer_logo_mobile_height', 'Mobile footer logo height (px)', 20, 96],
            ['footer_logo_max_width', 'Footer logo max width (px)', 80, 400]
          ] as const).map(([field, label, min, max]) => (
            <label key={field} className="block text-xs font-semibold text-slate-700">
              {label}
              <input
                type="number"
                min={min}
                max={max}
                step={1}
                value={settings[field]}
                onChange={(event) => setSettings({ ...settings, [field]: event.target.value })}
                className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
              />
            </label>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          Logo aspect ratio is preserved with “contain”; width settings limit the display width without stretching the image.
        </p>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
          <Phone className="w-4 h-4 text-red-600" />
          <span>Contact Information</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              type="text"
              value={settings.contact_phone}
              onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number (all Website links)</label>
            <input
              type="text"
              value={settings.whatsapp_number}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Updates the floating button and WhatsApp links across the Website while preserving pre-filled messages.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
            <input
              type="email"
              value={settings.contact_email}
              onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Google Analytics (GA4) ID</label>
            <input
              type="text"
              value={settings.ga_tracking_id}
              onChange={(e) => setSettings({ ...settings, ga_tracking_id: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-red-600 font-mono font-bold outline-none"
            />
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-red-600" /> Office Address
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              ['businessName', 'Office / Business Name', 120],
              ['addressLine1', 'Address Line 1', 500],
              ['addressLine2', 'Address Line 2', 150],
              ['locality', 'Area / Locality', 120],
              ['city', 'City', 100],
              ['state', 'State', 100],
              ['pinCode', 'PIN / Postal Code', 20],
              ['country', 'Country', 80],
            ] as const).map(([field, label, maxLength]) => (
              <label key={field} className="block text-xs font-semibold text-slate-700">
                {label}
                <input
                  type="text"
                  maxLength={maxLength}
                  value={officeAddressFields[field]}
                  onChange={(event) => updateAddressField(field, event.target.value)}
                  className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
                />
              </label>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            These address parts are stored in the existing office_address setting and displayed consistently on Contact Us and the site footer. Map, directions, and working hours remain editable in the Contact Us page editor.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Top Announcement Banner</label>
          <textarea
            rows={2}
            value={settings.banner_announcement}
            onChange={(e) => setSettings({ ...settings, banner_announcement: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
          <Share2 className="w-4 h-4 text-red-600" />
          <span>Social Media Links</span>
        </h2>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Add the official HTTPS profile links shown by the social icons in the website footer. Leave a field empty to hide that icon.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {([
            ['social_linkedin_url', 'LinkedIn', 'https://www.linkedin.com/company/your-company'],
            ['social_instagram_url', 'Instagram', 'https://www.instagram.com/your-account'],
            ['social_facebook_url', 'Facebook', 'https://www.facebook.com/your-page'],
            ['social_youtube_url', 'YouTube', 'https://www.youtube.com/@your-channel'],
          ] as const).map(([field, label, placeholder]) => (
            <label key={field} className="block text-xs font-semibold text-slate-700">
              {label} profile URL
              <input
                type="url"
                maxLength={2048}
                value={settings[field]}
                onChange={(event) => setSettings({ ...settings, [field]: event.target.value })}
                placeholder={placeholder}
                className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none focus:bg-white focus:border-red-500"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
