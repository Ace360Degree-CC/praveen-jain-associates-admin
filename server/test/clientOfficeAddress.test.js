import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatOfficeAddress,
  normalizeOfficeAddressFields,
  OfficeAddressValidationError,
  parseOfficeAddressFields,
  serializeOfficeAddressFields
} from '../../client/server/src/settings/officeAddress.js';

const addressFields = {
  businessName: 'Praveen Jain & Associates',
  addressLine1: 'First Floor, Office no. 19',
  addressLine2: 'Evershine Mall, New Link Rd',
  locality: 'Malad West',
  city: 'Mumbai',
  state: 'Maharashtra',
  pinCode: '400064',
  country: 'India'
};

test('Client-root office address storage round-trips structured fields and formats the public value', () => {
  const storedAddress = serializeOfficeAddressFields(addressFields);
  assert.deepEqual(parseOfficeAddressFields(storedAddress), addressFields);
  assert.equal(formatOfficeAddress(storedAddress), Object.values(addressFields).join('\n'));
});

test('Client-root office address storage keeps legacy address values editable', () => {
  assert.equal(parseOfficeAddressFields('Mumbai, India').addressLine1, 'Mumbai, India');
});

test('Client-root office address storage rejects invalid Indian PIN codes', () => {
  assert.throws(
    () => normalizeOfficeAddressFields({ ...addressFields, pinCode: '40006' }),
    OfficeAddressValidationError
  );
});
