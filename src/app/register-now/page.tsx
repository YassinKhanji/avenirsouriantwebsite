'use client';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TransitionLink } from '@/components/TransitionLink';
import {
  FALL_2026_COURSES,
  SCHOOL_GRADES,
  EDUCATION_LEVELS,
  PAYMENT_METHODS,
  COMMUNICATION_LANGUAGES,
  calculateAge,
  getCourseById,
  checkCourseEligibility,
  getAssignedSession,
  type CourseDefinition,
} from '@/lib/coursesConfig';
import { PRIVACY_LINK } from '@/lib/translations/privacyPage';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  I18N_DICTIONARIES,
  type FormLang,
} from '@/lib/registrationI18n';
import { localize } from '@/lib/registrationMessages';

/* ── Types ── */
export type RegistrationPathway = 'parent' | 'adult';

export interface StudentEntry {
  id: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'Female' | 'Male' | '';
  courseId: string;
  educationValue: string;
  educationOther: string;
}

export interface ParentInfo {
  fullName: string;
  relationship: string;
  relationshipOther: string;
  email: string;
  phone: string;
  preferredLanguage: string;
}

export interface AdultInfo {
  fullName: string;
  dateOfBirth: string;
  gender: 'Female' | 'Male' | '';
  email: string;
  phone: string;
  preferredLanguage: string;
  educationLevel: string;
  educationOther: string;
  courseId: string;
}

const emptyStudent = (id: string): StudentEntry => ({
  id,
  fullName: '',
  dateOfBirth: '',
  gender: '',
  courseId: '',
  educationValue: '',
  educationOther: '',
});

/* ── One step fades into the next ── */
const slideVariants = { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } };

/** The form keeps its texts in English; this shows them in the visitor's language. */
function useLocal() {
  const { language } = useLanguage();
  return (text: string) => localize(text, language as FormLang);
}

const fieldClass = (error?: string) =>
  `w-full min-h-12 rounded-xl border bg-sheet px-4 py-3 text-base text-ink placeholder:text-muted ${error ? 'border-danger' : 'border-field'}`;

/* ── Standalone Form Components ── */
const InputField = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  error,
  dir,
  disabled = false,
  helperText,
}: {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  dir?: string;
  disabled?: boolean;
  helperText?: string;
}) => {
  const tr = useLocal();
  return (
    <div>
      <label htmlFor={name} className="mb-2 block font-medium text-ink">
        {tr(label)} {required && <span aria-hidden className="text-primary">*</span>}
      </label>
      <input
        id={name}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder && tr(placeholder)}
        autoComplete={type === 'email' ? 'email' : type === 'tel' ? 'tel' : undefined}
        dir={dir}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error || helperText ? `${name}-note` : undefined}
        className={fieldClass(error)}
        required={required}
      />
      {(error || helperText) && <p id={`${name}-note`} className={error ? 'field-error' : 'mt-1.5 text-[0.95rem] text-muted'}>{tr(error || helperText!)}</p>}
    </div>
  );
};

const RadioOption = ({
  name,
  value,
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) => (
  <label className={`flex min-h-12 items-start gap-3 rounded-xl border bg-sheet p-3.5 transition-colors ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-primary'} ${checked ? 'border-primary bg-tint' : 'border-field'}`}>
    <input type="radio" name={name} value={value} checked={checked} onChange={onChange} disabled={disabled} className="mt-1 size-4 shrink-0 accent-primary" />
    <span className="min-w-0">
      <span className="block font-medium text-ink">{label}</span>
      {description && <span className="mt-0.5 block text-[0.95rem] leading-relaxed text-body">{description}</span>}
    </span>
  </label>
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  required = false,
  error,
  helperText,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[] | string[];
  placeholder?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
}) => {
  const tr = useLocal();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-medium text-ink">
        {label} {required && <span aria-hidden className="text-primary">*</span>}
      </label>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} required={required} className={`${fieldClass(error)} cursor-pointer appearance-none pe-11`}>
          <option value="">{placeholder || '…'}</option>
          {options.map((opt) => {
            const o = typeof opt === 'string' ? { value: opt, label: opt } : opt;
            return <option key={o.value} value={o.value}>{tr(o.label)}</option>;
          })}
        </select>
        <svg aria-hidden className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-primary" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M5 9l7 7 7-7" /></svg>
      </div>
      {helperText && !error && <p className="mt-1.5 text-[0.95rem] text-muted">{tr(helperText)}</p>}
      {error && <p className="field-error">{tr(error)}</p>}
    </div>
  );
};

export default function RegisterNow() {
  const { language } = useLanguage();
  const uiLang: FormLang = (language as FormLang) || 'en';
  const t = useMemo(() => I18N_DICTIONARIES[uiLang] || I18N_DICTIONARIES.en, [uiLang]);
  const isRTL = uiLang === 'ar';
  const tr = (text: string) => localize(text, uiLang);

  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Section 1: Registration Type (Pathway)
  const [pathway, setPathway] = useState<RegistrationPathway>('parent');

  // Path A: Parent / Guardian Information
  const [parentInfo, setParentInfo] = useState<ParentInfo>({
    fullName: '',
    relationship: '',
    relationshipOther: '',
    email: '',
    phone: '',
    preferredLanguage: 'English',
  });

  // Path A: Registered Students list (supports multiple students)
  const [students, setStudents] = useState<StudentEntry[]>([emptyStudent('1')]);
  const [currentStudentTab, setCurrentStudentTab] = useState(0);
  const [addAnotherRadio, setAddAnotherRadio] = useState<'yes' | 'no' | ''>('');

  // Path B: Adult Self-Registration
  const [adultInfo, setAdultInfo] = useState<AdultInfo>({
    fullName: '',
    dateOfBirth: '',
    gender: '',
    email: '',
    phone: '',
    preferredLanguage: 'English',
    educationLevel: '',
    educationOther: '',
    courseId: 'foundation-arabic-16-plus',
  });

  // Section 5: Payment Method
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentMethodOther, setPaymentMethodOther] = useState('');

  // Section 6: Confirmation Checkbox
  const [confirmationAgreed, setConfirmationAgreed] = useState(false);

  // Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  const formCardRef = useRef<HTMLDivElement>(null);

  // Start from the language the visitor is reading; they can still choose another.
  useEffect(() => {
    const preferredLanguage = uiLang === 'fr' ? 'French' : uiLang === 'ar' ? 'Arabic' : 'English';
    setParentInfo((p) => ({ ...p, preferredLanguage }));
    setAdultInfo((a) => ({ ...a, preferredLanguage }));
  }, [uiLang]);

  // Bring the first message into view, so nobody wonders why nothing happened.
  useEffect(() => {
    if (Object.keys(errors).length) document.querySelector('.field-error')?.scrollIntoView({ block: 'center' });
  }, [errors]);

  // Derived adult age check
  const adultAge = useMemo(() => calculateAge(adultInfo.dateOfBirth), [adultInfo.dateOfBirth]);
  const isAdultUnder18 = pathway === 'adult' && adultAge !== null && adultAge < 18;

  const stepsList = useMemo(
    () => [
      { number: 1, label: t.steps.typeAndContact },
      { number: 2, label: t.steps.courseAndEdu },
      { number: 3, label: t.steps.paymentAndReview },
      { number: 4, label: t.steps.done },
    ],
    [t]
  );

  const goToStep = (step: number) => {
    setDirection(step > currentStep ? 1 : -1);
    setCurrentStep(step);
    setErrors({});
    setTimeout(() => {
      formCardRef.current?.scrollIntoView({ block: 'start' });
    }, 60);
  };

  // Step 1 Validation
  const validateStep1 = (): boolean => {
    const e: Record<string, string> = {};

    if (pathway === 'parent') {
      if (!parentInfo.fullName.trim()) e.parentFullName = 'Parent/Guardian full name is required';
      if (!parentInfo.relationship) e.relationship = 'Please select your relationship to the student';
      if (parentInfo.relationship === 'Other' && !parentInfo.relationshipOther.trim()) {
        e.relationshipOther = 'Please specify your relationship';
      }
      if (!parentInfo.email.trim()) e.email = 'Email address is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentInfo.email)) e.email = 'Invalid email format';
      if (!parentInfo.phone.trim()) e.phone = 'Phone number is required';
      if (!parentInfo.preferredLanguage) e.preferredLanguage = 'Please select a preferred language';
    } else {
      // Adult pathway
      if (!adultInfo.fullName.trim()) e.adultFullName = 'Full name is required';
      if (!adultInfo.dateOfBirth) e.adultDob = 'Date of birth is required';
      else {
        const age = calculateAge(adultInfo.dateOfBirth);
        if (age === null || age < 18) {
          e.adultDob = t.adultUnder18Error;
        }
      }
      if (!adultInfo.gender) e.adultGender = 'Please select your gender';
      if (!adultInfo.email.trim()) e.adultEmail = 'Email address is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adultInfo.email)) e.adultEmail = 'Invalid email format';
      if (!adultInfo.phone.trim()) e.adultPhone = 'Phone number is required';
      if (!adultInfo.preferredLanguage) e.adultPreferredLanguage = 'Please select a preferred language';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Step 2 Validation
  const validateStep2 = (): boolean => {
    const e: Record<string, string> = {};

    if (pathway === 'parent') {
      students.forEach((student, index) => {
        const prefix = `student_${index}_`;
        if (!student.fullName.trim()) e[`${prefix}fullName`] = 'Student full name is required';
        if (!student.dateOfBirth) e[`${prefix}dateOfBirth`] = 'Date of birth is required';
        if (!student.gender) e[`${prefix}gender`] = 'Please select gender';

        if (!student.courseId) {
          e[`${prefix}courseId`] = 'Please select a course for this student';
        } else {
          const course = getCourseById(student.courseId);
          if (course) {
            const age = calculateAge(student.dateOfBirth);
            const elig = checkCourseEligibility(course, {
              age,
              gender: student.gender,
              pathway: 'parent',
            });
            if (!elig.eligible) {
              e[`${prefix}courseId`] = elig.reason || 'Student is not eligible for this course';
            }

            // Validate education field based on course type
            if (!student.educationValue) {
              e[`${prefix}educationValue`] = course.is16Plus
                ? 'Please select current level of education'
                : 'Please select current school grade';
            } else if (course.is16Plus && student.educationValue === 'Other' && !student.educationOther.trim()) {
              e[`${prefix}educationOther`] = 'Please specify your education level';
            }
          }
        }
      });
    } else {
      // Adult pathway
      if (!adultInfo.educationLevel) {
        e.adultEducationLevel = 'Please select your current level of education';
      } else if (adultInfo.educationLevel === 'Other' && !adultInfo.educationOther.trim()) {
        e.adultEducationOther = 'Please specify your level of education';
      }
      if (!adultInfo.courseId) {
        e.adultCourseId = 'Please select a course';
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Step 3 Validation (Payment & Agreement)
  const validateStep3 = (): boolean => {
    const e: Record<string, string> = {};
    if (!paymentMethod) e.paymentMethod = 'Please select a preferred payment method';
    if (paymentMethod === 'Other' && !paymentMethodOther.trim()) {
      e.paymentMethodOther = 'Please specify your payment method';
    }
    if (!confirmationAgreed) {
      e.confirmationAgreed = 'You must confirm and agree to proceed';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Add & Remove Student Helpers for Path A
  const handleAddStudent = () => {
    const newId = (students.length + 1).toString();
    const updated = [...students, emptyStudent(newId)];
    setStudents(updated);
    setCurrentStudentTab(updated.length - 1);
    setAddAnotherRadio('yes');
    setErrors({});
  };

  const handleRemoveStudent = (indexToRemove: number) => {
    if (students.length <= 1) return;
    const updated = students.filter((_, idx) => idx !== indexToRemove);
    setStudents(updated);
    setCurrentStudentTab(Math.max(0, indexToRemove - 1));
  };

  const updateStudentField = (
    index: number,
    field: keyof StudentEntry,
    value: string
  ) => {
    setStudents((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  // Final Form Submission
  const handleSubmit = async () => {
    if (!validateStep1()) {
      goToStep(1);
      return;
    }
    if (!validateStep2()) {
      goToStep(2);
      return;
    }
    if (!validateStep3()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      let payloadStudents: any[] = [];
      let registrantName = '';
      let registrantEmail = '';
      let registrantPhone = '';

      if (pathway === 'parent') {
        registrantName = parentInfo.fullName;
        registrantEmail = parentInfo.email;
        registrantPhone = parentInfo.phone;

        payloadStudents = students.map((s) => {
          const course = getCourseById(s.courseId);
          const assignedSession = course ? getAssignedSession(course, s.gender) : undefined;
          return {
            fullName: s.fullName,
            dateOfBirth: s.dateOfBirth,
            gender: s.gender,
            courses: course ? [course.name] : [],
            courseId: s.courseId,
            courseName: course?.name,
            assignedSession,
            educationType: course?.is16Plus ? 'level' : 'grade',
            educationValue: s.educationValue,
            educationOther: s.educationOther,
          };
        });
      } else {
        registrantName = adultInfo.fullName;
        registrantEmail = adultInfo.email;
        registrantPhone = adultInfo.phone;

        const course = getCourseById(adultInfo.courseId);
        const assignedSession = course ? getAssignedSession(course, adultInfo.gender) : undefined;

        payloadStudents = [
          {
            fullName: adultInfo.fullName,
            dateOfBirth: adultInfo.dateOfBirth,
            gender: adultInfo.gender,
            courses: course ? [course.name] : ['Foundation Arabic Course for Non-Arabic Speakers – Ages 16+'],
            courseId: adultInfo.courseId,
            courseName: course?.name || 'Foundation Arabic Course for Non-Arabic Speakers – Ages 16+',
            assignedSession,
            educationType: 'level',
            educationValue: adultInfo.educationLevel,
            educationOther: adultInfo.educationOther,
          },
        ];
      }

      const res = await fetch('/api/send-email/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'registration',
          registrationPathway: pathway,
          guardianName: registrantName,
          email: registrantEmail,
          phone: registrantPhone,
          relationship: pathway === 'parent' ? parentInfo.relationship : 'Does not apply',
          relationshipOther: pathway === 'parent' ? parentInfo.relationshipOther : undefined,
          preferredLanguage: pathway === 'parent' ? parentInfo.preferredLanguage : adultInfo.preferredLanguage,
          paymentMethod,
          paymentMethodOther: paymentMethod === 'Other' ? paymentMethodOther : undefined,
          confirmationAgreed: true,
          students: payloadStudents,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error || 'Something went wrong. Please try again.');
        setIsSubmitting(false);
        return;
      }

      goToStep(4);
    } catch {
      setSubmitError('Network error. Please check your internet connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <main className="flex-1" dir={isRTL ? 'rtl' : 'ltr'}>
        <section className="bg-tint">
          <div className="mx-auto w-full max-w-3xl px-5 pb-10 pt-12 sm:pb-14 sm:pt-16">
            <h1 className="display">{t.heroTitle}</h1>
            <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-body">{t.heroSubtitle}</p>
          </div>
        </section>

        {/* Multi-Step Registration Form Container */}
        <section>
          <div className="mx-auto w-full max-w-3xl px-5 pb-24 pt-10">
            <div
              ref={formCardRef}
              className="scroll-mt-28"
            >
              {/* Where you are: four steps, named */}
              <ol className="grid grid-cols-4 gap-2">
                {stepsList.map((step) => (
                  <li key={step.number} aria-current={currentStep === step.number ? 'step' : undefined} className={`border-t-4 pt-2 leading-snug ${currentStep >= step.number ? 'border-primary' : 'border-line'} ${currentStep === step.number ? 'font-medium text-ink' : 'text-muted'}`}>
                    <span className="max-sm:sr-only">{step.number}. {step.label}</span>
                  </li>
                ))}
              </ol>
              <p aria-hidden className="font-medium text-ink sm:hidden">{currentStep}/{stepsList.length} {stepsList[currentStep - 1].label}</p>
              <div className="h-10 sm:h-12" />

              <AnimatePresence mode="wait" custom={direction}>
                {/* ═══════════════ STEP 1: REGISTRATION TYPE & CONTACT ═══════════════ */}
                {currentStep === 1 && (
                  <motion.div
                    key="step1"
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                  >
                    {/* SECTION 1 – REGISTRATION TYPE */}
                    <div className="mb-8 pb-6 border-b border-line">
                      <div className="mb-4">
                        <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink">
                          {t.section1Title}
                        </h2>
                        <p className="text-body text-[0.95rem] mt-1">{t.whoAreYouRegistering} <span className="text-primary">*</span></p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <RadioOption
                          name="pathway"
                          value="parent"
                          checked={pathway === 'parent'}
                          onChange={() => {
                            setPathway('parent');
                            setErrors({});
                          }}
                          label={t.childUnder18}
                          description={t.childUnder18Desc}
                        />
                        <RadioOption
                          name="pathway"
                          value="adult"
                          checked={pathway === 'adult'}
                          onChange={() => {
                            setPathway('adult');
                            setErrors({});
                          }}
                          label={t.adultSelf}
                          description={t.adultSelfDesc}
                        />
                      </div>
                    </div>

                    {/* PATH A: SECTION 2A – PARENT / GUARDIAN INFORMATION */}
                    {pathway === 'parent' && (
                      <motion.div
                        key="path-a-parent-fields"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-5"
                      >
                        <div className="mb-2">
                          <h3 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink">
                            {t.parentSectionTitle}
                          </h3>
                          <p className="text-muted text-base mt-0.5">
                            {t.parentSectionDesc}
                          </p>
                        </div>

                        {/* Parent/Guardian Full Name */}
                        <InputField
                          label={t.parentFullName}
                          name="parentFullName"
                          value={parentInfo.fullName}
                          onChange={(e) => setParentInfo({ ...parentInfo, fullName: e.target.value })}
                                                    required
                          error={errors.parentFullName}
                        />

                        {/* Relationship to Student */}
                        <div>
                          <p className="mb-2 font-medium text-ink">{t.relationshipLabel} <span aria-hidden className="text-primary">*</span></p>
                          <div role="radiogroup" aria-label={t.relationshipLabel} className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {[
                              { key: 'Mother', label: t.mother },
                              { key: 'Father', label: t.father },
                              { key: 'Legal Guardian', label: t.legalGuardian },
                              { key: 'Other', label: t.other },
                            ].map((item) => (
                              <RadioOption
                                key={item.key}
                                name="relationship"
                                value={item.key}
                                checked={parentInfo.relationship === item.key}
                                onChange={() =>
                                  setParentInfo({
                                    ...parentInfo,
                                    relationship: item.key,
                                    relationshipOther: item.key === 'Other' ? parentInfo.relationshipOther : '',
                                  })
                                }
                                label={item.label}
                              />
                            ))}
                          </div>
                          {errors.relationship && (
                            <p className="field-error">{tr(errors.relationship)}</p>
                          )}
                          {parentInfo.relationship === 'Other' && (
                            <div className="mt-3">
                              <InputField
                                label={t.pleaseSpecify}
                                name="relationshipOther"
                                value={parentInfo.relationshipOther}
                                onChange={(e) =>
                                  setParentInfo({ ...parentInfo, relationshipOther: e.target.value })
                                }
                                placeholder="e.g. Grandparent, Aunt, Brother"
                                required
                                error={errors.relationshipOther}
                              />
                            </div>
                          )}
                        </div>

                        {/* Contact details */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <InputField
                            label={t.emailLabel}
                            name="email"
                            type="email"
                            value={parentInfo.email}
                            onChange={(e) => setParentInfo({ ...parentInfo, email: e.target.value })}
                            placeholder="parent@example.com"
                            required
                            error={errors.email}
                          />

                          <InputField
                            label={t.phoneLabel}
                            name="phone"
                            type="tel"
                            value={parentInfo.phone}
                            onChange={(e) => setParentInfo({ ...parentInfo, phone: e.target.value })}
                            placeholder="+1 (514) 000-0000"
                            required
                            error={errors.phone}
                            dir="ltr"
                          />
                        </div>

                        {/* Preferred Language */}
                        <div>
                          <p className="mb-2 font-medium text-ink">{t.preferredLanguageLabel} <span aria-hidden className="text-primary">*</span></p>
                          <div role="radiogroup" aria-label={t.preferredLanguageLabel} className="grid gap-2.5 min-[30rem]:grid-cols-3">
                            {COMMUNICATION_LANGUAGES.map((lang) => (
                              <RadioOption
                                key={lang}
                                name="preferredLanguage"
                                value={lang}
                                checked={parentInfo.preferredLanguage === lang}
                                onChange={() => setParentInfo({ ...parentInfo, preferredLanguage: lang })}
                                label={lang === 'English' ? 'English' : lang === 'French' ? 'Français' : 'العربية'}
                              />
                            ))}
                          </div>
                          {errors.preferredLanguage && (
                            <p className="field-error">{tr(errors.preferredLanguage)}</p>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* PATH B: SECTION 2B – ADULT SELF-REGISTRATION */}
                    {pathway === 'adult' && (
                      <motion.div
                        key="path-b-adult-fields"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-5"
                      >
                        <div className="mb-2">
                          <h3 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink">
                            {t.adultSectionTitle}
                          </h3>
                          <p className="text-muted text-base mt-0.5">
                            {t.adultSectionDesc}
                          </p>
                        </div>

                        {/* Full Name */}
                        <InputField
                          label={t.fullNameLabel}
                          name="adultFullName"
                          value={adultInfo.fullName}
                          onChange={(e) => setAdultInfo({ ...adultInfo, fullName: e.target.value })}
                                                    required
                          error={errors.adultFullName}
                        />

                        {/* Date of Birth & 18+ Age Validation */}
                        <div>
                          <InputField
                            label={t.dobLabel}
                            name="adultDob"
                            type="date"
                            value={adultInfo.dateOfBirth}
                            onChange={(e) => {
                              const val = e.target.value;
                              setAdultInfo({ ...adultInfo, dateOfBirth: val });
                              const calculated = calculateAge(val);
                              if (calculated !== null && calculated < 18) {
                                setErrors((prev) => ({ ...prev, adultDob: t.adultUnder18Error }));
                              } else {
                                setErrors((prev) => {
                                  const next = { ...prev };
                                  delete next.adultDob;
                                  return next;
                                });
                              }
                            }}
                            required
                            error={errors.adultDob}
                            helperText={
                              adultAge !== null
                                ? `${adultAge} ${t.ageYearsOld}`
                                : 'You must be 18 or older to register yourself.'
                            }
                          />

                          {/* Mandatory 18+ Warning Banner if under 18 */}
                          {isAdultUnder18 && (
                            <button type="button" onClick={() => setPathway('parent')} className="btn btn-ink mt-3">
                              {tr('Register as a parent or guardian')}
                            </button>
                          )}
                        </div>

                        {/* Gender */}
                        <div>
                          <p className="mb-2 font-medium text-ink">{t.genderLabel} <span aria-hidden className="text-primary">*</span></p>
                          <div role="radiogroup" aria-label={t.genderLabel} className="grid grid-cols-2 gap-3">
                            <RadioOption
                              name="adultGender"
                              value="Female"
                              checked={adultInfo.gender === 'Female'}
                              onChange={() => setAdultInfo({ ...adultInfo, gender: 'Female' })}
                              label={t.female}
                              description={tr('Thursday')}
                            />
                            <RadioOption
                              name="adultGender"
                              value="Male"
                              checked={adultInfo.gender === 'Male'}
                              onChange={() => setAdultInfo({ ...adultInfo, gender: 'Male' })}
                              label={t.male}
                              description={tr('Sunday')}
                            />
                          </div>
                          {errors.adultGender && (
                            <p className="field-error">{tr(errors.adultGender)}</p>
                          )}
                        </div>

                        {/* Email & Phone */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <InputField
                            label={t.emailLabel}
                            name="adultEmail"
                            type="email"
                            value={adultInfo.email}
                            onChange={(e) => setAdultInfo({ ...adultInfo, email: e.target.value })}
                            placeholder="you@example.com"
                            required
                            error={errors.adultEmail}
                          />

                          <InputField
                            label={t.phoneLabel}
                            name="adultPhone"
                            type="tel"
                            value={adultInfo.phone}
                            onChange={(e) => setAdultInfo({ ...adultInfo, phone: e.target.value })}
                            placeholder="+1 (514) 000-0000"
                            required
                            error={errors.adultPhone}
                            dir="ltr"
                          />
                        </div>

                        {/* Preferred Language */}
                        <div>
                          <p className="mb-2 font-medium text-ink">{t.preferredLanguageLabel} <span aria-hidden className="text-primary">*</span></p>
                          <div role="radiogroup" aria-label={t.preferredLanguageLabel} className="grid gap-2.5 min-[30rem]:grid-cols-3">
                            {COMMUNICATION_LANGUAGES.map((lang) => (
                              <RadioOption
                                key={lang}
                                name="adultPreferredLanguage"
                                value={lang}
                                checked={adultInfo.preferredLanguage === lang}
                                onChange={() => setAdultInfo({ ...adultInfo, preferredLanguage: lang })}
                                label={lang === 'English' ? 'English' : lang === 'French' ? 'Français' : 'العربية'}
                              />
                            ))}
                          </div>
                          {errors.adultPreferredLanguage && (
                            <p className="field-error">{tr(errors.adultPreferredLanguage)}</p>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* Step 1 Next Button */}
                    <div className="mt-8 pt-4 border-t border-line flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (validateStep1()) goToStep(2);
                        }}
                        disabled={isAdultUnder18}
                        className="btn btn-ink gap-2 max-sm:w-full disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {t.nextBtn}
                        <svg className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ═══════════════ STEP 2: COURSE SELECTION & EDUCATION ═══════════════ */}
                {currentStep === 2 && (
                  <motion.div
                    key="step2"
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                  >
                    {/* PATH A: Parent / Guardian Student(s) & Courses */}
                    {pathway === 'parent' ? (
                      <div className="space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                          <div>
                            <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink">
                              {tr('Student and course')}
                            </h2>
                          </div>

                          {/* Student Tabs if multiple */}
                          {students.length > 1 && (
                            <div className="flex flex-wrap gap-1.5 bg-tint p-1 rounded-xl">
                              {students.map((st, idx) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => setCurrentStudentTab(idx)}
                                  className={`px-3 py-1.5 rounded-xl text-[0.95rem] font-medium transition-all cursor-pointer ${
                                    currentStudentTab === idx
                                      ? 'bg-sheet text-primary'
                                      : 'text-body hover:text-ink'
                                  }`}
                                >
                                  {st.fullName ? st.fullName.split(' ')[0] : `${t.studentNumber} ${idx + 1}`}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Active Student Card */}
                        {students.map((student, sIdx) => {
                          if (sIdx !== currentStudentTab && students.length > 1) return null;

                          const studentAge = calculateAge(student.dateOfBirth);
                          const prefix = `student_${sIdx}_`;
                          const selectedCourse = getCourseById(student.courseId);

                          return (
                            <div key={student.id} className="space-y-6">
                              <div className="flex items-center justify-between">
                                <h3 className="font-medium text-body text-base sm:text-lg flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-full bg-tint text-primary text-[0.95rem] flex items-center justify-center font-medium">
                                    {sIdx + 1}
                                  </span>
                                  {student.fullName ? student.fullName : `${t.studentNumber} ${sIdx + 1}`}
                                </h3>
                                {students.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveStudent(sIdx)}
                                    className="min-h-11 cursor-pointer px-2 text-danger underline underline-offset-4"
                                  >
                                    {t.removeStudentBtn}
                                  </button>
                                )}
                              </div>

                              {/* Student Name */}
                              <InputField
                                label="Student's Full Name"
                                name={`${prefix}fullName`}
                                value={student.fullName}
                                onChange={(e) => updateStudentField(sIdx, 'fullName', e.target.value)}
                                                                required
                                error={errors[`${prefix}fullName`]}
                              />

                              {/* Student DOB and Gender */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <InputField
                                  label={t.dobLabel}
                                  name={`${prefix}dateOfBirth`}
                                  type="date"
                                  value={student.dateOfBirth}
                                  onChange={(e) => updateStudentField(sIdx, 'dateOfBirth', e.target.value)}
                                  required
                                  error={errors[`${prefix}dateOfBirth`]}
                                  helperText={
                                    studentAge !== null
                                      ? `${studentAge} ${t.ageYearsOld}`
                                      : 'We use it to show the courses for that age.'
                                  }
                                />

                                <div>
                                  <p className="mb-2 font-medium text-ink">{t.genderLabel} <span aria-hidden className="text-primary">*</span></p>
                                  <div role="radiogroup" aria-label={t.genderLabel} className="grid grid-cols-2 gap-2.5">
                                    <RadioOption
                                      name={`${prefix}gender`}
                                      value="Female"
                                      checked={student.gender === 'Female'}
                                      onChange={() => updateStudentField(sIdx, 'gender', 'Female')}
                                      label={t.female}
                                    />
                                    <RadioOption
                                      name={`${prefix}gender`}
                                      value="Male"
                                      checked={student.gender === 'Male'}
                                      onChange={() => updateStudentField(sIdx, 'gender', 'Male')}
                                      label={t.male}
                                    />
                                  </div>
                                  {errors[`${prefix}gender`] && (
                                    <p className="field-error">{tr(errors[`${prefix}gender`])}</p>
                                  )}
                                </div>
                              </div>

                              {/* SECTION 4A – COURSE SELECTION */}
                              <div className="pt-2">
                                <p className="mb-2 font-medium text-ink">{t.selectCourseTitle} <span aria-hidden className="text-primary">*</span></p>
                                <p className="text-[0.95rem] text-muted mb-3">{t.selectCourseSubtitle}</p>

                                <div role="radiogroup" aria-label={t.selectCourseTitle} className="space-y-2.5">
                                  {[...FALL_2026_COURSES.filter((c) => c.isActive && c.isChildEligible)]
                                    .sort((a, b) => {
                                      const fits = (c: CourseDefinition) => Number(checkCourseEligibility(c, { age: studentAge, gender: student.gender, pathway: 'parent' }).eligible);
                                      return fits(b) - fits(a);
                                    })
                                    .map((course) => {
                                    const elig = checkCourseEligibility(course, {
                                      age: studentAge,
                                      gender: student.gender,
                                      pathway: 'parent',
                                    });
                                    const isSelected = student.courseId === course.id;
                                    const assignedSession = getAssignedSession(course, student.gender);

                                    return (
                                      <div
                                        key={course.id}
                                        onClick={() => {
                                          if (elig.eligible) {
                                            updateStudentField(sIdx, 'courseId', course.id);
                                            // Reset education value when changing course category
                                            updateStudentField(sIdx, 'educationValue', '');
                                            updateStudentField(sIdx, 'educationOther', '');
                                          }
                                        }}
                                        className={`p-3.5 sm:p-4 rounded-xl border transition-colors cursor-pointer ${
                                          isSelected
                                            ? 'border-primary bg-tint'
                                            : elig.eligible
                                            ? 'border-line bg-sheet hover:border-primary'
                                            : 'border-line bg-sheet opacity-60 cursor-not-allowed'
                                        }`}
                                      >
                                        <div className="flex items-start justify-between gap-3">
                                          <div className="flex items-start gap-3 min-w-0">
                                            <input
                                              type="radio"
                                              name={`${prefix}courseId`}
                                              value={course.id}
                                              checked={isSelected}
                                              disabled={!elig.eligible}
                                              onChange={() => {
                                                if (elig.eligible) {
                                                  updateStudentField(sIdx, 'courseId', course.id);
                                                  updateStudentField(sIdx, 'educationValue', '');
                                                }
                                              }}
                                              className="w-4 h-4 mt-1 accent-primary shrink-0"
                                            />
                                            <div className="min-w-0">
                                              <p className="font-medium text-ink text-[0.95rem] leading-snug">
                                                {uiLang === 'ar' && course.nameAr
                                                  ? course.nameAr
                                                  : uiLang === 'fr' && course.nameFr
                                                  ? course.nameFr
                                                  : course.name}
                                              </p>
                                              {course.description && (
                                                <p className="text-[0.95rem] text-muted mt-0.5">{uiLang === 'ar' && course.descriptionAr ? course.descriptionAr : uiLang === 'fr' && course.descriptionFr ? course.descriptionFr : course.description}</p>
                                              )}
                                              {assignedSession && <p className="mt-1.5 font-medium text-primary">{tr(assignedSession)}</p>}
                                            </div>
                                          </div>

                                        </div>

                                        {!elig.eligible && elig.reason && (
                                          <p className="mt-2 ps-7 text-[0.95rem] text-body">
                                            {tr(elig.reason)}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                                {errors[`${prefix}courseId`] && (
                                  <p className="field-error">{tr(errors[`${prefix}courseId`])}</p>
                                )}
                              </div>

                              {/* CONDITIONAL EDUCATION FIELD */}
                              {selectedCourse && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  transition={{ duration: 0.2 }}
                                  className="pt-2"
                                >
                                  {selectedCourse.is16Plus ? (
                                    <div>
                                      <SelectField
                                        label={t.educationLevelLabel}
                                        value={student.educationValue}
                                        onChange={(val) => {
                                          updateStudentField(sIdx, 'educationValue', val);
                                          if (val !== 'Other') updateStudentField(sIdx, 'educationOther', '');
                                        }}
                                        options={EDUCATION_LEVELS}
                                        placeholder={t.selectOption}
                                        required
                                        error={errors[`${prefix}educationValue`]}
                                      />
                                      {student.educationValue === 'Other' && (
                                        <div className="mt-3">
                                          <InputField
                                            label={t.pleaseSpecify}
                                            name={`${prefix}educationOther`}
                                            value={student.educationOther}
                                            onChange={(e) =>
                                              updateStudentField(sIdx, 'educationOther', e.target.value)
                                            }
                                            placeholder="e.g. Vocational Diploma, Certificate"
                                            required
                                            error={errors[`${prefix}educationOther`]}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <SelectField
                                      label={t.schoolGradeLabel}
                                      value={student.educationValue}
                                      onChange={(val) => updateStudentField(sIdx, 'educationValue', val)}
                                      options={SCHOOL_GRADES}
                                      placeholder={t.selectOption}
                                      required
                                      error={errors[`${prefix}educationValue`]}
                                    />
                                  )}
                                </motion.div>
                              )}
                            </div>
                          );
                        })}

                        {/* SECTION 5A – ADD ANOTHER STUDENT */}
                        <div className="pt-6 border-t border-line">
                          <p className="mb-2 font-medium text-ink">{t.addAnotherTitle}</p>
                          <div role="radiogroup" aria-label={t.addAnotherTitle} className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={handleAddStudent}
                              className="btn btn-line"
                            >
                              {t.addAnotherStudentBtn}
                            </button>
                            <span className="text-[0.95rem] text-muted">
                              {tr('You can register all your children at once.')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* PATH B: Adult Education & Course Selection */
                      <div className="space-y-6">
                        <div className="border-b border-line pb-4">
                          <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink">
                            {tr('Your studies and your course')}
                          </h2>
                        </div>

                        {/* SECTION 3B – EDUCATION */}
                        <div>
                          <SelectField
                            label={t.educationLevelLabel}
                            value={adultInfo.educationLevel}
                            onChange={(val) => {
                              setAdultInfo({
                                ...adultInfo,
                                educationLevel: val,
                                educationOther: val === 'Other' ? adultInfo.educationOther : '',
                              });
                            }}
                            options={EDUCATION_LEVELS}
                            placeholder={t.selectOption}
                            required
                            error={errors.adultEducationLevel}
                          />

                          {adultInfo.educationLevel === 'Other' && (
                            <div className="mt-3">
                              <InputField
                                label={t.pleaseSpecify}
                                name="adultEducationOther"
                                value={adultInfo.educationOther}
                                onChange={(e) => setAdultInfo({ ...adultInfo, educationOther: e.target.value })}
                                placeholder="e.g. Master's in Engineering, Self-employed"
                                required
                                error={errors.adultEducationOther}
                              />
                            </div>
                          )}
                        </div>

                        {/* SECTION 4B – COURSE SELECTION */}
                        <div>
                          <p className="mb-2 font-medium text-ink">{t.selectCourseTitle} <span aria-hidden className="text-primary">*</span></p>
                          <p className="text-[0.95rem] text-muted mb-3">
                            {tr('These courses are open to adults:')}
                          </p>

                          <div role="radiogroup" aria-label={t.selectCourseTitle} className="space-y-2.5">
                            {FALL_2026_COURSES.filter((c) => c.isActive && c.isAdultEligible).map((course) => {
                              const isSelected = adultInfo.courseId === course.id;
                              const assignedSession = getAssignedSession(course, adultInfo.gender);

                              return (
                                <div
                                  key={course.id}
                                  onClick={() => setAdultInfo({ ...adultInfo, courseId: course.id })}
                                  className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'border-primary bg-tint'
                                      : 'border-line bg-sheet hover:border-primary'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3 min-w-0">
                                      <input
                                        type="radio"
                                        name="adultCourseId"
                                        value={course.id}
                                        checked={isSelected}
                                        onChange={() => setAdultInfo({ ...adultInfo, courseId: course.id })}
                                        className="w-4 h-4 mt-1 accent-primary shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-medium text-ink text-[0.95rem] leading-snug">
                                          {uiLang === 'ar' && course.nameAr
                                            ? course.nameAr
                                            : uiLang === 'fr' && course.nameFr
                                            ? course.nameFr
                                            : course.name}
                                        </p>
                                        <p className="text-[0.95rem] text-muted mt-0.5">{uiLang === 'ar' && course.descriptionAr ? course.descriptionAr : uiLang === 'fr' && course.descriptionFr ? course.descriptionFr : course.description}</p>

                                        {assignedSession && <p className="mt-1.5 font-medium text-primary">{tr(assignedSession)}</p>}
                                      </div>
                                    </div>

                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {errors.adultCourseId && (
                            <p className="field-error">{tr(errors.adultCourseId)}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Step 2 Navigation Buttons */}
                    <div className="mt-8 pt-4 border-t border-line flex flex-col sm:flex-row justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="btn btn-line gap-2"
                      >
                        <svg className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        {t.backBtn}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (validateStep2()) goToStep(3);
                        }}
                        className="btn btn-ink gap-2 max-sm:w-full disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {t.nextBtn}
                        <svg className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ═══════════════ STEP 3: PAYMENT & CONFIRMATION REVIEW ═══════════════ */}
                {currentStep === 3 && (
                  <motion.div
                    key="step3"
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="space-y-6"
                  >
                    <div className="border-b border-line pb-4">
                      <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink">
                        {t.paymentSectionTitle}
                      </h2>
                      <p className="text-muted text-base mt-0.5">
                        {tr('Check your answers and choose how you prefer to pay.')}
                      </p>
                    </div>

                    {/* SECTION 5 – PAYMENT METHOD */}
                    <div className="bg-tint border border-line rounded-xl p-4 sm:p-5">
                      <p className="mb-2 font-medium text-ink">{t.paymentMethodLabel} <span aria-hidden className="text-primary">*</span></p>
                      <div role="radiogroup" aria-label={t.paymentMethodLabel} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {PAYMENT_METHODS.map((pm) => (
                          <RadioOption
                            key={pm}
                            name="paymentMethod"
                            value={pm}
                            checked={paymentMethod === pm}
                            onChange={() => {
                              setPaymentMethod(pm);
                              if (pm !== 'Other') setPaymentMethodOther('');
                            }}
                            label={pm === 'Cash' ? t.cash : pm === 'e-Transfer' ? t.eTransfer : t.paymentOther}
                          />
                        ))}
                      </div>
                      {errors.paymentMethod && (
                        <p className="field-error">{tr(errors.paymentMethod)}</p>
                      )}

                      {paymentMethod === 'Other' && (
                        <div className="mt-3">
                          <InputField
                            label={t.pleaseSpecify}
                            name="paymentMethodOther"
                            value={paymentMethodOther}
                            onChange={(e) => setPaymentMethodOther(e.target.value)}
                            placeholder="e.g. Cheque, installment plan"
                            required
                            error={errors.paymentMethodOther}
                          />
                        </div>
                      )}
                    </div>

                    {/* SUMMARY REVIEW CARD */}
                    <div className="bg-sheet border border-line rounded-xl p-4 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between border-b border-line pb-3">
                        <h3 className="font-medium text-ink text-[0.95rem] flex items-center gap-2">
                          {tr('Your registration')}
                        </h3>
                      </div>

                      {/* Contact Overview */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-base">
                        <div>
                          <span className="text-muted block">{tr('Name')}</span>
                          <span className="font-medium text-ink">
                            {pathway === 'parent' ? parentInfo.fullName : adultInfo.fullName}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted block">{tr('Email')}</span>
                          <span className="font-medium text-body break-all">
                            {pathway === 'parent' ? parentInfo.email : adultInfo.email}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted block">{tr('Phone')}</span>
                          <span className="font-medium text-body">
                            {pathway === 'parent' ? parentInfo.phone : adultInfo.phone}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted block">{tr('Language')}</span>
                          <span className="font-medium text-body">
                            {tr(pathway === 'parent' ? parentInfo.preferredLanguage : adultInfo.preferredLanguage)}
                          </span>
                        </div>
                      </div>

                      {/* Students Overview */}
                      <div className="border-t border-line pt-3">
                        <span className="text-[0.95rem] font-medium text-body block mb-2">{t.studentSummary}</span>
                        <div className="space-y-2">
                          {pathway === 'parent' ? (
                            students.map((st, i) => {
                              const course = getCourseById(st.courseId);
                              const assignedSession = course ? getAssignedSession(course, st.gender) : undefined;
                              return (
                                <div key={st.id} className="bg-tint rounded-xl p-3 text-[0.95rem] text-body space-y-0.5 border border-line">
                                  <p className="font-medium text-ink text-[0.95rem]">
                                    {st.fullName}, <span dir="ltr">{st.dateOfBirth}</span>
                                  </p>
                                  <p className="text-primary font-medium">
                                    {uiLang === 'ar' ? course?.nameAr : uiLang === 'fr' ? course?.nameFr : course?.name}{assignedSession && <span className="block font-normal text-body">{tr(assignedSession)}</span>}
                                  </p>
                                  <p className="text-muted">
                                    {tr(st.educationValue)}
                                    {st.educationOther ? ` (${st.educationOther})` : ''}
                                  </p>
                                </div>
                              );
                            })
                          ) : (
                            <div className="bg-tint rounded-xl p-3 text-[0.95rem] text-body space-y-0.5 border border-line">
                              <p className="font-medium text-ink text-[0.95rem]">
                                {adultInfo.fullName}, <span dir="ltr">{adultInfo.dateOfBirth}</span>
                              </p>
                              <p className="text-primary font-medium">
                                {uiLang === 'ar' ? getCourseById(adultInfo.courseId)?.nameAr : uiLang === 'fr' ? getCourseById(adultInfo.courseId)?.nameFr : getCourseById(adultInfo.courseId)?.name}<span className="block font-normal text-body">{tr(getAssignedSession(getCourseById(adultInfo.courseId)!, adultInfo.gender) || '')}</span>
                              </p>
                              <p className="text-muted">
                                {tr(adultInfo.educationLevel)}
                                {adultInfo.educationOther ? ` (${adultInfo.educationOther})` : ''}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* SECTION 6 – REGISTRATION CONFIRMATION */}
                    <div className="bg-tint rounded-xl p-4 sm:p-5">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmationAgreed}
                          onChange={(e) => setConfirmationAgreed(e.target.checked)}
                          className="w-5 h-5 mt-0.5 accent-primary shrink-0 cursor-pointer rounded"
                        />
                        <div className="text-base font-medium text-ink leading-snug">
                          {pathway === 'parent' ? t.parentConfirmAgreement : t.adultConfirmAgreement}{' '}
                          <span className="text-primary">*</span>
                        </div>
                      </label>
                      {errors.confirmationAgreed && (
                        <p className="field-error">{tr(errors.confirmationAgreed)}</p>
                      )}
                      {/* a new tab: the answers above are not lost */}
                      <a href="/privacy/" target="_blank" rel="noopener" className="ms-8 mt-1 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 hover:text-ink">{PRIVACY_LINK[language]}</a>
                    </div>

                    {submitError && (
                      <p role="alert" className="field-error">{tr(submitError)}</p>
                    )}

                    {/* Step 3 Navigation Buttons */}
                    <div className="mt-8 pt-4 border-t border-line flex flex-col sm:flex-row justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="btn btn-line gap-2"
                      >
                        <svg className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        {t.backBtn}
                      </button>

                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="btn btn-ink gap-2 max-sm:w-full disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSubmitting ? (
                          <>
                            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            {t.submittingBtn}
                          </>
                        ) : (
                          <>
                            {t.submitBtn}
                            <svg className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ═══════════════ STEP 4: CONFIRMATION (DONE) ═══════════════ */}
                {currentStep === 4 && (
                  <motion.div
                    key="step4"
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                  >
                    <div className="py-6 text-center">
                      <span aria-hidden className="mx-auto mb-6 block size-6 rotate-45 bg-secondary" />

                      <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink mb-2">
                        {t.regReceivedTitle}
                      </h2>
                      <p className="text-body text-[0.95rem] mb-3 max-w-lg mx-auto font-medium leading-relaxed">
                        {t.thankYouMessage}
                      </p>

                      {/* Official Disclaimer Banner as specified */}
                      <div className="my-5 p-4 max-w-xl mx-auto bg-secondary-light text-ink border-s-4 border-secondary text-base text-start">
                        <div className="flex items-start gap-2.5">
                          
                          <p className="leading-relaxed">
                            {t.disclaimerNotice}
                          </p>
                        </div>
                      </div>

                      {/* Prominent Attendee & Student Details Card */}
                      <div className="my-6 max-w-xl mx-auto bg-sheet border border-line rounded-xl p-4 sm:p-6 text-start space-y-4">
                        <div className="flex flex-wrap items-center justify-between border-b border-line pb-3 gap-1">
                          <h3 className="font-medium text-ink text-[0.95rem] flex items-center gap-2">
                            {t.attendeeSummary}
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[0.95rem]">
                          <div>
                            <span className="text-[0.95rem] text-muted block">{tr('Name')}</span>
                            <span className="font-medium text-ink text-[0.95rem]">
                              {pathway === 'parent' ? parentInfo.fullName : adultInfo.fullName}
                            </span>
                          </div>
                          <div>
                            <span className="text-[0.95rem] text-muted block">{tr('Email')}</span>
                            <span className="font-medium text-body break-all text-base">
                              {pathway === 'parent' ? parentInfo.email : adultInfo.email}
                            </span>
                          </div>
                          <div>
                            <span className="text-[0.95rem] text-muted block">{tr('Phone')}</span>
                            <span className="font-medium text-body text-base">
                              {pathway === 'parent' ? parentInfo.phone : adultInfo.phone}
                            </span>
                          </div>
                          <div>
                            <span className="text-[0.95rem] text-muted block">{tr('Payment')}</span>
                            <span className="font-medium text-body text-base">
                              {tr(paymentMethod)}{paymentMethodOther ? ` (${paymentMethodOther})` : ''}
                            </span>
                          </div>
                        </div>

                        {/* Registered Students Details */}
                        <div className="border-t border-line pt-3">
                          <h4 className="font-medium text-ink text-base mb-2.5 flex items-center gap-1.5">
                            {t.studentSummary}
                          </h4>
                          <div className="space-y-3">
                            {pathway === 'parent' ? (
                              students.map((st, idx) => {
                                const course = getCourseById(st.courseId);
                                const assignedSession = course ? getAssignedSession(course, st.gender) : undefined;
                                return (
                                  <div key={idx} className="bg-tint rounded-xl p-3 sm:p-3.5 border border-line text-[0.95rem] space-y-1">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <span className="font-medium text-ink text-[0.95rem]">{st.fullName}</span>
                                      <span dir="ltr">{st.dateOfBirth}</span>
                                    </div>
                                    <p className="text-primary font-medium">
                                      {uiLang === 'ar' ? course?.nameAr : uiLang === 'fr' ? course?.nameFr : course?.name}{assignedSession && <span className="block font-normal text-body">{tr(assignedSession)}</span>}
                                    </p>
                                    <p className="text-body">
                                      {tr(st.educationValue)}{st.educationOther ? ` (${st.educationOther})` : ''}
                                    </p>
                                  </div>
                                );
                              })
                            ) : (
                              <div className="bg-tint rounded-xl p-3 sm:p-3.5 border border-line text-[0.95rem] space-y-1">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="font-medium text-ink text-[0.95rem]">{adultInfo.fullName}</span>
                                  <span dir="ltr">{adultInfo.dateOfBirth}</span>
                                </div>
                                <p className="text-primary font-medium">
                                  {uiLang === 'ar' ? getCourseById(adultInfo.courseId)?.nameAr : uiLang === 'fr' ? getCourseById(adultInfo.courseId)?.nameFr : getCourseById(adultInfo.courseId)?.name}<span className="block font-normal text-body">{tr(getAssignedSession(getCourseById(adultInfo.courseId)!, adultInfo.gender) || '')}</span>
                                </p>
                                <p className="text-body">
                                  {tr(adultInfo.educationLevel)}{adultInfo.educationOther ? ` (${adultInfo.educationOther})` : ''}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>


                      </div>

                      {/* Action Links */}
                      <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
                        <TransitionLink
                          href="/"
                          className="btn btn-ink"
                        >
                          {tr('Back to the home page')}
                        </TransitionLink>
                        <TransitionLink
                          href="/programs"
                          className="btn btn-line gap-2"
                        >
                          {tr('See the programs')}
                        </TransitionLink>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
