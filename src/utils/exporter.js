const { decimalToString } = require('./decimal');

function formatDateISO(date) {
  if (!date) {
    return '';
  }
  const instance = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(instance.getTime())) {
    return '';
  }
  return instance.toISOString().slice(0, 10);
}

function normaliseText(value) {
  if (value === null || value === undefined) {
    return '';
  }
  return `${value}`.replace(/\s+/g, ' ').trim();
}

function buildCsvLine(columns) {
  return columns
    .map((column) => {
      if (column === null || column === undefined) {
        return '';
      }
      const text = `${column}`;
      if (text.includes(',') || text.includes('"') || text.includes('\n')) {
        return `"${text.replace(/"/g, '""')}"`;
      }
      return text;
    })
    .join(',');
}

function generateStatementCsv({ account, movements }) {
  const header = ['Tarih', 'İşlem Tipi', 'Tutar', 'Kategori', 'Açıklama'];
  const lines = [buildCsvLine(header)];

  movements.forEach((movement) => {
    lines.push(
      buildCsvLine([
        formatDateISO(movement.islemTarihi),
        movement.islemTipi,
        decimalToString(movement.tutar),
        movement.kategori?.ad || '',
        normaliseText(movement.aciklama),
      ])
    );
  });

  return Buffer.from(lines.join('\n'), 'utf8');
}

function generateStatementPdf({ account, movements }) {
  const lines = [
    `Fintrack Hesap Ekstresi`,
    `Hesap: ${account.ad} (${account.hesapTipi})`,
    `Bakiye: ${decimalToString(account.bakiye)}`,
    '',
    'Hareketler:',
  ];

  movements.forEach((movement) => {
    lines.push(
      `${formatDateISO(movement.islemTarihi)} | ${movement.islemTipi} | ${decimalToString(movement.tutar)} | ${movement.kategori?.ad || '-'} | ${normaliseText(movement.aciklama)}`
    );
  });

  lines.push('', '--- PDF Export Stub ---');

  return Buffer.from(lines.join('\n'), 'utf8');
}

function buildAccountStatementExport(format, payload) {
  if (format === 'csv') {
    return {
      contentType: 'text/csv; charset=utf-8',
      fileName: `hesap-ekstresi-${payload.account.id}.csv`,
      buffer: generateStatementCsv(payload),
    };
  }

  if (format === 'pdf') {
    return {
      contentType: 'application/pdf',
      fileName: `hesap-ekstresi-${payload.account.id}.pdf`,
      buffer: generateStatementPdf(payload),
    };
  }

  throw new Error('Desteklenmeyen format');
}

module.exports = {
  buildAccountStatementExport,
};
