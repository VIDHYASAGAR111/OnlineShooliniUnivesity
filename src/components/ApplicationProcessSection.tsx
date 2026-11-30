import {
  CheckCircle2,
  FileCheck2,
  FileEdit,
  FileText,
  Globe,
  IndianRupee,
  LayoutDashboard,
  UploadCloud,
} from 'lucide-react';

const PROCESS_STEPS = [
  {
    num: '1',
    title: 'Visit the Shoolini Online Portal',
    description: 'Head to the official website of Shoolini University Online',
    icon: Globe,
    bg: 'bg-[#FF1665]',
    numColor: 'text-[#FF1665]',
    lineColor: 'border-[#FF1665]',
    offsetDown: false,
  },
  {
    num: '2',
    title: 'Begin Your Application',
    description: 'Click the “Apply Now” tab to start the registration.',
    icon: FileEdit,
    bg: 'bg-[#4677E8]',
    numColor: 'text-[#4677E8]',
    lineColor: 'border-[#4677E8]',
    offsetDown: true,
  },
  {
    num: '3',
    title: 'Enter Your Details',
    description: 'Sign up with your valid mobile number and email ID.',
    icon: FileText,
    bg: 'bg-[#F5AE1E]',
    numColor: 'text-[#F5AE1E]',
    lineColor: 'border-[#F5AE1E]',
    offsetDown: false,
  },
  {
    num: '4',
    title: 'Get Dashboard Access',
    description: 'Log in to your secure dashboard to manage your application.',
    icon: LayoutDashboard,
    bg: 'bg-[#8E44D9]',
    numColor: 'text-[#8E44D9]',
    lineColor: 'border-[#8E44D9]',
    offsetDown: true,
  },
  {
    num: '5',
    title: 'Fill the Application Form',
    description: 'Provide academic info and select your preferred Shoolini University course.',
    icon: FileCheck2,
    bg: 'bg-[#0FA948]',
    numColor: 'text-[#0FA948]',
    lineColor: 'border-[#0FA948]',
    offsetDown: false,
  },
  {
    num: '6',
    title: 'Make Online Payment',
    description: 'Pay using UPI, Credit Card or other Mobile banking',
    icon: IndianRupee,
    bg: 'bg-[#FF6A00]',
    numColor: 'text-[#FF6A00]',
    lineColor: 'border-[#FF6A00]',
    offsetDown: true,
  },
  {
    num: '7',
    title: 'Upload Scanned Documents',
    description: 'Attach educational and identity documents as required.',
    icon: UploadCloud,
    bg: 'bg-[#0F4C9C]',
    numColor: 'text-[#0F4C9C]',
    lineColor: 'border-[#0F4C9C]',
    offsetDown: false,
  },
  {
    num: '8',
    title: 'Receive Application Confirmation',
    description: 'A confirmation email will be sent upon successful submission.',
    icon: CheckCircle2,
    bg: 'bg-[#E52222]',
    numColor: 'text-[#E52222]',
    lineColor: 'border-[#E52222]',
    offsetDown: true,
  },
];

export function ApplicationProcessSection() {
  return (
    <section
      id="application-process"
      aria-labelledby="application-process-heading"
      className="bg-[#F5F6F8] py-12 sm:py-16 lg:py-20"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-14">
          <h2
            id="application-process-heading"
            className="font-display text-2xl sm:text-[36px] font-extrabold tracking-tight leading-tight"
          >
            <span className="text-[#111111] block">Shoolini University Online</span>
            <span className="text-[#0B3D6B] block mt-0.5">Application Process</span>
          </h2>
        </div>

        {/* 8-Step Staggered Process Grid */}
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 sm:gap-x-6 gap-y-10 sm:gap-y-11 lg:gap-y-12 items-start">
          {PROCESS_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <li
                key={step.num}
                className={`relative pt-5 ${step.offsetDown ? 'lg:mt-14' : ''}`}
              >
                <div className="relative bg-white rounded-xl border border-gray-100 shadow-[0_6px_22px_rgba(0,0,0,0.05)] p-5 pt-9 text-center min-h-[156px] sm:min-h-[168px] flex flex-col justify-center">
                  {/* Top Colored Icon Badge */}
                  <div
                    className={`w-12 h-12 rounded-xl ${step.bg} text-white flex items-center justify-center shadow-md mx-auto absolute -top-6 left-1/2 -translate-x-1/2`}
                    aria-hidden="true"
                  >
                    <Icon className="w-6 h-6" />
                  </div>

                  {/* Step Number */}
                  <span
                    className={`absolute left-3 top-2 font-display font-extrabold text-3xl leading-none opacity-85 tabular-nums ${step.numColor}`}
                  >
                    {step.num}
                  </span>

                  <h3 className="font-display text-[15px] font-extrabold text-[#111111] leading-snug px-2">
                    {step.title}
                  </h3>

                  <p className="mt-2 text-xs sm:text-[13px] text-gray-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
