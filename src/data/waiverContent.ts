export const WAIVER_VERSION = '2026-v1';

export const WAIVER_TITLE = 'Rex Soccer Training Participant Waiver & Registration Form';

export const WAIVER_SUBTITLE =
  'Please fill out your information and review the waiver to participate in training sessions.';

export const WAIVER_RECIPIENT_EMAIL = 'info.rexsoccer@gmail.com';

export const WAIVER_PARAGRAPHS: string[] = [
  'As the parent/legal guardian of the participant (if under the age of 18), hereby grant permission for participation in all training sessions, programs, and related activities conducted by Rex Soccer Training.',
  'I acknowledge that participation in soccer training and athletic activities involves inherent risks, including but not limited to physical injury, illness, or other unforeseen circumstances. I voluntarily assume full responsibility for any and all risks, injuries, damages, or losses that may arise from participation.',
  'I agree to release, waive, and hold harmless Rex Soccer Training, including its owners, coaches, trainers, staff, volunteers, affiliates, and any facilities or locations utilized, from any and all claims, liabilities, damages, or expenses arising out of or related to participation, including those resulting from negligence, to the fullest extent permitted by law.',
  'I certify that the participant is physically fit to participate and will disclose any medical conditions, injuries, or limitations prior to participation. In the event of an emergency, I authorize Rex Soccer Training to obtain necessary medical care, and I accept full financial responsibility for any resulting medical costs.',
  'I grant Rex Soccer Training the unrestricted and irrevocable right to photograph and record video of the participant during training sessions and related activities. I understand that such media may be used for promotional, marketing, and advertising purposes, including social media, websites, and printed materials, and I understand that while reasonable efforts may be made, removal of published content may not always be possible.',
  'I acknowledge that all scheduled sessions require advance notice for cancellation or rescheduling. I understand that any cancellation or request made less than five (5) hours prior to the scheduled start time will result in full responsibility for the entire session fee, and no refunds or credits will be issued. Failure to attend a scheduled session without notice will also result in a full charge.',
  'I understand that payment for all sessions is due no later than the day of the scheduled session, and that any unpaid balance after that time will be considered past due. I agree that a late fee of five dollars ($5.00) per day will be applied beginning the following day until paid in full, and I understand that Rex Soccer Training may suspend or deny services until all outstanding balances are satisfied.',
  'I understand that sessions may be delayed, rescheduled, or relocated due to weather or other unforeseen circumstances at the sole discretion of Rex Soccer Training.',
  'I agree to maintain respectful and appropriate conduct at all times and understand that Rex Soccer Training reserves the right to remove or terminate participation at its sole discretion for misconduct, non-payment, or violation of any policies, without refund.',
  'I acknowledge that Rex Soccer Training is not responsible for any lost, stolen, or damaged personal belongings brought to training sessions.',
  'I acknowledge full responsibility for the timely arrival and departure of the participant and understand that Rex Soccer Training does not provide supervision outside of scheduled session times and assumes no responsibility outside those times.',
  'I acknowledge that no guarantees have been made regarding player development, performance improvement, team selection, or any specific athletic outcome.',
  'I understand that this agreement applies to all current and future training sessions, programs, and services provided by Rex Soccer Training, and by signing below I confirm that I have read this agreement in its entirety, fully understand its terms, and voluntarily agree to be bound by them, and that this document is legally binding and enforceable.',
];

export interface SignedContractRecord {
  id: string;
  contractRef?: string;
  waiverVersion: string;
  participantFirstName: string;
  participantLastName: string;
  dateOfBirth: string;
  isMinor: boolean;
  parentFirstName?: string;
  parentLastName?: string;
  parentPhone?: string;
  emergencyFirstName: string;
  emergencyLastName: string;
  emergencyPhone: string;
  participantSignature?: string;
  parentSignature?: string;
  signingDate: string;
  agreedToTerms: boolean;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export function formatPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  if (digits.length === 0) return '';
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function calculateAgeFromDob(dob: string, refDate?: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [by, bm, bd] = dob.split('-').map(Number);
  const now = refDate && /^\d{4}-\d{2}-\d{2}$/.test(refDate)
    ? (() => {
        const [ry, rm, rd] = refDate.split('-').map(Number);
        return { y: ry, m: rm, d: rd };
      })()
    : (() => {
        const d = new Date();
        return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
      })();
  let age = now.y - by;
  if (now.m < bm || (now.m === bm && now.d < bd)) {
    age -= 1;
  }
  return age >= 0 && age < 130 ? age : null;
}
