import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Mail, Phone } from 'lucide-react';
import {
  buildShooliniMailtoUrl,
  buildShooliniWhatsAppUrl,
  CONTACT_PHONE,
  COURSES,
  INDIAN_STATES,
  UNIVERSITY_DESK_CODE,
  UNIVERSITY_FULL_NAME,
} from '../data/universityData';
import { submitLeadInquiry } from '../utils/leadApi';
import { type LeadSourceContext } from '../utils/validation';

export interface GlobalAdmissionFormProps {
  source: 'hero' | 'popup' | 'brochure' | 'blog_cta' | 'blog_inline' | 'admission_page';
  sourceContext?: LeadSourceContext;
  selectedCourse?: string;
  onCourseChange?: (course: string) => void;
  onSubmitted?: (details: { name: string; course: string; referenceId: string }) => void;
  submitButtonText?: string;
  compact?: boolean;
  onDownloadBrochure?: (courseAcronym: string) => void;
  idPrefix?: string;
}

export function GlobalAdmissionForm({
  source,
  sourceContext,
  selectedCourse = '',
  onCourseChange,
  onSubmitted,
  submitButtonText,
  compact = false,
  onDownloadBrochure,
  idPrefix = 'adm',
}: GlobalAdmissionFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [university, setUniversity] = useState(
    sourceContext?.university || UNIVERSITY_FULL_NAME
  );
  const [course, setCourse] = useState(selectedCourse);
  const [stateName, setStateName] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState('');
  const [submittedName, setSubmittedName] = useState('');
  const [submittedCourse, setSubmittedCourse] = useState('');

  useEffect(() => {
    setCourse(selectedCourse);
  }, [selectedCourse]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    const result = await submitLeadInquiry(
      {
        name,
        email,
        phone,
        university,
        course,
        state: stateName,
      },
      source,
      sourceContext
    );

    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSubmittedName(result.data.name);
    setSubmittedCourse(result.data.course);
    setSubmittedRef(result.data.referenceId);
    onSubmitted?.({
      name: result.data.name,
      course: result.data.course,
      referenceId: result.data.referenceId,
    });
  };

  if (submittedRef) {
    return (
      <div className="py-4 text-center space-y-3">
        <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-display text-lg font-extrabold text-gray-900">
          {source === 'brochure' ? 'Brochure Ready & Request Sent' : 'Application Request Received'}
        </h3>
        <p className="text-sm text-gray-600 leading-relaxed">
          Thank you, <span className="font-semibold text-gray-900">{submittedName}</span>. Our
          Shoolini Online counselor will contact you shortly regarding{' '}
          <span className="font-semibold text-[#FC1846]">{submittedCourse}</span>.
        </p>
        <p className="text-xs font-mono tabular-nums text-gray-500">
          Ref: {submittedRef} · Desk Code:{' '}
          <span className="font-bold text-[#FC1846]">{UNIVERSITY_DESK_CODE}</span>
        </p>

        {onDownloadBrochure && (
          <button
            type="button"
            onClick={() => onDownloadBrochure(submittedCourse)}
            className="w-full shoolini-gradient-btn text-white text-sm font-semibold py-2.5 px-4 rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download {submittedCourse} Brochure</span>
          </button>
        )}

        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs font-semibold pt-1">
          <a
            href={`tel:+91${CONTACT_PHONE}`}
            className="inline-flex items-center gap-1 text-[#EE1C25] hover:underline"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call {CONTACT_PHONE}</span>
          </a>
          <a
            href={buildShooliniWhatsAppUrl({
              course: submittedCourse,
              refId: submittedRef,
              studentName: submittedName,
              sourceTitle: sourceContext?.sourceBlogTitle,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#23A410] hover:underline"
          >
            WhatsApp
          </a>
          <a
            href={buildShooliniMailtoUrl({
              course: submittedCourse,
              refId: submittedRef,
              studentName: submittedName,
              sourceTitle: sourceContext?.sourceBlogTitle,
            })}
            className="inline-flex items-center gap-1 text-[#1B3C87] hover:underline"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmittedRef('');
            setName('');
            setEmail('');
            setPhone('');
            setStateName('');
          }}
          className="mt-1 inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-[#FC1846] border border-[#FC1846] rounded-md hover:bg-[#FFF4F5] transition-colors cursor-pointer"
        >
          Submit Another Inquiry
        </button>
      </div>
    );
  }

  const inputPad = compact ? 'px-3.5 py-2' : 'px-3.5 py-2.5';

  return (
    <form onSubmit={handleSubmit} noValidate className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div>
        <label htmlFor={`${idPrefix}-name`} className="sr-only">
          Student Name
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          maxLength={80}
          autoComplete="name"
          placeholder="Enter Your Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`w-full bg-[#EDEDED] rounded-md ${inputPad} text-sm text-gray-800 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF1C7E]`}
          required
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
          placeholder="Enter Your Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`w-full bg-[#EDEDED] rounded-md ${inputPad} text-sm text-gray-800 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF1C7E]`}
          required
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-phone`} className="sr-only">
          Mobile Number
        </label>
        <input
          id={`${idPrefix}-phone`}
          type="tel"
          maxLength={15}
          autoComplete="tel"
          placeholder="Enter Your Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={`w-full bg-[#EDEDED] rounded-md ${inputPad} text-sm text-gray-800 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF1C7E]`}
          required
        />
      </div>

      <input type="hidden" name="university" value={university} onChange={(e) => setUniversity(e.target.value)} />

      <div>
        <label htmlFor={`${idPrefix}-course`} className="sr-only">
          Select Your Course
        </label>
        <select
          id={`${idPrefix}-course`}
          value={course}
          onChange={(e) => {
            setCourse(e.target.value);
            onCourseChange?.(e.target.value);
          }}
          className={`w-full bg-[#EDEDED] rounded-md ${inputPad} text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#FF1C7E]`}
          required
        >
          <option value="">Select Your Course</option>
          {COURSES.map((c) => (
            <option key={c.id} value={c.acronym}>
              {c.acronym} — {c.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-state`} className="sr-only">
          Select Your State
        </label>
        <select
          id={`${idPrefix}-state`}
          value={stateName}
          onChange={(e) => setStateName(e.target.value)}
          className={`w-full bg-[#EDEDED] rounded-md ${inputPad} text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#FF1C7E]`}
          required
        >
          <option value="">Select Your State</option>
          {INDIAN_STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      <p className="text-[11px] leading-[1.35] text-gray-600 pt-0.5">
        I authorize a Shoolini University Online counselor to contact me via phone and/or email.
        This overrides registry on DND/NDNC.
      </p>

      <button
        type="submit"
        disabled={submitting}
        className="w-full shoolini-gradient-btn text-white font-semibold text-sm py-2.5 rounded-md shadow-sm transition-transform active:scale-[0.98] cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-70"
      >
        {submitting ? (
          <span>Submitting...</span>
        ) : source === 'brochure' ? (
          <>
            <span>{submitButtonText || 'Submit & Download Brochure'}</span>
            <Download className="w-4 h-4" />
          </>
        ) : (
          <span>{submitButtonText || 'Apply Now'}</span>
        )}
      </button>
    </form>
  );
}
