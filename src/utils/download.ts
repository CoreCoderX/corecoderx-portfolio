/** Trigger a browser download for a same-origin file. */
export function downloadFile(url: string, filename: string) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

/** Trigger a download for a generated blob, revoking the object URL afterwards. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  downloadFile(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
