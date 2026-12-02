const OFFICE_ADDRESS_STORAGE_PREFIX = '__pjaa_office_address_v1__\n';
const OFFICE_ADDRESS_FIELD_LIMITS = {
  businessName: 120,
  addressLine1: 500,
  addressLine2: 150,
  locality: 120,
  city: 100,
  state: 100,
  pinCode: 20,
  country: 80
};

export class OfficeAddressValidationError extends Error {}

const emptyOfficeAddressFields = () =>
  Object.fromEntries(Object.keys(OFFICE_ADDRESS_FIELD_LIMITS).map((field) => [field, '']));

export const normalizeOfficeAddressFields = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    Object.keys(value).length !== Object.keys(OFFICE_ADDRESS_FIELD_LIMITS).length ||
    Object.keys(value).some((field) => !Object.hasOwn(OFFICE_ADDRESS_FIELD_LIMITS, field))) {
    throw new OfficeAddressValidationError('Office address fields are invalid.');
  }

  const fields = {};
  for (const [field, maxLength] of Object.entries(OFFICE_ADDRESS_FIELD_LIMITS)) {
    const text = value[field];
    if (typeof text !== 'string' || text.length > maxLength || /[<>]/.test(text) ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) {
      throw new OfficeAddressValidationError(`${field} must be plain text of ${maxLength} characters or fewer.`);
    }
    fields[field] = text.trim();
  }

  if (fields.pinCode !== '') {
    const isIndianAddress = fields.country.toLowerCase() === 'india';
    const validPin = isIndianAddress
      ? /^\d{6}$/.test(fields.pinCode)
      : /^[A-Za-z0-9][A-Za-z0-9 -]{1,14}$/.test(fields.pinCode);
    if (!validPin) {
      throw new OfficeAddressValidationError(isIndianAddress
        ? 'PIN code must contain exactly six digits for an Indian address.'
        : 'Postal code contains invalid characters or length.');
    }
  }

  if (Object.values(fields).filter(Boolean).join('\n').length > 500) {
    throw new OfficeAddressValidationError('The formatted office address must be 500 characters or fewer.');
  }
  return fields;
};

export const parseOfficeAddressFields = (value) => {
  if (typeof value !== 'string' || value === '') return emptyOfficeAddressFields();
  if (!value.startsWith(OFFICE_ADDRESS_STORAGE_PREFIX)) {
    return { ...emptyOfficeAddressFields(), addressLine1: value };
  }

  let fields;
  try {
    fields = JSON.parse(value.slice(OFFICE_ADDRESS_STORAGE_PREFIX.length));
  } catch {
    throw new OfficeAddressValidationError('Stored office address data is invalid.');
  }
  return normalizeOfficeAddressFields(fields);
};

export const formatOfficeAddress = (value) =>
  Object.values(parseOfficeAddressFields(value)).filter(Boolean).join('\n');

export const serializeOfficeAddressFields = (value) =>
  `${OFFICE_ADDRESS_STORAGE_PREFIX}${JSON.stringify(normalizeOfficeAddressFields(value))}`;
