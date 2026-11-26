import { displayValue, formatDateTime, slug } from './utils';

/**
 * Exports responses to a real .xlsx (SheetJS) with one sheet per form version,
 * since each version can have a different set of columns.
 */
export async function exportResponsesXlsx(form, responses) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const versions = [...form.versions].sort((a, b) => a.version - b.version);

  versions.forEach((v) => {
    const inputs = v.fields.filter((f) => f.type !== 'static');
    const rows = responses
      .filter((r) => r.version === v.version)
      .sort((a, b) => a.submittedAt - b.submittedAt)
      .map((r) => [r.ref, formatDateTime(r.submittedAt), ...inputs.map((f) => displayValue(f, r.values[f.id]))]);
    const header = ['Reference', 'Submitted', ...inputs.map((f) => f.label)];
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    ws['!cols'] = header.map((h, i) => ({ wch: Math.min(48, Math.max(h.length + 2, ...rows.map((row) => String(row[i] ?? '').length + 1), 10)) }));
    ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(rows.length, 1), c: header.length - 1 } }) };
    XLSX.utils.book_append_sheet(wb, ws, `Version ${v.version}`);
  });

  if (!versions.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['No saved versions']]), 'Responses');

  const filename = `${slug(form.name)}-responses-${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

function svgToJpeg(svgEl, scale = 2) {
  return new Promise((resolve, reject) => {
    const clone = svgEl.cloneNode(true);
    const [, , w, h] = clone.getAttribute('viewBox').split(' ').map(Number);
    clone.setAttribute('width', w);
    clone.setAttribute('height', h);
    const xml = new XMLSerializer().serializeToString(clone);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve({ data: canvas.toDataURL('image/jpeg', 0.92), w, h });
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not rasterise page: ${e?.message || 'image load failed'}`));
    };
    img.src = url;
  });
}

/** Rasterises page SVGs (page art + filled values) into a multi-page PDF. */
export async function downloadPagesAsPdf(svgEls, filename) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' });
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  for (let i = 0; i < svgEls.length; i++) {
    const { data } = await svgToJpeg(svgEls[i]);
    if (i > 0) pdf.addPage();
    pdf.addImage(data, 'JPEG', 0, 0, pw, ph);
  }
  pdf.save(filename);
}
