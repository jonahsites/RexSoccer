import { jsPDF } from 'jspdf';
import {
  WAIVER_PARAGRAPHS,
  WAIVER_SUBTITLE,
  WAIVER_TITLE,
  WAIVER_VERSION,
} from '../data/waiverContent';

export interface ContractPdfInput {
  contractRef: string;
  waiverVersion?: string;
  participantName: string;
  dateOfBirth: string;
  isMinor: boolean;
  parentName?: string;
  parentPhone?: string;
  emergencyName: string;
  emergencyPhone: string;
  participantSignature?: string;
  parentSignature?: string;
  signingDate: string;
}

const sanitizeFilenamePart = (val: string): string =>
  val.replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'Participant';

export function downloadContractPdf(data: ContractPdfInput): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 612
  const pageHeight = doc.internal.pageSize.getHeight(); // 792
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 52;
  const version = data.waiverVersion || WAIVER_VERSION;

  let y = 0;

  const drawHeaderBand = () => {
    doc.setFillColor(10, 10, 12);
    doc.rect(0, 0, pageWidth, 102, 'F');

    // Subtle ice-blue accent bar
    doc.setFillColor(202, 234, 250);
    doc.rect(0, 102, pageWidth, 3, 'F');

    doc.setTextColor(202, 234, 250);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('REX SOCCER TRAINING', margin, 30);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    const titleLines = doc.splitTextToSize(WAIVER_TITLE, contentWidth) as string[];
    doc.text(titleLines, margin, 50);

    doc.setTextColor(212, 212, 216);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Reference: ${data.contractRef}   |   Version: ${version}   |   Signing Date: ${data.signingDate}`,
      margin,
      88
    );

    y = 128;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 48;
    }
  };

  const drawSectionBar = (title: string) => {
    ensureSpace(34);
    doc.setFillColor(18, 18, 22);
    doc.roundedRect(margin, y, contentWidth, 24, 4, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(title.toUpperCase(), margin + 12, y + 15.5);
    y += 36;
  };

  const drawFieldPair = (
    leftLabel: string,
    leftValue: string,
    rightLabel: string,
    rightValue: string
  ) => {
    const colWidth = (contentWidth - 18) / 2;
    const leftLines = doc.splitTextToSize(leftValue || '—', colWidth - 16) as string[];
    const rightLines = doc.splitTextToSize(rightValue || '—', colWidth - 16) as string[];
    const rowHeight = Math.max(leftLines.length, rightLines.length) * 13 + 26;

    ensureSpace(rowHeight + 8);

    // Left box
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(228, 228, 231);
    doc.roundedRect(margin, y, colWidth, rowHeight, 4, 4, 'FD');
    doc.setTextColor(113, 113, 122);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(leftLabel.toUpperCase(), margin + 10, y + 13);
    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(leftLines, margin + 10, y + 27);

    // Right box
    const rx = margin + colWidth + 18;
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(228, 228, 231);
    doc.roundedRect(rx, y, colWidth, rowHeight, 4, 4, 'FD');
    doc.setTextColor(113, 113, 122);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(rightLabel.toUpperCase(), rx + 10, y + 13);
    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(rightLines, rx + 10, y + 27);

    y += rowHeight + 10;
  };

  // --- Page 1 Header ---
  drawHeaderBand();

  // Intro subtitle
  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  const subLines = doc.splitTextToSize(WAIVER_SUBTITLE, contentWidth) as string[];
  doc.text(subLines, margin, y);
  y += subLines.length * 13 + 12;

  // --- Waiver Clauses ---
  drawSectionBar('Waiver & Release Agreement');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(39, 39, 42);

  WAIVER_PARAGRAPHS.forEach((paragraph, idx) => {
    const text = `${idx + 1}. ${paragraph}`;
    const lines = doc.splitTextToSize(text, contentWidth - 4) as string[];
    const blockHeight = lines.length * 12.4 + 7;
    ensureSpace(blockHeight);
    doc.text(lines, margin + 2, y);
    y += blockHeight;
  });

  y += 10;

  // --- Participant Information ---
  drawSectionBar('Participant Information');
  drawFieldPair(
    'Participant Full Name',
    data.participantName,
    'Date of Birth',
    `${data.dateOfBirth}${data.isMinor ? ' (Under 18)' : ''}`
  );

  y += 4;

  // --- Parent/Guardian & Emergency Contact ---
  drawSectionBar('Parent/Guardian and Emergency Contact Information');
  drawFieldPair(
    'Parent/Guardian Name',
    data.parentName || 'N/A',
    'Parent/Guardian Phone Number',
    data.parentPhone || 'N/A'
  );
  drawFieldPair(
    'Emergency Contact Name',
    data.emergencyName,
    'Emergency Contact Phone Number',
    data.emergencyPhone
  );

  y += 4;

  // --- Signatures & Date ---
  drawSectionBar('Signatures and Date');

  const sigBoxWidth = (contentWidth - 18) / 2;
  const sigBoxHeight = 98;
  ensureSpace(sigBoxHeight + 70);

  const drawSignatureBox = (
    x: number,
    label: string,
    dataUrl?: string
  ) => {
    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(212, 212, 216);
    doc.roundedRect(x, y, sigBoxWidth, sigBoxHeight, 4, 4, 'FD');

    doc.setTextColor(113, 113, 122);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(label.toUpperCase(), x + 10, y + 14);

    if (dataUrl && dataUrl.startsWith('data:image/png;base64,')) {
      try {
        doc.addImage(dataUrl, 'PNG', x + 10, y + 20, sigBoxWidth - 20, 62, undefined, 'FAST');
      } catch {
        doc.setTextColor(113, 113, 122);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.text('Signature image attached electronically', x + 10, y + 52);
      }
    } else {
      doc.setTextColor(161, 161, 170);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.text('Not provided', x + 10, y + 54);
    }

    doc.setDrawColor(161, 161, 170);
    doc.setLineDashPattern([2, 2], 0);
    doc.line(x + 10, y + 86, x + sigBoxWidth - 10, y + 86);
    doc.setLineDashPattern([], 0);
  };

  drawSignatureBox(margin, 'Participant Signature', data.participantSignature);
  drawSignatureBox(margin + sigBoxWidth + 18, 'Parent/Guardian Signature', data.parentSignature);
  y += sigBoxHeight + 12;

  // Signing Date + Confirmation Strip
  ensureSpace(44);
  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(margin, y, contentWidth, 38, 4, 4, 'FD');
  doc.setTextColor(12, 74, 110);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`SIGNING DATE: ${data.signingDate}`, margin + 12, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'Confirmed electronically: signer read, understood, and agreed to all waiver terms above.',
    margin + 12,
    y + 28
  );

  // Page numbers footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(228, 228, 231);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setTextColor(113, 113, 122);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(
      `Rex Soccer Training  |  Ref: ${data.contractRef}  |  info.rexsoccer@gmail.com`,
      margin,
      pageHeight - 22
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 22, {
      align: 'right',
    });
  }

  const filename = `REX-Soccer-Waiver-${sanitizeFilenamePart(data.participantName)}-${data.contractRef}.pdf`;
  doc.save(filename);
  return filename;
}
