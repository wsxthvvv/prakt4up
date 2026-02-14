export const PHONE_REGEX = /^\+7\d{10}$/;

export function normalizePhone(value) {
  if (!value) return '';
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('8')) {
    return '+7' + digits.slice(1, 11);
  }
  if (digits.startsWith('7')) {
    return '+' + digits.slice(0, 11);
  }
  return '+7' + digits.slice(0, 10);
}

export function isValidPhone(value) {
  return PHONE_REGEX.test(normalizePhone(value));
}

export function formatPhoneDisplay(value) {
  const n = normalizePhone(value);
  if (n.length <= 2) return n;
  if (n.length <= 5) return `${n.slice(0, 2)} (${n.slice(2)}`;
  if (n.length <= 8) return `${n.slice(0, 2)} (${n.slice(2, 5)}) ${n.slice(5)}`;
  if (n.length <= 10) return `${n.slice(0, 2)} (${n.slice(2, 5)}) ${n.slice(5, 8)}-${n.slice(8)}`;
  return `${n.slice(0, 2)} (${n.slice(2, 5)}) ${n.slice(5, 8)}-${n.slice(8, 10)}-${n.slice(10)}`;
}

export function handlePhoneInput(value) {
  const n = normalizePhone(value);
  return n.slice(0, 12);
}

export function buildAddress(street, house, building, apartment) {
  const parts = [];
  if (street?.trim()) parts.push(`ул. ${street.trim()}`);
  if (house?.trim()) parts.push(`д. ${house.trim()}`);
  if (building?.trim()) parts.push(`корп. ${building.trim()}`);
  if (apartment?.trim()) parts.push(`кв. ${apartment.trim()}`);
  return parts.join(', ');
}

export function parseAddress(addr) {
  if (!addr || typeof addr !== 'string') return { street: '', house: '', building: '', apartment: '' };
  const street = addr.match(/ул\.\s*([^,]+)/)?.[1]?.trim() ?? '';
  const house = addr.match(/д\.\s*([^,]+)/)?.[1]?.trim() ?? '';
  const building = addr.match(/корп\.\s*([^,]+)/)?.[1]?.trim() ?? '';
  const apartment = addr.match(/кв\.\s*(.+)$/)?.[1]?.trim() ?? '';
  if (!street && !house && !building && !apartment) {
    return { street: addr.trim(), house: '', building: '', apartment: '' };
  }
  return { street, house, building, apartment };
}

export function isValidAddress(street, house, building, apartment) {
  return !!(street?.trim() && house?.trim() && building?.trim() && apartment?.trim());
}
