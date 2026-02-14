const PHONE_REGEX = /^\+7\d{10}$/;

function normalizePhone(value) {
  if (!value) return '';
  const digits = String(value).replace(/\D/g, '');
  if (digits.startsWith('8')) return '+7' + digits.slice(1, 11);
  if (digits.startsWith('7')) return '+' + digits.slice(0, 11);
  return '+7' + digits.slice(0, 10);
}

function isValidPhone(value) {
  if (!value) return true;
  return PHONE_REGEX.test(normalizePhone(value));
}

const ADDRESS_REGEX = /ул\.\s*[^,]+,\s*д\.\s*[^,]+,\s*корп\.\s*[^,]+,\s*кв\.\s*.+/;

function isValidAddress(addr) {
  if (!addr || typeof addr !== 'string') return false;
  return ADDRESS_REGEX.test(addr.trim());
}

module.exports = { isValidPhone, isValidAddress };
