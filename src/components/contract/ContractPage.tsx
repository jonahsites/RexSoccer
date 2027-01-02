import React, { useMemo, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Mail,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  WAIVER_PARAGRAPHS,
  WAIVER_RECIPIENT_EMAIL,
  WAIVER_SUBTITLE,
  WAIVER_TITLE,
  WAIVER_VERSION,
  calculateAgeFromDob,
  formatPhoneNumber,
} from '../../data/waiverContent';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { downloadContractPdf } from '../../utils/generateContractPdf';
import { SignaturePad } from './SignaturePad';
import { Footer } from '../builder/Footer';

interface ContractPageProps {
  onBackHome: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateContractRef(): string {
  const part = Math.random().toString(36).slice(2, 7).toUpperCase();
  const year = new Date().getFullYear();
  return `REX-${year}-${part}`;
}

interface SubmittedReceipt {
  contractRef: string;
  docId: string;
  emailed: boolean;
  emailReason?: string;
  participantName: string;
  dateOfBirth: string;
  isMinor: boolean;
  parentName: string;
  parentPhone: string;
  emergencyName: string;
  emergencyPhone: string;
  participantSignature: string;
  parentSignature: string;
  signingDate: string;
}

export const ContractPage: React.FC<ContractPageProps> = ({ onBackHome }) => {
  const { siteConfig } = useSiteContent();
  const logoUrl = siteConfig.content.navbar.logo;

  const [participantFirstName, setParticipantFirstName] = useState('');
  const [participantLastName, setParticipantLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  const [parentFirstName, setParentFirstName] = useState('');
  const [parentLastName, setParentLastName] = useState('');
  const [parentPhone, setParentPhone] = useState('');

  const [emergencyFirstName, setEmergencyFirstName] = useState('');
  const [emergencyLastName, setEmergencyLastName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  const [participantSignature, setParticipantSignature] = useState('');
  const [parentSignature, setParentSignature] = useState('');
  const [signingDate, setSigningDate] = useState<string>(getTodayIso);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);

  const age = useMemo(
    () => calculateAgeFromDob(dateOfBirth, signingDate),
    [dateOfBirth, signingDate]
  );
  const isMinor = age !== null ? age < 18 : false;

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    const pFirst = participantFirstName.trim();
    const pLast = participantLastName.trim();
    const gFirst = parentFirstName.trim();
    const gLast = parentLastName.trim();
    const eFirst = emergencyFirstName.trim();
    const eLast = emergencyLastName.trim();

    if (!pFirst) next.participantFirstName = 'First name is required.';
    if (!pLast) next.participantLastName = 'Last name is required.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      next.dateOfBirth = 'Please enter a valid date of birth.';
    }

    const parentPhoneDigits = parentPhone.replace(/\D/g, '');
    if (isMinor) {
      if (!gFirst) next.parentFirstName = 'Parent/guardian first name is required for participants under 18.';
      if (!gLast) next.parentLastName = 'Parent/guardian last name is required for participants under 18.';
      if (parentPhoneDigits.length < 10) {
        next.parentPhone = 'Please enter a valid 10-digit parent/guardian phone number.';
      }
      if (!parentSignature) {
        next.parentSignature = 'Parent/guardian signature is required for participants under 18.';
      }
    } else if (parentPhoneDigits.length > 0 && parentPhoneDigits.length < 10) {
      next.parentPhone = 'Please enter a valid 10-digit phone number.';
    }

    if (!eFirst) next.emergencyFirstName = 'Emergency contact first name is required.';
    if (!eLast) next.emergencyLastName = 'Emergency contact last name is required.';
    if (emergencyPhone.replace(/\D/g, '').length < 10) {
      next.emergencyPhone = 'Please enter a valid 10-digit phone number.';
    }

    if (!isMinor && !participantSignature && !parentSignature) {
      next.participantSignature = 'Please sign above to complete the waiver.';
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(signingDate)) {
      next.signingDate = 'Please select a valid signing date.';
    }

    if (!agreedToTerms) {
      next.agreedToTerms = 'Please confirm that you have read and agree to the waiver terms.';
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      const firstKey = Object.keys(validationErrors)[0];
      const target = document.querySelector(`[data-field="${firstKey}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setIsSubmitting(true);
    const contractRef = generateContractRef();

    const firestorePayload = {
      contractRef,
      waiverVersion: WAIVER_VERSION,
      participantFirstName: participantFirstName.trim().slice(0, 100),
      participantLastName: participantLastName.trim().slice(0, 100),
      dateOfBirth,
      isMinor,
      parentFirstName: parentFirstName.trim().slice(0, 100),
      parentLastName: parentLastName.trim().slice(0, 100),
      parentPhone: parentPhone.trim().slice(0, 32),
      emergencyFirstName: emergencyFirstName.trim().slice(0, 100),
      emergencyLastName: emergencyLastName.trim().slice(0, 100),
      emergencyPhone: emergencyPhone.trim().slice(0, 32),
      participantSignature: participantSignature || '',
      parentSignature: parentSignature || '',
      signingDate,
      agreedToTerms: true,
      createdAt: serverTimestamp(),
    };

    try {
      const docRef = await addDoc(collection(db, 'signed_contracts'), firestorePayload);

      // Attempt automatic email delivery to info.rexsoccer@gmail.com
      let emailed = false;
      let emailReason: string | undefined;
      try {
        const emailRes = await fetch('/api/contracts/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contractRef,
            waiverVersion: WAIVER_VERSION,
            participantFirstName: firestorePayload.participantFirstName,
            participantLastName: firestorePayload.participantLastName,
            dateOfBirth: firestorePayload.dateOfBirth,
            isMinor: firestorePayload.isMinor,
            parentFirstName: firestorePayload.parentFirstName,
            parentLastName: firestorePayload.parentLastName,
            parentPhone: firestorePayload.parentPhone,
            emergencyFirstName: firestorePayload.emergencyFirstName,
            emergencyLastName: firestorePayload.emergencyLastName,
            emergencyPhone: firestorePayload.emergencyPhone,
            participantSignature: firestorePayload.participantSignature,
            parentSignature: firestorePayload.parentSignature,
            signingDate: firestorePayload.signingDate,
            agreedToTerms: true,
          }),
        });
        if (emailRes.ok) {
          const result = (await emailRes.json()) as { emailed?: boolean; reason?: string };
          emailed = Boolean(result.emailed);
          emailReason = result.reason;
        }
      } catch {
        emailReason = 'email_request_failed';
      }

      const nextReceipt: SubmittedReceipt = {
        contractRef,
        docId: docRef.id,
        emailed,
        emailReason,
        participantName: `${firestorePayload.participantFirstName} ${firestorePayload.participantLastName}`,
        dateOfBirth: firestorePayload.dateOfBirth,
        isMinor: firestorePayload.isMinor,
        parentName: `${firestorePayload.parentFirstName} ${firestorePayload.parentLastName}`.trim(),
        parentPhone: firestorePayload.parentPhone,
        emergencyName: `${firestorePayload.emergencyFirstName} ${firestorePayload.emergencyLastName}`,
        emergencyPhone: firestorePayload.emergencyPhone,
        participantSignature: firestorePayload.participantSignature,
        parentSignature: firestorePayload.parentSignature,
        signingDate: firestorePayload.signingDate,
      };

      setReceipt(nextReceipt);

      // Automatically download a formatted PDF copy of the signed waiver
      try {
        downloadContractPdf({
          contractRef: nextReceipt.contractRef,
          waiverVersion: WAIVER_VERSION,
          participantName: nextReceipt.participantName,
          dateOfBirth: nextReceipt.dateOfBirth,
          isMinor: nextReceipt.isMinor,
          parentName: nextReceipt.parentName,
          parentPhone: nextReceipt.parentPhone,
          emergencyName: nextReceipt.emergencyName,
          emergencyPhone: nextReceipt.emergencyPhone,
          participantSignature: nextReceipt.participantSignature,
          parentSignature: nextReceipt.parentSignature,
          signingDate: nextReceipt.signingDate,
        });
      } catch {
        // Confirmation screen still provides manual Download PDF & Print buttons
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        'We could not submit your waiver right now. Please check your connection and try again.'
      );
      try {
        handleFirestoreError(err, OperationType.CREATE, 'signed_contracts');
      } catch {
        // Logged by handleFirestoreError; friendly message already displayed
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const buildPlainTextCopy = (r: SubmittedReceipt): string => {
    return [
      WAIVER_TITLE,
      `Reference ID: ${r.contractRef}`,
      `Waiver Version: ${WAIVER_VERSION}`,
      `Signing Date: ${r.signingDate}`,
      '',
      'PARTICIPANT INFORMATION',
      `Name: ${r.participantName}`,
      `Date of Birth: ${r.dateOfBirth}${r.isMinor ? ' (Under 18)' : ''}`,
      '',
      'PARENT/GUARDIAN & EMERGENCY CONTACT',
      `Parent/Guardian Name: ${r.parentName || 'N/A'}`,
      `Parent/Guardian Phone: ${r.parentPhone || 'N/A'}`,
      `Emergency Contact Name: ${r.emergencyName}`,
      `Emergency Contact Phone: ${r.emergencyPhone}`,
      '',
      `Participant Signature Recorded: ${r.participantSignature ? 'Yes' : 'No'}`,
      `Parent/Guardian Signature Recorded: ${r.parentSignature ? 'Yes' : 'No'}`,
      '',
      'AGREED WAIVER TERMS',
      ...WAIVER_PARAGRAPHS.map((p, i) => `${i + 1}. ${p}`),
    ].join('\n');
  };

  const handleDownloadCopy = () => {
    if (!receipt) return;
    downloadContractPdf({
      contractRef: receipt.contractRef,
      waiverVersion: WAIVER_VERSION,
      participantName: receipt.participantName,
      dateOfBirth: receipt.dateOfBirth,
      isMinor: receipt.isMinor,
      parentName: receipt.parentName,
      parentPhone: receipt.parentPhone,
      emergencyName: receipt.emergencyName,
      emergencyPhone: receipt.emergencyPhone,
      participantSignature: receipt.participantSignature,
      parentSignature: receipt.parentSignature,
      signingDate: receipt.signingDate,
    });
  };

  const mailtoHref = receipt
    ? `mailto:${WAIVER_RECIPIENT_EMAIL}?subject=${encodeURIComponent(
        `Signed Waiver - ${receipt.participantName} (${receipt.contractRef})`
      )}&body=${encodeURIComponent(buildPlainTextCopy(receipt).slice(0, 1800))}`
    : '';

  const inputClass = (hasErr?: boolean) =>
    `w-full rounded-xl bg-zinc-900/90 border px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition-colors ${
      hasErr
        ? 'border-red-500/80 focus:border-red-400'
        : 'border-white/15 focus:border-ice-blue'
    }`;

  return (
    <div className="min-h-screen bg-black text-white selection:bg-ice-blue selection:text-black">
      {/* Clean top bar matching site branding */}
      <header className="sticky top-0 z-40 w-full bg-black/85 backdrop-blur-xl border-b border-white/10 print:hidden">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Site
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center cursor-pointer"
            aria-label="REX Soccer Home"
          >
            <img src={logoUrl} alt="REX Soccer" className="h-8 w-auto object-contain" />
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-ice-blue/80">
            <ShieldCheck className="w-3.5 h-3.5" />
            Secure Waiver
          </span>
        </div>
      </header>

      <main className="relative px-5 sm:px-8 py-12 sm:py-16 md:py-20 overflow-x-clip">
        {/* Subtle ambient accent glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[680px] h-[360px] bg-ice-blue/8 blur-[140px] rounded-full"
        />

        <div className="max-w-3xl mx-auto relative z-10">
          {/* Header & Subheader */}
          <div className="text-center mb-10 sm:mb-12">
            <p className="text-ice-blue font-black uppercase tracking-[0.25em] text-xs mb-4">
              REX Soccer Training
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter text-white uppercase leading-[1.06]">
              {WAIVER_TITLE}
            </h1>
            <p className="text-white/65 text-base sm:text-lg mt-4 max-w-2xl mx-auto leading-relaxed">
              {WAIVER_SUBTITLE}
            </p>
          </div>

          {receipt ? (
            /* Confirmation Receipt */
            <div className="rounded-3xl bg-zinc-950 border border-white/15 p-6 sm:p-10 shadow-2xl space-y-8">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
                  Waiver Signed &amp; Saved
                </h2>
                <p className="text-sm text-white/65 max-w-lg mx-auto leading-relaxed">
                  {receipt.emailed ? (
                    <>
                      Your signed waiver has been saved, downloaded as a PDF, and emailed directly
                      to <span className="text-white font-semibold">{WAIVER_RECIPIENT_EMAIL}</span>.
                    </>
                  ) : (
                    <>
                      Your signed waiver has been saved and downloaded as a PDF for your records.
                      You can also re-download it or send a copy to{' '}
                      <span className="text-white font-semibold">{WAIVER_RECIPIENT_EMAIL}</span>{' '}
                      below.
                    </>
                  )}
                </p>
                <p className="text-xs font-mono text-ice-blue tracking-widest uppercase pt-1">
                  Reference ID: {receipt.contractRef}
                </p>
              </div>

              <div className="rounded-2xl bg-black/60 border border-white/10 p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-white/40 font-bold mb-1">
                      Participant
                    </p>
                    <p className="text-white font-semibold">{receipt.participantName}</p>
                    <p className="text-white/55 text-xs mt-0.5">
                      DOB: {receipt.dateOfBirth}
                      {receipt.isMinor ? ' (Under 18)' : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-white/40 font-bold mb-1">
                      Signing Date
                    </p>
                    <p className="text-white font-semibold">{receipt.signingDate}</p>
                  </div>
                  {receipt.parentName && (
                    <div>
                      <p className="text-[11px] uppercase tracking-widest text-white/40 font-bold mb-1">
                        Parent / Guardian
                      </p>
                      <p className="text-white font-semibold">{receipt.parentName}</p>
                      {receipt.parentPhone && (
                        <p className="text-white/55 text-xs mt-0.5">{receipt.parentPhone}</p>
                      )}
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-white/40 font-bold mb-1">
                      Emergency Contact
                    </p>
                    <p className="text-white font-semibold">{receipt.emergencyName}</p>
                    <p className="text-white/55 text-xs mt-0.5">{receipt.emergencyPhone}</p>
                  </div>
                </div>

                {(receipt.participantSignature || receipt.parentSignature) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10">
                    {receipt.participantSignature && (
                      <div>
                        <p className="text-[11px] uppercase tracking-widest text-white/40 font-bold mb-2">
                          Participant Signature
                        </p>
                        <div className="rounded-xl bg-zinc-50 p-2 border border-white/10">
                          <img
                            src={receipt.participantSignature}
                            alt="Participant signature"
                            className="w-full h-24 object-contain"
                          />
                        </div>
                      </div>
                    )}
                    {receipt.parentSignature && (
                      <div>
                        <p className="text-[11px] uppercase tracking-widest text-white/40 font-bold mb-2">
                          Parent/Guardian Signature
                        </p>
                        <div className="rounded-xl bg-zinc-50 p-2 border border-white/10">
                          <img
                            src={receipt.parentSignature}
                            alt="Parent/guardian signature"
                            className="w-full h-24 object-contain"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
                {!receipt.emailed && (
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-ice-blue hover:bg-white text-black font-black text-xs uppercase tracking-widest transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    Email Copy to REX
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-widest transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCopy}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-widest transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 hover:border-white/40 text-white/75 hover:text-white font-black text-xs uppercase tracking-widest transition-colors cursor-pointer"
                >
                  Return Home
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-8">
              {/* Contract Terms Document */}
              <section
                aria-labelledby="waiver-terms-heading"
                className="rounded-3xl bg-zinc-950 border border-white/15 overflow-hidden shadow-2xl"
              >
                <div className="px-6 py-4 bg-white/[0.04] border-b border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-ice-blue" />
                    <h2
                      id="waiver-terms-heading"
                      className="text-sm font-black uppercase tracking-widest text-white"
                    >
                      Waiver &amp; Release Agreement
                    </h2>
                  </div>
                  <span className="text-[11px] font-mono text-white/45 uppercase tracking-wider">
                    Please read carefully
                  </span>
                </div>

                <div className="p-6 sm:p-8 space-y-4 text-sm sm:text-[15px] text-white/80 leading-relaxed max-h-[420px] overflow-y-auto">
                  {WAIVER_PARAGRAPHS.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </section>

              {/* Section 1: Participant Information */}
              <section className="rounded-3xl bg-zinc-950 border border-white/15 overflow-hidden shadow-2xl">
                <div className="px-6 py-4 bg-white/[0.06] border-b border-white/10">
                  <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white text-center">
                    Participant Information
                  </h2>
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">
                      Participant Full Name <span className="text-red-400">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div data-field="participantFirstName">
                        <input
                          type="text"
                          autoComplete="given-name"
                          value={participantFirstName}
                          onChange={(e) => {
                            setParticipantFirstName(e.target.value);
                            if (errors.participantFirstName) {
                              setErrors((prev) => ({ ...prev, participantFirstName: '' }));
                            }
                          }}
                          placeholder="First Name"
                          className={inputClass(Boolean(errors.participantFirstName))}
                        />
                        <span className="block text-[11px] text-white/40 mt-1.5">First Name</span>
                        {errors.participantFirstName && (
                          <p className="text-xs text-red-400 mt-1">{errors.participantFirstName}</p>
                        )}
                      </div>

                      <div data-field="participantLastName">
                        <input
                          type="text"
                          autoComplete="family-name"
                          value={participantLastName}
                          onChange={(e) => {
                            setParticipantLastName(e.target.value);
                            if (errors.participantLastName) {
                              setErrors((prev) => ({ ...prev, participantLastName: '' }));
                            }
                          }}
                          placeholder="Last Name"
                          className={inputClass(Boolean(errors.participantLastName))}
                        />
                        <span className="block text-[11px] text-white/40 mt-1.5">Last Name</span>
                        {errors.participantLastName && (
                          <p className="text-xs text-red-400 mt-1">{errors.participantLastName}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div data-field="dateOfBirth" className="max-w-xs">
                    <label htmlFor="dob" className="block text-sm font-semibold text-white mb-2">
                      Date of Birth <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="dob"
                      type="date"
                      max={getTodayIso()}
                      value={dateOfBirth}
                      onChange={(e) => {
                        setDateOfBirth(e.target.value);
                        if (errors.dateOfBirth) {
                          setErrors((prev) => ({ ...prev, dateOfBirth: '' }));
                        }
                      }}
                      className={`${inputClass(Boolean(errors.dateOfBirth))} [color-scheme:dark]`}
                    />
                    <span className="block text-[11px] text-white/40 mt-1.5">
                      {isMinor
                        ? `Participant is ${age} — parent/guardian details & signature are required.`
                        : 'Date'}
                    </span>
                    {errors.dateOfBirth && (
                      <p className="text-xs text-red-400 mt-1">{errors.dateOfBirth}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Section 2: Parent/Guardian and Emergency Contact Information */}
              <section className="rounded-3xl bg-zinc-950 border border-white/15 overflow-hidden shadow-2xl">
                <div className="px-6 py-4 bg-white/[0.06] border-b border-white/10">
                  <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white text-center">
                    Parent/Guardian and Emergency Contact Information
                  </h2>
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">
                      Parent/Guardian Name
                      {isMinor && <span className="text-red-400 ml-1">*</span>}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div data-field="parentFirstName">
                        <input
                          type="text"
                          value={parentFirstName}
                          onChange={(e) => {
                            setParentFirstName(e.target.value);
                            if (errors.parentFirstName) {
                              setErrors((prev) => ({ ...prev, parentFirstName: '' }));
                            }
                          }}
                          placeholder="First Name"
                          className={inputClass(Boolean(errors.parentFirstName))}
                        />
                        <span className="block text-[11px] text-white/40 mt-1.5">First Name</span>
                        {errors.parentFirstName && (
                          <p className="text-xs text-red-400 mt-1">{errors.parentFirstName}</p>
                        )}
                      </div>

                      <div data-field="parentLastName">
                        <input
                          type="text"
                          value={parentLastName}
                          onChange={(e) => {
                            setParentLastName(e.target.value);
                            if (errors.parentLastName) {
                              setErrors((prev) => ({ ...prev, parentLastName: '' }));
                            }
                          }}
                          placeholder="Last Name"
                          className={inputClass(Boolean(errors.parentLastName))}
                        />
                        <span className="block text-[11px] text-white/40 mt-1.5">Last Name</span>
                        {errors.parentLastName && (
                          <p className="text-xs text-red-400 mt-1">{errors.parentLastName}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div data-field="parentPhone" className="max-w-xs">
                    <label
                      htmlFor="parent-phone"
                      className="block text-sm font-semibold text-white mb-2"
                    >
                      Parent/Guardian Phone Number
                      {isMinor && <span className="text-red-400 ml-1">*</span>}
                    </label>
                    <input
                      id="parent-phone"
                      type="tel"
                      inputMode="tel"
                      value={parentPhone}
                      onChange={(e) => {
                        setParentPhone(formatPhoneNumber(e.target.value));
                        if (errors.parentPhone) {
                          setErrors((prev) => ({ ...prev, parentPhone: '' }));
                        }
                      }}
                      placeholder="(000) 000-0000"
                      className={inputClass(Boolean(errors.parentPhone))}
                    />
                    <span className="block text-[11px] text-white/40 mt-1.5">
                      Please enter a valid phone number.
                    </span>
                    {errors.parentPhone && (
                      <p className="text-xs text-red-400 mt-1">{errors.parentPhone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">
                      Emergency Contact Name <span className="text-red-400">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div data-field="emergencyFirstName">
                        <input
                          type="text"
                          value={emergencyFirstName}
                          onChange={(e) => {
                            setEmergencyFirstName(e.target.value);
                            if (errors.emergencyFirstName) {
                              setErrors((prev) => ({ ...prev, emergencyFirstName: '' }));
                            }
                          }}
                          placeholder="First Name"
                          className={inputClass(Boolean(errors.emergencyFirstName))}
                        />
                        <span className="block text-[11px] text-white/40 mt-1.5">First Name</span>
                        {errors.emergencyFirstName && (
                          <p className="text-xs text-red-400 mt-1">{errors.emergencyFirstName}</p>
                        )}
                      </div>

                      <div data-field="emergencyLastName">
                        <input
                          type="text"
                          value={emergencyLastName}
                          onChange={(e) => {
                            setEmergencyLastName(e.target.value);
                            if (errors.emergencyLastName) {
                              setErrors((prev) => ({ ...prev, emergencyLastName: '' }));
                            }
                          }}
                          placeholder="Last Name"
                          className={inputClass(Boolean(errors.emergencyLastName))}
                        />
                        <span className="block text-[11px] text-white/40 mt-1.5">Last Name</span>
                        {errors.emergencyLastName && (
                          <p className="text-xs text-red-400 mt-1">{errors.emergencyLastName}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div data-field="emergencyPhone" className="max-w-xs">
                    <label
                      htmlFor="emergency-phone"
                      className="block text-sm font-semibold text-white mb-2"
                    >
                      Emergency Contact Phone Number <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="emergency-phone"
                      type="tel"
                      inputMode="tel"
                      value={emergencyPhone}
                      onChange={(e) => {
                        setEmergencyPhone(formatPhoneNumber(e.target.value));
                        if (errors.emergencyPhone) {
                          setErrors((prev) => ({ ...prev, emergencyPhone: '' }));
                        }
                      }}
                      placeholder="(000) 000-0000"
                      className={inputClass(Boolean(errors.emergencyPhone))}
                    />
                    <span className="block text-[11px] text-white/40 mt-1.5">
                      Please enter a valid phone number.
                    </span>
                    {errors.emergencyPhone && (
                      <p className="text-xs text-red-400 mt-1">{errors.emergencyPhone}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Section 3: Signatures and Date */}
              <section className="rounded-3xl bg-zinc-950 border border-white/15 overflow-hidden shadow-2xl">
                <div className="px-6 py-4 bg-white/[0.06] border-b border-white/10">
                  <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white text-center">
                    Signatures and Date
                  </h2>
                </div>

                <div className="p-6 sm:p-8 space-y-8">
                  <div data-field="participantSignature">
                    <SignaturePad
                      id="participant-signature"
                      label="Participant Signature"
                      required={!isMinor}
                      error={errors.participantSignature}
                      value={participantSignature}
                      onChange={(url) => {
                        setParticipantSignature(url);
                        if (errors.participantSignature) {
                          setErrors((prev) => ({ ...prev, participantSignature: '' }));
                        }
                      }}
                    />
                  </div>

                  <div data-field="parentSignature">
                    <SignaturePad
                      id="parent-signature"
                      label="Parent/Guardian Signature"
                      required={isMinor}
                      helperText={
                        isMinor
                          ? 'Required for participants under 18 years of age.'
                          : 'Required if signing on behalf of a minor.'
                      }
                      error={errors.parentSignature}
                      value={parentSignature}
                      onChange={(url) => {
                        setParentSignature(url);
                        if (errors.parentSignature) {
                          setErrors((prev) => ({ ...prev, parentSignature: '' }));
                        }
                      }}
                    />
                  </div>

                  <div data-field="signingDate" className="max-w-xs">
                    <label
                      htmlFor="signing-date"
                      className="block text-sm font-semibold text-white mb-2"
                    >
                      Signing Date <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="signing-date"
                      type="date"
                      value={signingDate}
                      onChange={(e) => {
                        setSigningDate(e.target.value);
                        if (errors.signingDate) {
                          setErrors((prev) => ({ ...prev, signingDate: '' }));
                        }
                      }}
                      className={`${inputClass(Boolean(errors.signingDate))} [color-scheme:dark]`}
                    />
                    <span className="block text-[11px] text-white/40 mt-1.5">Date</span>
                    {errors.signingDate && (
                      <p className="text-xs text-red-400 mt-1">{errors.signingDate}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Agreement Confirmation & Submit */}
              <div className="space-y-5">
                <div
                  data-field="agreedToTerms"
                  className={`rounded-2xl bg-zinc-950 border p-5 transition-colors ${
                    errors.agreedToTerms ? 'border-red-500/80' : 'border-white/15'
                  }`}
                >
                  <label className="flex items-start gap-3.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => {
                        setAgreedToTerms(e.target.checked);
                        if (errors.agreedToTerms) {
                          setErrors((prev) => ({ ...prev, agreedToTerms: '' }));
                        }
                      }}
                      className="mt-0.5 h-5 w-5 rounded border-white/30 bg-zinc-900 accent-ice-blue shrink-0 cursor-pointer"
                    />
                    <span className="text-sm text-white/85 leading-relaxed">
                      I confirm that I have read this agreement in its entirety, fully understand its
                      terms, and voluntarily agree to be bound by them.
                      <span className="text-red-400 ml-1">*</span>
                    </span>
                  </label>
                  {errors.agreedToTerms && (
                    <p className="text-xs text-red-400 mt-2 pl-8">{errors.agreedToTerms}</p>
                  )}
                </div>

                {submitError && (
                  <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300 text-center">
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 px-6 rounded-2xl bg-white hover:bg-ice-blue disabled:opacity-60 text-black font-black text-sm uppercase tracking-[0.18em] transition-colors flex items-center justify-center gap-2.5 shadow-[0_12px_40px_rgba(255,255,255,0.12)] cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting Signed Waiver...
                    </>
                  ) : (
                    'Submit Signed Waiver'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <div className="print:hidden">
        <Footer backgroundColor="bg-black" />
      </div>
    </div>
  );
};
