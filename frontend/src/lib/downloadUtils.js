/**
 * Cross-browser client-side blob download trigger.
 */
export function downloadBlob(blob, filename) {
  if (typeof window === 'undefined') return;
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function downloadText(text, filename, mimeType = 'text/plain') {
  const blob = new Blob([text], { type: mimeType });
  downloadBlob(blob, filename);
}

export function downloadJson(data, filename = 'codexa-export.json') {
  const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  downloadText(content, filename, 'application/json');
}
