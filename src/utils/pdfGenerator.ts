import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CompanySettings, InvoiceDocument, PaymentRecord } from '../types';
import { formatCurrency, formatDate } from './formatters';

export function downloadDocumentPDF(
  docData: InvoiceDocument,
  company: CompanySettings | null
): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const isQuote = docData.type === 'quotation';
  const title = isQuote ? 'QUOTATION' : 'INVOICE';
  const currency = docData.currency || company?.default_currency || 'MYR';

  // Header Banner
  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, 210, 38, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text(company?.company_name || 'FX Invoicing', 14, 17);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  const compLines = [
    company?.registration_no ? `Reg No: ${company.registration_no}` : '',
    company?.address || '',
    [company?.email, company?.phone].filter(Boolean).join('  |  '),
  ].filter(Boolean);
  pdf.text(compLines.slice(0, 3), 14, 24);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(22);
  pdf.setTextColor(52, 211, 153);
  pdf.text(title, 196, 19, { align: 'right' });

  pdf.setFontSize(10);
  pdf.setTextColor(226, 232, 240);
  pdf.text(docData.doc_number, 196, 27, { align: 'right' });

  // Client & Document Info
  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.text(isQuote ? 'PREPARED FOR:' : 'BILL TO:', 14, 50);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text(docData.client?.company || docData.client?.name || 'Client', 14, 56);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(71, 85, 105);
  const clientDetails = [
    docData.client?.company && docData.client?.name ? `Attn: ${docData.client.name}` : '',
    docData.client?.address || '',
    docData.client?.email || '',
    docData.client?.phone || '',
  ].filter(Boolean);
  pdf.text(clientDetails, 14, 62);

  // Meta Box (Right side)
  pdf.setFontSize(9.5);
  const metaRows: [string, string][] = [
    ['Issue Date:', formatDate(docData.issue_date)],
    [isQuote ? 'Valid Until:' : 'Due Date:', formatDate(docData.due_date)],
    ['Status:', docData.status.toUpperCase()],
  ];
  let metaY = 50;
  for (const [label, val] of metaRows) {
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(71, 85, 105);
    pdf.text(label, 142, metaY);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(15, 23, 42);
    pdf.text(val, 196, metaY, { align: 'right' });
    metaY += 6.5;
  }

  // Line Items Table
  const items = docData.items || [];
  autoTable(pdf, {
    startY: 88,
    head: [['#', 'Description', 'Qty', 'Unit Price', 'Amount']],
    body: items.map((item, idx) => [
      String(idx + 1),
      item.description,
      String(item.quantity),
      formatCurrency(item.unit_price, currency),
      formatCurrency(item.total, currency),
    ]),
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    bodyStyles: {
      fontSize: 9.5,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 20, halign: 'right' },
      3: { cellWidth: 34, halign: 'right' },
      4: { cellWidth: 36, halign: 'right' },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  const finalY = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // Totals Summary
  const summaryXLabel = 136;
  const summaryXVal = 196;
  let y = finalY;

  const drawSummaryRow = (label: string, value: string, bold = false, accent = false) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(bold ? 11 : 9.5);
    pdf.setTextColor(accent ? 5 : 71, accent ? 150 : 85, accent ? 105 : 105);
    pdf.text(label, summaryXLabel, y);
    pdf.setTextColor(accent ? 5 : 15, accent ? 150 : 23, accent ? 105 : 42);
    pdf.text(value, summaryXVal, y, { align: 'right' });
    y += 6.5;
  };

  drawSummaryRow('Subtotal:', formatCurrency(docData.subtotal, currency));
  if (Number(docData.tax_amount) > 0) {
    drawSummaryRow(`Tax (${docData.tax_rate}%):`, formatCurrency(docData.tax_amount, currency));
  }
  if (Number(docData.discount_amount) > 0) {
    drawSummaryRow('Discount:', `- ${formatCurrency(docData.discount_amount, currency)}`);
  }

  pdf.setDrawColor(203, 213, 225);
  pdf.line(summaryXLabel, y - 2, summaryXVal, y - 2);
  y += 2;
  drawSummaryRow('Total:', formatCurrency(docData.total_amount, currency), true, true);

  if (!isQuote) {
    drawSummaryRow('Amount Paid:', formatCurrency(docData.paid_amount, currency));
    const balance = Math.max(0, Number(docData.total_amount) - Number(docData.paid_amount));
    drawSummaryRow('Balance Due:', formatCurrency(balance, currency), true);
  }

  // Notes
  if (docData.notes) {
    const notesY = Math.max(y + 6, finalY + 26);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(15, 23, 42);
    pdf.text('Notes / Terms:', 14, notesY);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text(pdf.splitTextToSize(docData.notes, 180), 14, notesY + 5);
  }

  pdf.save(`${docData.doc_number}.pdf`);
}

export function downloadReceiptPDF(
  payment: PaymentRecord,
  invoice: InvoiceDocument | undefined,
  company: CompanySettings | null
): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const currency = invoice?.currency || company?.default_currency || 'MYR';

  // Header
  pdf.setFillColor(5, 150, 105);
  pdf.rect(0, 0, 210, 36, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text(company?.company_name || 'FX Invoicing', 14, 16);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text([company?.address || '', [company?.email, company?.phone].filter(Boolean).join(' | ')].filter(Boolean), 14, 23);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.text('OFFICIAL RECEIPT', 196, 18, { align: 'right' });
  pdf.setFontSize(10);
  pdf.text(payment.receipt_number, 196, 26, { align: 'right' });

  // Receipt Details Box
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(10);
  let y = 52;

  const rows: [string, string][] = [
    ['Receipt Number:', payment.receipt_number],
    ['Payment Date:', formatDate(payment.payment_date)],
    ['Invoice Reference:', invoice?.doc_number || payment.invoice_id],
    ['Received From:', invoice?.client?.company || invoice?.client?.name || 'Customer'],
    ['Payment Method:', payment.payment_method.replace('_', ' ').toUpperCase()],
    ['Reference No:', payment.reference_no || '—'],
  ];

  for (const [label, val] of rows) {
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(71, 85, 105);
    pdf.text(label, 14, y);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(15, 23, 42);
    pdf.text(val, 70, y);
    y += 8;
  }

  // Highlighted Amount Box
  y += 6;
  pdf.setFillColor(236, 253, 245);
  pdf.setDrawColor(16, 185, 129);
  pdf.roundedRect(14, y, 182, 24, 3, 3, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(6, 95, 70);
  pdf.text('AMOUNT RECEIVED', 22, y + 10);

  pdf.setFontSize(18);
  pdf.text(formatCurrency(payment.amount, currency), 188, y + 15, { align: 'right' });

  if (payment.notes) {
    y += 36;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(15, 23, 42);
    pdf.text('Notes:', 14, y);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    pdf.text(pdf.splitTextToSize(payment.notes, 180), 14, y + 6);
  }

  pdf.setFontSize(8.5);
  pdf.setTextColor(148, 163, 184);
  pdf.text('This is a computer-generated receipt. No signature is required.', 105, 275, { align: 'center' });

  pdf.save(`${payment.receipt_number}.pdf`);
}
