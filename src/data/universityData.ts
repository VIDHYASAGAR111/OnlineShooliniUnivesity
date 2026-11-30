export interface CourseItem {
  id: string;
  acronym: string;
  title: string;
  duration: string;
  description: string;
  image: string;
  level: 'PG' | 'UG';
  eligibility: string;
  feeNote: string;
  specializations: string[];
}

export interface WhyChooseItem {
  title: string;
  description: string;
  variant: 'cream' | 'crimson';
}

export type CareerAddonIconKey =
  | 'ai_atom'
  | 'mock_interview'
  | 'certification'
  | 'job_matching'
  | 'study_abroad'
  | 'global_globe'
  | 'admission_support'
  | 'upsc_shield'
  | 'banking_calc'
  | 'books_prep'
  | 'data_chart'
  | 'python_code'
  | 'fullstack_layers';

export interface CareerAddonCard {
  id: string;
  brandType: 'career_tigers' | 'shoolini';
  badgeText: string;
  title: string;
  subheading: string;
  footerText: string;
  defaultCourse: string;
  recommendedCourses: string[];
  features: Array<{ icon: CareerAddonIconKey; label: string }>;
}

export interface LearningHighlightItem {
  step: string;
  title: string;
  text: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export type BlogStatus = 'draft' | 'pending_review' | 'published' | 'scheduled';

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface CtaConfig {
  heading?: string;
  description?: string;
  buttonText?: string;
  defaultCourse?: string;
}

export interface BlogPost {
  dbId?: string;
  websiteId?: string;
  id: string; // slug
  title: string;
  excerpt: string;
  image: string;
  imageAlt?: string;
  imageTitle?: string;
  category: string;
  categorySlug: string;
  tags: string[];
  readTime: string;
  author: string;
  authorId?: string;
  authorBio?: string;
  authorAvatar?: string;
  status: BlogStatus;
  scheduledAt?: string;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  primaryKeyword: string;
  canonicalUrl: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  robots?: 'index, follow' | 'noindex, follow' | 'noindex, nofollow';
  keywords: string[];
  content: string;
  contentHtml: string;
  body: string[];
  faqs: BlogFaqItem[];
  showToc?: boolean;
  ctaConfig?: CtaConfig;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  seoTitle?: string;
  metaDescription?: string;
  createdAt?: string;
  postCount?: number;
}

export interface BlogAuthor {
  id: string;
  name: string;
  slug?: string;
  roleTitle?: string;
  bio?: string;
  avatarUrl: string;
  postCount?: number;
}

export interface MediaItem {
  id: string;
  fileName: string;
  url: string;
  altText: string;
  mimeType: string;
  sizeBytes?: number;
  createdAt: string;
}

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  university: string;
  universitySlug: string;
  course: string;
  state: string;
  sourceType: string;
  sourcePage: string;
  sourceUrl: string;
  sourceBlogTitle: string;
  sourceBlogSlug: string;
  formName: string;
  crmStatus: 'new' | 'contacted' | 'qualified' | 'enrolled' | 'closed';
  referenceId: string;
  createdAt: string;
  notes: string;
}

export const WEBSITE_ID = 'shoolini';
export const WEBSITE_NAME = 'Shoolini';
export const UNIVERSITY_FULL_NAME = 'Shoolini University Online';
export const UNIVERSITY_DESK_CODE = 'SHL-ONLINE';
export const MASTER_ADMIN_EMAIL = 'admin@shoolini.online';

export const CENTRAL_LEADS_SUPABASE_URL = 'https://alczjjbvtiepelkttarr.supabase.co';
export const CENTRAL_LEADS_SUPABASE_PUBLISHABLE_KEY =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY) ||
  'public-supabase-anon-placeholder';

export const CONTACT_PHONE = '6388603391';
export const CONTACT_PHONE_DISPLAY = '+91-6388603391';
export const CONTACT_EMAIL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_CONTACT_EMAIL) ||
  'admissions@shoolini.online';

export function buildShooliniWhatsAppUrl(params?: {
  course?: string;
  name?: string;
  studentName?: string;
  refId?: string;
  sourceTitle?: string;
  message?: string;
}): string {
  const courseText = params?.course ? ` for ${params.course}` : '';
  const resolvedName = params?.studentName || params?.name;
  const nameText = resolvedName ? ` My name is ${resolvedName}.` : '';
  const refText = params?.refId ? ` Reference ID: ${params.refId}.` : '';
  const sourceText = params?.sourceTitle ? ` (via ${params.sourceTitle})` : '';
  const body =
    params?.message ||
    `Hello Shoolini University Online Admissions Desk (${UNIVERSITY_DESK_CODE}), I would like fee, scholarship, and Pay After Placement details${courseText}.${nameText}${refText}${sourceText}`;
  return `https://wa.me/91${CONTACT_PHONE}?text=${encodeURIComponent(body)}`;
}

export function buildShooliniMailtoUrl(params?: {
  course?: string;
  subject?: string;
  studentName?: string;
  refId?: string;
  sourceTitle?: string;
}): string {
  const courseText = params?.course ? ` - ${params.course}` : '';
  const subject =
    params?.subject || `Shoolini University Online Admission Enquiry${courseText}`;
  const details = [
    params?.studentName ? `Student Name: ${params.studentName}` : '',
    params?.refId ? `Reference ID: ${params.refId}` : '',
    params?.sourceTitle ? `Source: ${params.sourceTitle}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const body = `Hello Admissions Team (${UNIVERSITY_DESK_CODE}),\n\nI would like complete details about fee structure, UGC entitlement, and Pay After Placement${
    params?.course ? ` for ${params.course}` : ''
  }.${details ? `\n\n${details}` : ''}\n\nPlease call me back.`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const COURSES: CourseItem[] = [
  {
    id: 'mba',
    acronym: 'MBA',
    title: 'Master of Business Administration',
    duration: '24 Months',
    level: 'PG',
    description:
      'Gain an edge with global faculty, industry mentors, and 18+ in-demand specialisations backed by our Pay After Placement model.',
    image: '/src/assets/images/course_mba_1795620421944.jpg',
    eligibility: 'Recognised Bachelor’s degree with at least 50% aggregate marks',
    feeNote: 'Pay After Placement (70% upfront + 30% post-placement) & up to 30% merit scholarship',
    specializations: [
      'Marketing Management',
      'Finance & Fintech',
      'Human Resource Management',
      'Business Analytics & AI',
      'Operations & Supply Chain',
      'Digital Marketing',
    ],
  },
  {
    id: 'mca',
    acronym: 'MCA',
    title: 'Master of Computer Application',
    duration: '24 Months',
    level: 'PG',
    description:
      'Advance into cloud computing, AI, cybersecurity, and full-stack software engineering with live projects and career support.',
    image: '/src/assets/images/course_mca_1795620423246.jpg',
    eligibility: 'Bachelor’s degree in CS/IT or equivalent with at least 50% aggregate marks',
    feeNote: 'Semester-wise EMI plans, up to 30% scholarship & Pay After Placement option',
    specializations: [
      'Artificial Intelligence & Machine Learning',
      'Cloud Computing & DevOps',
      'Full Stack Web Development',
      'Cybersecurity',
    ],
  },
  {
    id: 'ma',
    acronym: 'MA',
    title: 'Master of Arts (English Literature)',
    duration: '24 Months',
    level: 'PG',
    description:
      'Build expertise in communication, critical theory, publishing, and academic research with flexible online mentorship.',
    image: '/src/assets/images/course_ma_1795620422926.jpg',
    eligibility: 'Recognised Bachelor’s degree in any discipline',
    feeNote: 'Flexible semester payment options & merit scholarship support',
    specializations: [
      'English Literature & Critical Theory',
      'Academic Writing & Publishing',
      'Media & Corporate Communication',
    ],
  },
  {
    id: 'bba',
    acronym: 'BBA',
    title: 'Bachelor of Business Administration',
    duration: '36 Months',
    level: 'UG',
    description:
      'Build strong management, finance, and entrepreneurship foundations with real-world capstone projects and Pay After Placement.',
    image: '/src/assets/images/course_bba_1795620425758.jpg',
    eligibility: '10+2 from a recognised central or state education board',
    feeNote: 'Pay After Placement (70% upfront + 30% post-placement) & up to 30% scholarship',
    specializations: [
      'Marketing & Brand Strategy',
      'Financial Management',
      'Entrepreneurship & Family Business',
      'Computer Applications & Analytics',
    ],
  },
  {
    id: 'bcom',
    acronym: 'BCOM',
    title: 'Bachelor of Commerce (Hons)',
    duration: '36 Months',
    level: 'UG',
    description:
      'Master accounting, taxation, fintech, and corporate governance with UGC-entitled flexibility and placement assistance.',
    image: '/src/assets/images/course_bcom_1795620423776.jpg',
    eligibility: '10+2 from a recognised central or state education board',
    feeNote: 'Affordable semester plans & Pay After Placement support',
    specializations: [
      'Accounting & Taxation',
      'Banking & Financial Services',
      'Fintech & E-Commerce',
    ],
  },
  {
    id: 'bca',
    acronym: 'BCA',
    title: 'Bachelor of Computer Application',
    duration: '36 Months',
    level: 'UG',
    description:
      'Launch your tech career in coding, Python, data analytics, and modern web development with hands-on guided labs.',
    image: '/src/assets/images/course_bca_1795620428812.jpg',
    eligibility: '10+2 from a recognised central or state education board',
    feeNote: 'Pay After Placement & up to 30% merit scholarship available',
    specializations: [
      'Artificial Intelligence & Data Science',
      'Full Stack Development',
      'Cloud & Cyber Technologies',
    ],
  },
];

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const WHY_CHOOSE_ITEMS: WhyChooseItem[] = [
  {
    title: 'Global Standing & NAAC A+ Heritage',
    description:
      'Study at India’s No.1 Private University (QS & THE Rankings) with UGC-entitled online degrees carrying identical academic credibility to on-campus degrees.',
    variant: 'cream',
  },
  {
    title: 'Pay After Placement Advantage',
    description:
      'Pay only 70% of your program fee upfront and complete the remaining 30% only after securing a verified job placement or higher studies progression.',
    variant: 'crimson',
  },
  {
    title: 'AI-FirstU Career & Siqandar Prep',
    description:
      'Practice unlimited interviews with Siqandar AI, optimize your ATS resume, and connect directly with 500+ hiring partners across India and abroad.',
    variant: 'crimson',
  },
  {
    title: 'Flexible 24/7 Learning & Mentorship',
    description:
      'Access live weekend faculty sessions, interactive LMS modules, and recorded lectures anytime from your laptop or smartphone without career breaks.',
    variant: 'cream',
  },
];

export const CAREER_VALUE_ADDONS: CareerAddonCard[] = [
  {
    id: 'career-tigers',
    brandType: 'career_tigers',
    badgeText: '100% Free',
    title: 'Career Tigers Premium Access',
    subheading: 'Get Placement Ready:',
    footerText: 'Built to get you hired',
    defaultCourse: 'MBA',
    recommendedCourses: ['MBA', 'BBA', 'BCOM', 'MA'],
    features: [
      { icon: 'ai_atom', label: 'AI-Based Interview + Prep' },
      { icon: 'mock_interview', label: 'Mock Interviews' },
      { icon: 'certification', label: 'Certifications' },
      { icon: 'job_matching', label: 'Job Matching' },
    ],
  },
  {
    id: 'global-gateway',
    brandType: 'shoolini',
    badgeText: '100% Free',
    title: 'Global Gateway',
    subheading: 'Start your Global Journey:',
    footerText: 'Your Pathway to International Degree',
    defaultCourse: 'BBA',
    recommendedCourses: ['BBA', 'MBA', 'BCA', 'MCA'],
    features: [
      { icon: 'study_abroad', label: 'Study Abroad Pathways' },
      { icon: 'global_globe', label: 'Global University Access' },
      { icon: 'admission_support', label: 'Admission Process Support' },
    ],
  },
  {
    id: 'tech-accelerator',
    brandType: 'shoolini',
    badgeText: '100% Free',
    title: 'Applied Tech & Cloud Sandbox',
    subheading: 'Hands-on Technical Edge:',
    footerText: 'Job-ready code & data portfolio',
    defaultCourse: 'MCA',
    recommendedCourses: ['MCA', 'BCA'],
    features: [
      { icon: 'python_code', label: 'Python & Cloud Labs' },
      { icon: 'fullstack_layers', label: 'Full Stack Projects' },
      { icon: 'data_chart', label: 'Applied Data Analytics' },
      { icon: 'certification', label: 'Industry Skill Badges' },
    ],
  },
  {
    id: 'competitive-prep',
    brandType: 'career_tigers',
    badgeText: '100% Free',
    title: 'Govt & Banking Exam Prep Track',
    subheading: 'Master Competitive Exams:',
    footerText: 'Prepare alongside your degree',
    defaultCourse: 'BCOM',
    recommendedCourses: ['BCOM', 'MA', 'BBA'],
    features: [
      { icon: 'upsc_shield', label: 'Civil Services Foundation' },
      { icon: 'banking_calc', label: 'Banking & Finance Aptitude' },
      { icon: 'books_prep', label: 'Curated Study Modules' },
      { icon: 'mock_interview', label: 'Personality Test Prep' },
    ],
  },
];

export const LEARNING_HIGHLIGHTS: LearningHighlightItem[] = [
  {
    step: '01',
    title: 'Interactive Live & Recorded Classes',
    text: 'Learn from top academicians and industry practitioners with flexible schedules built for working professionals.',
  },
  {
    step: '02',
    title: 'UGC-Entitled & NAAC A+ Validated',
    text: 'Earn recognized undergraduate and postgraduate degrees accepted across corporate, government, and global institutions.',
  },
  {
    step: '03',
    title: 'Continuous Proctored Assessments',
    text: 'Complete assignments, case studies, and remote-proctored semester exams securely from anywhere.',
  },
  {
    step: '04',
    title: 'Dedicated Placement & Alumni Network',
    text: 'Receive 1:1 career coaching, AI interview readiness, and direct referrals to top Indian and global recruiters.',
  },
];

export const FAQS: FaqItem[] = [
  {
    question: 'How can I apply for admission to Shoolini University Online?',
    answer:
      'Fill out the quick admission enquiry form on this page or click Apply Now on your chosen degree. Our admissions counselor will guide you through registration, document upload, scholarship eligibility, and online fee payment.',
  },
  {
    question: 'What online courses are available at Shoolini University?',
    answer:
      'Shoolini University Online offers UGC-entitled postgraduate degrees including MBA, MCA, and MA (English Literature), as well as undergraduate degrees including BBA, B.Com (Hons), and BCA.',
  },
  {
    question: 'What is the eligibility criteria for Shoolini Online UG and PG programs?',
    answer:
      'For UG courses (BBA, B.Com, BCA), candidates need 10+2 from a recognised education board. For PG courses (MBA, MCA, MA), a recognised bachelor’s degree (minimum 50% aggregate marks for MBA/MCA) is required.',
  },
  {
    question: 'How does the Pay After Placement model work?',
    answer:
      'Under Shoolini University Online’s Pay After Placement model, learners pay 70% of the program fee upfront and pay the remaining 30% only after securing a job placement.',
  },
  {
    question: 'Are Shoolini University Online degrees valid for jobs and higher studies?',
    answer:
      'Yes. All online degrees from Shoolini University, Solan are UGC-entitled and NAAC A+ accredited, holding full equivalence to regular on-campus degrees in India and abroad.',
  },
  {
    question: 'Does Shoolini University offer placement support for online students?',
    answer:
      'Yes. Learners receive Career Tigers Premium Access, AI resume optimization, mock interviews with Siqandar AI, and dedicated placement drives with 500+ hiring partners.',
  },
];

export const BLOG_DEFAULT_IMAGES: Array<{ label: string; url: string }> = [
  {
    label: 'AI & Tech Careers Cover',
    url: '/src/assets/images/blog_ai_jobs_1795622314862.jpg',
  },
  {
    label: 'Entrepreneurship & MBA Cover',
    url: '/src/assets/images/blog_entrepreneurship_1795622316122.jpg',
  },
  {
    label: 'Career Growth & Law Cover',
    url: '/src/assets/images/blog_law_careers_1795622315379.jpg',
  },
  {
    label: 'Think Career FirstU Studio Cover',
    url: '/src/assets/images/think_career_student_1796042070751.jpg',
  },
];

export const DEFAULT_BLOG_CATEGORIES: BlogCategory[] = [
  {
    id: 'cat-admissions',
    name: 'Admissions & UGC Guides',
    slug: 'admissions-and-ugc-guides',
    description:
      'Official insights on UGC entitlement, NAAC A+ accreditation, eligibility, scholarships, and online admissions at Shoolini University.',
    seoTitle: 'Admissions & UGC Guides | Shoolini University Online',
    metaDescription:
      'Explore UGC entitlement rules, NAAC A+ accreditation, fee structure, and online admission guides for Shoolini University Solan.',
    createdAt: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'cat-mba',
    name: 'MBA & Business',
    slug: 'mba-and-business',
    description:
      'Career guides, specializations, ROI breakdowns, and Pay After Placement insights for Online MBA & BBA aspirants.',
    seoTitle: 'Online MBA & Business Guides | Shoolini University Online',
    metaDescription:
      'Read expert Online MBA and BBA guides covering specializations, placements, and leadership careers.',
    createdAt: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'cat-tech',
    name: 'Tech, AI & MCA',
    slug: 'tech-ai-and-mca',
    description:
      'Software engineering, AI career tracks, cloud computing, and Online MCA/BCA roadmaps.',
    seoTitle: 'Tech, AI & Online MCA Guides | Shoolini University Online',
    metaDescription:
      'Discover high-growth AI, cloud, and software engineering career insights for Online MCA and BCA students.',
    createdAt: '2026-01-15T00:00:00.000Z',
  },
];

export const DEFAULT_BLOG_AUTHORS: BlogAuthor[] = [
  {
    id: 'author-editorial',
    name: 'Shoolini University Online Editorial',
    slug: 'shoolini-university-online-editorial',
    roleTitle: 'Academic & Career Research Team',
    bio: 'Official academic advisory and career research desk for Shoolini University Online degree programs, placements, and UGC guidelines.',
    avatarUrl: '/icon-512x512.png',
  },
  {
    id: 'author-admissions',
    name: 'Dr. Aarav Sharma',
    slug: 'dr-aarav-sharma',
    roleTitle: 'Senior Online Academic Advisor',
    bio: 'Guides working professionals and graduates on Online MBA, MCA, BBA, and BCA specializations, scholarships, and Pay After Placement pathways.',
    avatarUrl: '/icon-512x512.png',
  },
];

export const DEFAULT_CMS_SETTINGS = {
  universityName: UNIVERSITY_FULL_NAME,
  websiteId: WEBSITE_ID,
  defaultRobots: 'index, follow' as const,
  defaultCtaHeading: 'Apply for Shoolini University Online',
  defaultCtaDescription:
    'Get free academic counseling, up to 30% merit scholarship info, and Pay After Placement details.',
  defaultCtaButtonText: 'Apply Now',
  helplinePhone: CONTACT_PHONE_DISPLAY,
  supportEmail: CONTACT_EMAIL,
};

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'online-mba-pay-after-placement-shoolini-guide',
    title: 'How Shoolini Online MBA & Pay After Placement Works in 2026',
    excerpt:
      'Understand Shoolini University Online’s 70/30 Pay After Placement fee model, UGC entitlement, 18+ MBA specializations, and Siqandar AI interview coaching.',
    image: '/src/assets/images/blog_entrepreneurship_1795622316122.jpg',
    imageAlt: 'Shoolini University Online MBA learners collaborating on business strategy',
    imageTitle: 'Online MBA Pay After Placement Guide',
    category: 'MBA & Business',
    categorySlug: 'mba-and-business',
    tags: ['Online MBA', 'Pay After Placement', 'UGC Entitled'],
    readTime: '4 min read',
    author: 'Shoolini University Online Editorial',
    authorId: 'author-editorial',
    authorBio: DEFAULT_BLOG_AUTHORS[0].bio,
    authorAvatar: '/icon-512x512.png',
    status: 'published',
    publishedAt: '2026-03-10',
    createdAt: '2026-03-10',
    updatedAt: '2026-03-10',
    seoTitle: 'Shoolini Online MBA & Pay After Placement Guide 2026',
    metaDescription:
      'Explore how Shoolini University Online MBA works with UGC entitlement, NAAC A+ accreditation, and the 70/30 Pay After Placement advantage.',
    focusKeyword: 'Shoolini Online MBA',
    primaryKeyword: 'Shoolini Online MBA',
    canonicalUrl: '/blogs/online-mba-pay-after-placement-shoolini-guide',
    ogTitle: 'Shoolini Online MBA & Pay After Placement Guide 2026',
    ogDescription:
      'Learn how Shoolini Online MBA combines live mentorship, AI interview prep, and Pay After Placement.',
    ogImage: '/src/assets/images/blog_entrepreneurship_1795622316122.jpg',
    robots: 'index, follow',
    keywords: ['Shoolini Online MBA', 'Pay After Placement', 'UGC Entitled Online MBA'],
    content: '',
    contentHtml:
      '<h2>Why Working Professionals Choose Shoolini Online MBA</h2><p>Shoolini University Online delivers a UGC-entitled, NAAC A+ accredited MBA built around real-world business challenges, live weekend classes, and dedicated placement mentorship.</p><h2>How the 70/30 Pay After Placement Model Works</h2><p>Students pay 70% of their program fees upfront and pay the remaining 30% only after securing a verified job placement. Combined with FirstU Career Support and Siqandar AI interview prep, learners step into interviews confident and prepared.</p>',
    body: [
      'Shoolini University Online delivers a UGC-entitled, NAAC A+ accredited MBA built around real-world business challenges, live weekend classes, and dedicated placement mentorship.',
      'Students pay 70% of their program fees upfront and pay the remaining 30% only after securing a verified job placement. Combined with FirstU Career Support and Siqandar AI interview prep, learners step into interviews confident and prepared.',
    ],
    faqs: [
      {
        question: 'Is Shoolini Online MBA valid for corporate and government jobs?',
        answer:
          'Yes, it is UGC-entitled and NAAC A+ accredited, giving it full equivalence to on-campus MBA degrees.',
      },
    ],
    showToc: true,
    ctaConfig: {
      heading: 'Apply for Shoolini Online MBA',
      description: 'Speak with an admissions advisor for scholarships and Pay After Placement.',
      buttonText: 'Apply Now',
      defaultCourse: 'MBA',
    },
  },
  {
    id: 'ai-careers-online-mca-bca-roadmap',
    title: 'AI, Cloud & Software Engineering Roadmap with Online MCA & BCA',
    excerpt:
      'See how Online MCA and BCA programs at Shoolini University prepare learners for AI engineering, full-stack development, and cloud roles.',
    image: '/src/assets/images/blog_ai_jobs_1795622314862.jpg',
    imageAlt: 'Student working on AI and software engineering projects in Online MCA',
    imageTitle: 'Online MCA and BCA AI Career Roadmap',
    category: 'Tech, AI & MCA',
    categorySlug: 'tech-ai-and-mca',
    tags: ['Online MCA', 'Online BCA', 'AI Careers'],
    readTime: '4 min read',
    author: 'Dr. Aarav Sharma',
    authorId: 'author-admissions',
    authorBio: DEFAULT_BLOG_AUTHORS[1].bio,
    authorAvatar: '/icon-512x512.png',
    status: 'published',
    publishedAt: '2026-03-05',
    createdAt: '2026-03-05',
    updatedAt: '2026-03-05',
    seoTitle: 'AI & Software Career Roadmap with Online MCA & BCA',
    metaDescription:
      'Build job-ready AI, cloud computing, and full-stack software engineering skills with Shoolini University Online MCA & BCA degrees.',
    focusKeyword: 'Online MCA Shoolini',
    primaryKeyword: 'Online MCA Shoolini',
    canonicalUrl: '/blogs/ai-careers-online-mca-bca-roadmap',
    ogTitle: 'AI & Software Career Roadmap with Online MCA & BCA',
    ogDescription:
      'Explore applied coding labs, portfolio projects, and Career Tigers support for tech graduates.',
    ogImage: '/src/assets/images/blog_ai_jobs_1795622314862.jpg',
    robots: 'index, follow',
    keywords: ['Online MCA', 'Online BCA', 'AI Careers', 'Shoolini University Online'],
    content: '',
    contentHtml:
      '<h2>Building Production-Ready Tech Skills Online</h2><p>Modern tech hiring focuses on real coding ability, system design, and applied AI skills. Shoolini University Online combines structured computer science fundamentals with guided Python, cloud, and full-stack labs.</p><h2>Placement Support & Portfolio Coaching</h2><p>Learners showcase capstone projects and complete realistic technical mock interviews via FirstU Career Support and Siqandar AI before recruiter drives.</p>',
    body: [
      'Modern tech hiring focuses on real coding ability, system design, and applied AI skills. Shoolini University Online combines structured computer science fundamentals with guided Python, cloud, and full-stack labs.',
      'Learners showcase capstone projects and complete realistic technical mock interviews via FirstU Career Support and Siqandar AI before recruiter drives.',
    ],
    faqs: [
      {
        question: 'Can non-IT graduates apply for Online MCA?',
        answer:
          'Graduates with a recognised bachelor’s degree meeting UGC MCA bridge/mathematics requirements and 50% aggregate marks are eligible; advisors help verify your eligibility quickly.',
      },
    ],
    showToc: true,
    ctaConfig: {
      heading: 'Start Your Online MCA / BCA Journey',
      description: 'Get syllabus, fee plan, and scholarship counseling today.',
      buttonText: 'Apply Now',
      defaultCourse: 'MCA',
    },
  },
  {
    id: 'ugc-entitled-online-degrees-value-india',
    title: 'Are UGC-Entitled Online Degrees Equal to Regular Campus Degrees?',
    excerpt:
      'Everything students and working professionals need to know about UGC DEB regulations, NAAC A+ accreditation, and employer acceptance in India.',
    image: '/src/assets/images/blog_law_careers_1795622315379.jpg',
    imageAlt: 'University graduate holding UGC entitled degree credentials',
    imageTitle: 'UGC Entitled Online Degrees Equivalency Guide',
    category: 'Admissions & UGC Guides',
    categorySlug: 'admissions-and-ugc-guides',
    tags: ['UGC Entitled', 'NAAC A+', 'Online Degrees'],
    readTime: '3 min read',
    author: 'Shoolini University Online Editorial',
    authorId: 'author-editorial',
    authorBio: DEFAULT_BLOG_AUTHORS[0].bio,
    authorAvatar: '/icon-512x512.png',
    status: 'published',
    publishedAt: '2026-02-25',
    createdAt: '2026-02-25',
    updatedAt: '2026-02-25',
    seoTitle: 'UGC-Entitled Online Degrees vs Regular Degrees in India',
    metaDescription:
      'Learn why UGC-entitled online degrees from NAAC A+ universities like Shoolini University carry full parity for jobs and higher education.',
    focusKeyword: 'UGC Entitled Online Degree',
    primaryKeyword: 'UGC Entitled Online Degree',
    canonicalUrl: '/blogs/ugc-entitled-online-degrees-value-india',
    ogTitle: 'UGC-Entitled Online Degrees vs Regular Degrees in India',
    ogDescription:
      'Complete breakdown of UGC regulations, NAAC A+ rankings, and corporate recognition.',
    ogImage: '/src/assets/images/blog_law_careers_1795622315379.jpg',
    robots: 'index, follow',
    keywords: ['UGC Entitled Online Degree', 'NAAC A+', 'Shoolini University Online'],
    content: '',
    contentHtml:
      '<h2>UGC Equivalency Explained</h2><p>Under UGC Open and Distance Learning and Online Learning regulations, online degrees offered by entitled universities carry full academic equivalence to conventional on-campus degrees.</p><h2>Why University Accreditation Matters</h2><p>Shoolini University’s NAAC A+ grade and top NIRF/QS standings ensure your credential is respected by recruiters, PSU boards, and international universities alike.</p>',
    body: [
      'Under UGC Open and Distance Learning and Online Learning regulations, online degrees offered by entitled universities carry full academic equivalence to conventional on-campus degrees.',
      'Shoolini University’s NAAC A+ grade and top NIRF/QS standings ensure your credential is respected by recruiters, PSU boards, and international universities alike.',
    ],
    faqs: [
      {
        question: 'Does the degree certificate mention online mode?',
        answer:
          'Your degree is awarded directly by Shoolini University, Solan with official Registrar, Vice-Chancellor, and Chancellor signatures carrying full academic parity.',
      },
    ],
    showToc: true,
    ctaConfig: {
      heading: 'Get Official Brochure & Eligibility Check',
      description: 'Talk to a Shoolini University Online counselor in 2 minutes.',
      buttonText: 'Apply Now',
      defaultCourse: 'BBA',
    },
  },
];
