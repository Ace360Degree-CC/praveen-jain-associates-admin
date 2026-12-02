import pool from '../db/connection.js';
import { BrandingSettingsValidationError, normalizeBrandingSettings, PUBLIC_BRANDING_SETTING_KEYS } from '../settings/brandingPolicy.js';
import {
  formatOfficeAddress,
  normalizeOfficeAddressFields,
  OfficeAddressValidationError,
  parseOfficeAddressFields,
  serializeOfficeAddressFields
} from '../settings/officeAddress.js';

const PUBLIC_SETTING_KEYS = ['contact_phone', 'whatsapp_number', 'contact_email', 'office_address', ...PUBLIC_BRANDING_SETTING_KEYS];

export const getSettings = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT setting_key, setting_value, category FROM global_settings');
    const settings = {};
    rows.forEach(row => {
      settings[row.setting_key] = row.setting_value;
    });
    settings.office_address_fields = parseOfficeAddressFields(settings.office_address || '');
    settings.office_address = formatOfficeAddress(settings.office_address || '');
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch global settings' });
  }
};

export const getPublicSettings = async (req, res) => {
  try {
    const placeholders = PUBLIC_SETTING_KEYS.map(() => '?').join(', ');
    const [rows] = await pool.query(
      `SELECT setting_key, setting_value FROM global_settings WHERE setting_key IN (${placeholders})`,
      PUBLIC_SETTING_KEYS
    );
    const settings = {};
    rows.forEach((row) => {
      settings[row.setting_key] = row.setting_value;
    });
    if (Object.hasOwn(settings, 'office_address')) {
      settings.office_address = formatOfficeAddress(settings.office_address);
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch public site settings' });
  }
};

export const updateSettings = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Global settings must be a JSON object.' });
    }
    const settingsObj = { ...req.body };
    if (Object.hasOwn(settingsObj, 'office_address_fields')) {
      settingsObj.office_address = serializeOfficeAddressFields(
        normalizeOfficeAddressFields(settingsObj.office_address_fields)
      );
      delete settingsObj.office_address_fields;
    }
    const brandingSettings = normalizeBrandingSettings(settingsObj);
    
    for (const [key, value] of Object.entries(settingsObj)) {
      await pool.query(
        `INSERT INTO global_settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, Object.hasOwn(brandingSettings, key) ? brandingSettings[key] : String(value)]
      );
    }

    res.json({ message: 'Global settings updated successfully' });
  } catch (error) {
    if (error instanceof OfficeAddressValidationError) {
      return res.status(400).json({ error: error.message });
    }
    if (error instanceof BrandingSettingsValidationError) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update global settings' });
  }
};
