export type BankExportFormat = 'CSV_UNIVERSAL' | 'BCA_PAYROLL' | 'MANDIRI_MCM';

export interface BankExportRow {
  employeeCode: string;
  fullName: string;
  bankName: string;
  bankAccountNumber: string;
  netSalaryRupiah: bigint;
  period: string;
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildBankExport(
  format: BankExportFormat,
  rows: BankExportRow[],
): {
  format: BankExportFormat;
  filename: string;
  contentType: string;
  totalAmountRupiah: string;
  rowCount: number;
  content: string;
} {
  let total = 0n;
  for (const row of rows) {
    total += row.netSalaryRupiah;
  }

  let lines: string[];
  let filename: string;
  if (format === 'BCA_PAYROLL') {
    lines = [
      'AccountNumber,Amount,EmployeeCode,EmployeeName,Remark',
      ...rows.map((r) =>
        [
          escapeCsvCell(r.bankAccountNumber),
          r.netSalaryRupiah.toString(),
          escapeCsvCell(r.employeeCode),
          escapeCsvCell(r.fullName),
          escapeCsvCell(`GAJI ${r.period}`),
        ].join(','),
      ),
    ];
    filename = 'payroll-bca-klikbca.csv';
  } else if (format === 'MANDIRI_MCM') {
    lines = [
      'RecordType,AccountNumber,AccountName,Currency,Amount,Remark',
      ...rows.map((r) =>
        [
          'P',
          escapeCsvCell(r.bankAccountNumber),
          escapeCsvCell(r.fullName),
          'IDR',
          r.netSalaryRupiah.toString(),
          escapeCsvCell(`GAJI ${r.period}`),
        ].join(','),
      ),
    ];
    filename = 'payroll-mandiri-mcm.csv';
  } else {
    lines = [
      'EmployeeCode,FullName,BankName,BankAccount,NetSalaryRupiah,Period',
      ...rows.map((r) =>
        [
          escapeCsvCell(r.employeeCode),
          escapeCsvCell(r.fullName),
          escapeCsvCell(r.bankName),
          escapeCsvCell(r.bankAccountNumber),
          r.netSalaryRupiah.toString(),
          escapeCsvCell(r.period),
        ].join(','),
      ),
    ];
    filename = 'payroll-universal.csv';
  }

  return {
    format,
    filename,
    contentType: 'text/csv; charset=utf-8',
    totalAmountRupiah: total.toString(),
    rowCount: rows.length,
    content: lines.join('\n'),
  };
}
