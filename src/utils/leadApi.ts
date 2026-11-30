import {
  LeadFormInput,
  LeadSourceContext,
  ValidatedLead,
  validateLeadInput,
} from './validation';

export interface SubmitLeadResult {
  ok: true;
  data: ValidatedLead;
}

export interface SubmitLeadError {
  ok: false;
  error: string;
}

export async function submitLeadInquiry(
  raw: LeadFormInput,
  source: 'hero' | 'popup' | 'brochure' | 'blog_cta' | 'blog_inline' | 'admission_page',
  context?: LeadSourceContext
): Promise<SubmitLeadResult | SubmitLeadError> {
  const rawPath = window.location.pathname;
  const pagePath =
    rawPath === '/' ? '/shoolini-university-online' : rawPath.replace(/\/+$/, '');
  const pageUrl = window.location.href;

  const inferredSourceType =
    context?.sourceType ||
    (source === 'blog_cta' || source === 'blog_inline' || rawPath.includes('/blogs/')
      ? 'blog'
      : rawPath.includes('admission')
        ? 'admission_page'
        : 'landing_page');

  const localValidation = validateLeadInput({
    ...raw,
    sourceType: inferredSourceType,
    sourcePage: context?.sourcePage || pagePath,
    sourceUrl: context?.sourceUrl || pageUrl,
    sourceBlogTitle: context?.sourceBlogTitle || '',
    sourceBlogSlug: context?.sourceBlogSlug || '',
    formName:
      context?.formName ||
      (source === 'hero'
        ? 'Hero Consultation Form'
        : source === 'brochure'
          ? 'Brochure Download Form'
          : source === 'blog_cta'
            ? 'Blog Apply Now Modal'
            : source === 'blog_inline'
              ? 'Blog Inline Enquiry Form'
              : 'Cost Free Consultation Popup'),
  });

  if (!localValidation.ok) {
    return { ok: false, error: localValidation.error };
  }

  try {
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...localValidation.data,
        source,
        pagePath,
      }),
    });

    const payload = (await res.json().catch(() => null)) as {
      ok?: boolean;
      referenceId?: string;
      error?: string;
    } | null;

    if (!res.ok || !payload?.ok) {
      return {
        ok: false,
        error:
          payload?.error ||
          'Unable to submit your application right now. Please try again or call 6388603391.',
      };
    }

    return {
      ok: true,
      data: {
        ...localValidation.data,
        referenceId: payload.referenceId || localValidation.data.referenceId,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Network error while saving your inquiry. Please check your connection or call 6388603391.',
    };
  }
}
