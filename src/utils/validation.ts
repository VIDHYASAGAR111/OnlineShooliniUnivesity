import { COURSES, INDIAN_STATES } from '../data/universityData.ts';

export type LeadSourceType = 'website' | 'landing_page' | 'admission_page' | 'blog';

export interface LeadSourceContext {
  sourceType?: LeadSourceType;
  sourcePage?: string;
  sourceUrl?: string;
  sourceBlogTitle?: string;
  sourceBlogSlug?: string;
  formName?: string;
  university?: string;
}

export interface LeadFormInput extends LeadSourceContext {
  name: string;
  email: string;
  phone: string;
  course: string;
  state: string;
}

export interface ValidatedLead {
  name: string;
  email: string;
  phone: string;
  course: string;
  state: string;
  university: string;
  referenceId: string;
  sourceType: LeadSourceType;
  sourcePage: string;
  sourceUrl: string;
  sourceBlogTitle: string;
  sourceBlogSlug: string;
  formName: string;
}

const VALID_COURSES = new Set([...COURSES.map((c) => c.acronym), 'OTHER']);
const VALID_STATES = new Set(INDIAN_STATES);

export function sanitizeText(value: string, maxLength = 100): string {
  return value
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function normalizeIndianPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function generateReferenceId(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    const num = 100000 + (arr[0] % 900000);
    return `SHL-${num}`;
  }
  return `SHL-${Date.now().toString().slice(-6)}`;
}

export function isSafeNavigationUrl(rawUrl: string): boolean {
  const val = (rawUrl || '').trim();
  if (!val || val.length > 500) return false;
  if (val.startsWith('/') && !val.startsWith('//')) {
    return /^\/[a-zA-Z0-9/_.~?&=%#-]*$/.test(val);
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSourceUrl(rawUrl: string): string {
  const cleaned = sanitizeText(rawUrl || '', 300);
  if (!cleaned) return '';
  return isSafeNavigationUrl(cleaned) ? cleaned : '';
}

export function validateLeadInput(
  raw: LeadFormInput
): { ok: true; data: ValidatedLead } | { ok: false; error: string } {
  const name = sanitizeText(raw.name || '', 80);
  const email = sanitizeText(raw.email || '', 120).toLowerCase();
  const phone = normalizeIndianPhone(raw.phone || '');
  const course = sanitizeText(raw.course || '', 24).toUpperCase();
  const state = sanitizeText(raw.state || '', 60);
  const university = sanitizeText(raw.university || '', 80) || 'Shoolini University Online';

  if (name.length < 2 || !/^[a-zA-Z\s.'-]+$/.test(name)) {
    return { ok: false, error: 'Please enter a valid full name (letters only).' };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return { ok: false, error: 'Please enter a valid 10-digit Indian mobile number.' };
  }

  if (!VALID_COURSES.has(course)) {
    return { ok: false, error: 'Please select a valid degree course.' };
  }

  const rawSourceType = raw.sourceType;
  const sourceType: LeadSourceType =
    rawSourceType === 'blog' ||
    rawSourceType === 'admission_page' ||
    rawSourceType === 'landing_page'
      ? rawSourceType
      : 'website';

  const normalizedState =
    sourceType === 'blog' && !state
      ? 'Not Specified'
      : state;

  if (normalizedState !== 'Not Specified' && !VALID_STATES.has(normalizedState)) {
    return { ok: false, error: 'Please select a valid state from the list.' };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      phone,
      course,
      state: normalizedState,
      university,
      referenceId: generateReferenceId(),
      sourceType,
      sourcePage: sanitizeText(raw.sourcePage || '', 160),
      sourceUrl: sanitizeSourceUrl(raw.sourceUrl || ''),
      sourceBlogTitle: sanitizeText(raw.sourceBlogTitle || '', 160),
      sourceBlogSlug: sanitizeText(raw.sourceBlogSlug || '', 90),
      formName: sanitizeText(raw.formName || '', 80) || 'Admission Enquiry Form',
    },
  };
}
