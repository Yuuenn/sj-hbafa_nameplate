import { woff2 } from 'fonteditor-core';

export async function loadSimSun(): Promise<ArrayBuffer> {
  const baseUrl = import.meta.env.BASE_URL;
  const response = await fetch(`${baseUrl}fonts/simsun.woff2`);
  if (!response.ok) throw new Error('备用宋体字体加载失败');
  await woff2.init(`${baseUrl}fonts/woff2.wasm`);
  const decoded = woff2.decode(await response.arrayBuffer());
  const copy = new Uint8Array(decoded.byteLength);
  copy.set(decoded);
  return copy.buffer;
}
