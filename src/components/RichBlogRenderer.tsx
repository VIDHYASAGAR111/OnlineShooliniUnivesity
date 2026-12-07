import { useEffect, useState } from 'react';
import DOMPurify from 'dompurify';
import { ArrowRight, CheckCircle2, GraduationCap, Mail, Phone } from 'lucide-react';
import {
  buildShooliniMailtoUrl,
  buildShooliniWhatsAppUrl,
  CONTACT_PHONE,
  COURSES,
  type BlogPost,
  UNIVERSITY_DESK_CODE,
  UNIVERSITY_FULL_NAME,
} from '../data/universityData';
import { extractTocAndInjectIds } from '../utils/htmlSanitizer';
import { submitLeadInquiry } from '../utils/leadApi';

interface RichBlogRendererProps {
  post: BlogPost;
  defaultCta?: {
    heading: string;
    description: string;
    buttonText: string;
  };
  onOpenApplyModal: (course?: string) => void;
  onLeadSubmitted?: () => void;
}

const BLOCK_TOKEN_RE =
  /(<div([^>]*)data-cms-block="(apply-cta|lead-form)"([^>]*)>[\s\S]*?<\/div>)/gi;

function decodeHtmlAttr(val: string): string {
  return val
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function extractAttrFromString(attrStr: string, name: string): string {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = attrStr.match(re);
  return m ? decodeHtmlAttr(m[1] ?? m[2] ?? '').trim() : '';
}

interface EmbeddedDarkLeadFormProps {
  idPrefix: string;
  heading: string;
  description: string;
  buttonText: string;
  defaultCourse: string;
  post: BlogPost;
  onLeadSubmitted?: () => void;
}

function EmbeddedDarkLeadForm({
  idPrefix,
  heading,
  description,
  buttonText,
  defaultCourse,
  post,
  onLeadSubmitted,
}: EmbeddedDarkLeadFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState(defaultCourse);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<{
    name: string;
    course: string;
    referenceId: string;
  } | null>(null);

  useEffect(() => {
    setCourse(defaultCourse);
  }, [defaultCourse]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    const res = await submitLeadInquiry(
      {
        name,
        email,
        phone,
        course,
        state: '',
        university: UNIVERSITY_FULL_NAME,
      },
      'blog_inline',
      {
        sourceType: 'blog',
        sourcePage: `/blogs/${post.id}`,
        sourceBlogTitle: post.title,
        sourceBlogSlug: post.id,
        formName: 'Blog Embedded Apply Form',
      }
    );

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setSubmitted({
      name: res.data.name,
      course: res.data.course,
      referenceId: res.data.referenceId,
    });
    onLeadSubmitted?.();
  };

  return (
    <div className="my-7 rounded-2xl bg-[#0B1D3D] px-5 py-7 sm:px-9 sm:py-8 relative overflow-hidden shadow-[0_14px_34px_rgba(11,29,61,0.22)]">
      {/* Subtle circular accent top-right */}
      <div
        aria-hidden="true"
        className="absolute -top-12 -right-10 w-44 h-44 rounded-full bg-[#3A254E]/55 pointer-events-none"
      />

      <div className="relative z-10 max-w-2xl mx-auto">
        <h4 className="font-display text-xl sm:text-2xl font-extrabold text-white text-center tracking-tight">
          {heading}
        </h4>
        {description && (
          <p className="text-xs sm:text-sm text-slate-300 text-center mt-1.5 leading-relaxed">
            {description}
          </p>
        )}

        {submitted ? (
          <div className="mt-6 rounded-xl bg-white/10 border border-white/15 p-5 text-center text-white space-y-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h5 className="font-display text-lg font-extrabold text-white">
              Application Saved Successfully
            </h5>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Thank you, <span className="font-semibold text-white">{submitted.name}</span>. Our
              Shoolini University Online advisor will contact you regarding{' '}
              <span className="font-semibold text-amber-300">{submitted.course}</span>.
            </p>
            <p className="text-xs font-mono tabular-nums text-slate-300">
              Ref: {submitted.referenceId} · Desk Code:{' '}
              <span className="font-bold text-white">{UNIVERSITY_DESK_CODE}</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold pt-1">
              <a
                href={`tel:+91${CONTACT_PHONE}`}
                className="inline-flex items-center gap-1 text-red-300 hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call {CONTACT_PHONE}</span>
              </a>
              <a
                href={buildShooliniWhatsAppUrl({
                  course: submitted.course,
                  refId: submitted.referenceId,
                  studentName: submitted.name,
                  sourceTitle: post.title,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-300 hover:underline"
              >
                WhatsApp
              </a>
              <a
                href={buildShooliniMailtoUrl({
                  course: submitted.course,
                  refId: submitted.referenceId,
                  studentName: submitted.name,
                  sourceTitle: post.title,
                })}
                className="inline-flex items-center gap-1 text-sky-300 hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmitted(null);
                setName('');
                setPhone('');
                setEmail('');
              }}
              className="mt-1 inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white border border-white/30 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              Submit Another Inquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor={`${idPrefix}-name`} className="sr-only">
                  Your Name
                </label>
                <input
                  id={`${idPrefix}-name`}
                  type="text"
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Your Name *"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-white text-gray-900 placeholder:text-gray-500 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                />
              </div>

              <div>
                <label htmlFor={`${idPrefix}-phone`} className="sr-only">
                  Phone Number
                </label>
                <input
                  id={`${idPrefix}-phone`}
                  type="tel"
                  maxLength={15}
                  autoComplete="tel"
                  placeholder="Phone Number *"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full bg-white text-gray-900 placeholder:text-gray-500 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                />
              </div>

              <div>
                <label htmlFor={`${idPrefix}-email`} className="sr-only">
                  Email Address
                </label>
                <input
                  id={`${idPrefix}-email`}
                  type="email"
                  maxLength={120}
                  autoComplete="email"
                  placeholder="Email Address *"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-white text-gray-900 placeholder:text-gray-500 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                />
              </div>

              <div>
                <label htmlFor={`${idPrefix}-course`} className="sr-only">
                  Select Course
                </label>
                <select
                  id={`${idPrefix}-course`}
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  required
                  className={`w-full bg-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#DC2626] ${
                    course ? 'text-gray-900' : 'text-gray-600'
                  }`}
                >
                  <option value="">Select Course *</option>
                  {COURSES.map((c) => (
                    <option key={c.id} value={c.acronym}>
                      {c.acronym} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-red-100 bg-red-950/75 border border-red-400/50 rounded-lg px-3.5 py-2"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-sm sm:text-[15px] py-3.5 rounded-lg shadow-md transition-colors active:scale-[0.99] cursor-pointer disabled:opacity-70"
            >
              {submitting ? 'Submitting Application...' : buttonText}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function RichBlogRenderer({
  post,
  defaultCta,
  onOpenApplyModal,
  onLeadSubmitted,
}: RichBlogRendererProps) {
  const rawSource = post.contentHtml || post.content || (post.body || []).join('\n\n');
  const { html } = extractTocAndInjectIds(rawSource);

  const safeHtml = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'h2',
      'h3',
      'h4',
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'ul',
      'ol',
      'li',
      'blockquote',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'a',
      'img',
      'div',
      'span',
      'hr',
    ],
    ALLOWED_ATTR: [
      'href',
      'target',
      'rel',
      'src',
      'alt',
      'title',
      'id',
      'style',
      'data-cms-block',
      'data-course',
      'data-headline',
      'data-subtext',
      'data-button-text',
      'data-lead-part',
    ],
    ALLOW_UNKNOWN_PROTOCOLS: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'svg', 'math'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'srcdoc'],
  });

  const ctaHeading =
    post.ctaConfig?.heading ||
    defaultCta?.heading ||
    (post.ctaConfig?.defaultCourse
      ? `Apply for Online ${post.ctaConfig.defaultCourse}`
      : 'Get Free Counseling');
  const ctaDesc =
    post.ctaConfig?.description ||
    defaultCta?.description ||
    'Fill the form and our team will call you back';
  const ctaBtn =
    post.ctaConfig?.buttonText || defaultCta?.buttonText || 'Apply Now';

  const parts: Array<
    | { type: 'html'; content: string }
    | {
        type: 'apply-cta' | 'lead-form';
        course?: string;
        headline?: string;
        subtext?: string;
        buttonText?: string;
      }
  > = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  BLOCK_TOKEN_RE.lastIndex = 0;

  while ((match = BLOCK_TOKEN_RE.exec(safeHtml)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'html', content: safeHtml.slice(lastIndex, match.index) });
    }
    const allAttrs = `${match[2] || ''} ${match[4] || ''}`;
    const blockType = match[3] === 'lead-form' ? 'lead-form' : 'apply-cta';
    const courseAttr = extractAttrFromString(allAttrs, 'data-course') || post.ctaConfig?.defaultCourse || '';
    const headlineAttr = extractAttrFromString(allAttrs, 'data-headline');
    const subtextAttr = extractAttrFromString(allAttrs, 'data-subtext');
    const buttonTextAttr = extractAttrFromString(allAttrs, 'data-button-text');

    parts.push({
      type: blockType,
      course: courseAttr,
      headline: headlineAttr,
      subtext: subtextAttr,
      buttonText: buttonTextAttr,
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < safeHtml.length) {
    parts.push({ type: 'html', content: safeHtml.slice(lastIndex) });
  }

  if (parts.length === 0) {
    parts.push({ type: 'html', content: safeHtml });
  }

  const proseClass =
    'text-[15.5px] sm:text-base text-[#2B3340] leading-[1.78] space-y-4 ' +
    '[&_h2]:font-display [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-extrabold [&_h2]:text-[#111827] [&_h2]:mt-7 [&_h2]:mb-2.5 [&_h2]:scroll-mt-24 ' +
    '[&_h3]:font-display [&_h3]:text-lg [&_h3]:sm:text-xl [&_h3]:font-bold [&_h3]:text-[#1B3C87] [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:scroll-mt-24 ' +
    '[&_h4]:font-display [&_h4]:text-base [&_h4]:font-bold [&_h4]:text-[#111827] [&_h4]:mt-4 [&_h4]:mb-1.5 [&_h4]:scroll-mt-24 ' +
    '[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1.5 ' +
    '[&_blockquote]:border-l-4 [&_blockquote]:border-[#FC1846] [&_blockquote]:bg-[#FFF7F8] [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:rounded-r-lg [&_blockquote]:italic [&_blockquote]:text-gray-800 ' +
    '[&_a]:text-[#FC1846] [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 ' +
    '[&_img]:rounded-xl [&_img]:max-h-[460px] [&_img]:w-full [&_img]:object-cover [&_img]:my-4 ' +
    '[&_table]:w-full [&_table]:border-collapse [&_table]:my-4 [&_table]:text-sm [&_th]:bg-[#1B3C87] [&_th]:text-white [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_td]:border [&_td]:border-gray-200 [&_td]:px-3 [&_td]:py-2';

  return (
    <div className="space-y-6">
      {parts.map((part, idx) => {
        if (part.type === 'html') {
          if (!part.content.trim()) return null;
          return (
            <div
              key={`html-${idx}`}
              className={proseClass}
              dangerouslySetInnerHTML={{ __html: part.content }}
            />
          );
        }

        if (part.type === 'apply-cta') {
          return (
            <div
              key={`cta-${idx}`}
              className="my-6 rounded-2xl bg-[#FFF4F5] border border-pink-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FC1846]">
                  <GraduationCap className="w-4 h-4" />
                  <span>Shoolini University Online Admissions</span>
                </div>
                <h4 className="font-display text-lg font-extrabold text-gray-900">
                  {part.headline || ctaHeading}
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed max-w-xl">
                  {part.subtext || ctaDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenApplyModal(part.course || undefined)}
                className="bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-sm px-5 py-3 rounded-lg inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-sm transition-colors"
              >
                <span>{part.buttonText || ctaBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        }

        return (
          <EmbeddedDarkLeadForm
            key={`form-${idx}`}
            idPrefix={`blog-inline-${idx}`}
            heading={part.headline || post.ctaConfig?.heading || (part.course ? part.course : ctaHeading)}
            description={part.headline ? part.subtext || '' : ctaDesc}
            buttonText={part.buttonText || ctaBtn}
            defaultCourse={part.course || post.ctaConfig?.defaultCourse || ''}
            post={post}
            onLeadSubmitted={onLeadSubmitted}
          />
        );
      })}
    </div>
  );
}
