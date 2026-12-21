import PDFDocument from 'pdfkit';

export interface PayslipPdfInput {
  companyName: string;
  period: string;
  employeeCode: string;
  employeeName: string;
  position: string;
  ptkpStatus: string;
  basicSalaryRupiah: string;
  overtimePayRupiah: string;
  allowanceRupiah: string;
  grossSalaryRupiah: string;
  bpjsKesehatanEmpRupiah: string;
  bpjsTkEmpRupiah: string;
  pph21AmountRupiah: string;
  deductionRupiah: string;
  netSalaryRupiah: string;
  rateVersion: string;
  pin: string;
}

function formatIdr(value: string): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return `Rp ${value}`;
  return `Rp ${new Intl.NumberFormat('id-ID').format(num)}`;
}

export function generateEncryptedPayslipPdf(
  input: PayslipPdfInput,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      userPassword: input.pin,
      ownerPassword: `${input.pin}-stackplus-owner`,
      permissions: {
        printing: 'highResolution',
        modifying: false,
        copying: false,
        annotating: false,
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(16).text(input.companyName, { align: 'left' });
    doc
      .fontSize(11)
      .text('SLIP GAJI KARYAWAN (CONFIDENTIAL)', { align: 'left' });
    doc.moveDown(0.5);
    doc.fontSize(10).text(`Periode: ${input.period}`);
    doc.text(`Nama: ${input.employeeName} (${input.employeeCode})`);
    doc.text(`Jabatan: ${input.position} | Status PTKP: ${input.ptkpStatus}`);
    doc.text(`Versi Tarif: ${input.rateVersion}`);
    doc.moveDown(1);

    doc.fontSize(11).text('Penerimaan', { underline: true });
    doc.fontSize(10);
    doc.text(`Gaji Pokok: ${formatIdr(input.basicSalaryRupiah)}`);
    doc.text(`Upah Lembur: ${formatIdr(input.overtimePayRupiah)}`);
    doc.text(`Tunjangan: ${formatIdr(input.allowanceRupiah)}`);
    doc.text(`Total Bruto: ${formatIdr(input.grossSalaryRupiah)}`);
    doc.moveDown(0.8);

    doc.fontSize(11).text('Potongan', { underline: true });
    doc.fontSize(10);
    doc.text(`BPJS Kesehatan (1%): ${formatIdr(input.bpjsKesehatanEmpRupiah)}`);
    doc.text(
      `BPJS Ketenagakerjaan (JHT+JP): ${formatIdr(input.bpjsTkEmpRupiah)}`,
    );
    doc.text(`PPh 21: ${formatIdr(input.pph21AmountRupiah)}`);
    doc.text(`Total Potongan: ${formatIdr(input.deductionRupiah)}`);
    doc.moveDown(1);

    doc
      .fontSize(13)
      .text(`Gaji Bersih (Take Home Pay): ${formatIdr(input.netSalaryRupiah)}`);
    doc.end();
  });
}
