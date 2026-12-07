import { renderNameplates } from './renderNameplate';
import { NameplateOptions } from './nameplateOptions';

async function createPdfUrl(names: string[], options: NameplateOptions): Promise<string> {
  const bytes = await renderNameplates(names, options);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return URL.createObjectURL(new Blob([copy.buffer], { type: 'application/pdf' }));
}

export async function downloadNameplatesPdf(names: string[], options: NameplateOptions): Promise<void> {
  const url = await createPdfUrl(names, options);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nameplate.pdf';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function openNameplatesPdfForPrint(names: string[], options: NameplateOptions): Promise<void> {
  const preview = window.open('', '_blank');
  if (!preview) throw new Error('浏览器阻止了打印窗口，请允许本站打开弹出窗口');
  preview.document.title = '正在准备打印';
  preview.document.body.textContent = '正在生成桌签 PDF，请稍候…';
  try {
    const url = await createPdfUrl(names, options);
    preview.location.replace(url);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    preview.close();
    throw error;
  }
}
