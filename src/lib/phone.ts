/** Names and phone numbers as people really type them, Arabic digits included. */

export function westernDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
}

const bare = (value: string) => westernDigits(value).replace(/[^\d+]/g, '');

/** An Egyptian mobile number as 01XXXXXXXXX, or null when it isn't one. */
export function egyptianMobile(value: string): string | null {
  let n = bare(value).replace(/^(\+|00)/, '');
  if (n.includes('+')) return null;
  if (/^20\d{10}$/.test(n)) n = n.slice(2);
  if (/^1\d{9}$/.test(n)) n = `0${n}`;
  return /^01[0125]\d{8}$/.test(n) ? n : null;
}

/** Any number the clinic types in, such as a landline. Null when it can't be a phone number. */
export function anyPhone(value: string): string | null {
  const mobile = egyptianMobile(value);
  if (mobile) return mobile;
  const n = bare(value);
  return /^\+?\d{7,15}$/.test(n) ? n : null;
}

/** 01012345678 becomes +201012345678, for WhatsApp and tel: links. */
export function international(phone: string): string {
  if (phone.startsWith('+')) return phone;
  return `+20${phone.replace(/^0/, '')}`;
}

/** Tidy a name, or null when there isn't one. */
export function personName(value: string): string | null {
  const name = value
    .normalize('NFC')
    // Control characters and invisible direction marks can disguise text.
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const letters = name.match(/\p{L}/gu)?.length ?? 0;
  return letters >= 2 && name.length <= 60 ? name : null;
}
