import { ChangeEvent, StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DEFAULT_NAMEPLATE_OPTIONS, NAMEPLATE_ASPECT_RATIO, NameplateOptions, PLAIN_NAMEPLATE_OPTIONS } from './pdf/nameplateOptions';
import { downloadNameplatesPdf, openNameplatesPdfForPrint } from './pdf/pdfActions';
import './styles.css';

type IconName = 'add' | 'batch' | 'clear' | 'close' | 'download' | 'print' | 'confirm';
const paths: Record<IconName, JSX.Element> = {
  add: <path d="M12 5v14M5 12h14" />,
  batch: <><path d="M8 6h11M8 12h11M8 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
  clear: <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" stroke="none" d="M10.5555 4C10.099 4 9.70052 4.30906 9.58693 4.75114L9.29382 5.8919H14.715L14.4219 4.75114C14.3083 4.30906 13.9098 4 13.4533 4H10.5555ZM16.7799 5.8919L16.3589 4.25342C16.0182 2.92719 14.8226 2 13.4533 2H10.5555C9.18616 2 7.99062 2.92719 7.64985 4.25342L7.22886 5.8919H4C3.44772 5.8919 3 6.33961 3 6.8919C3 7.44418 3.44772 7.8919 4 7.8919H4.10069L5.31544 19.3172C5.47763 20.8427 6.76455 22 8.29863 22H15.7014C17.2354 22 18.5224 20.8427 18.6846 19.3172L19.8993 7.8919H20C20.5523 7.8919 21 7.44418 21 6.8919C21 6.33961 20.5523 5.8919 20 5.8919H16.7799ZM17.888 7.8919H6.11196L7.30423 19.1057C7.3583 19.6142 7.78727 20 8.29863 20H15.7014C16.2127 20 16.6417 19.6142 16.6958 19.1057L17.888 7.8919ZM10 10C10.5523 10 11 10.4477 11 11V16C11 16.5523 10.5523 17 10 17C9.44772 17 9 16.5523 9 16V11C9 10.4477 9.44772 10 10 10ZM14 10C14.5523 10 15 10.4477 15 11V16C15 16.5523 14.5523 17 14 17C13.4477 17 13 16.5523 13 16V11C13 10.4477 13.4477 10 14 10Z" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  download: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M5 21h14" /></>,
  print: <><path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><path d="M7 14h10v7H7z" /></>,
  confirm: <path d="M5 12l4 4L19 6" />,
};

function Icon({ name }: { name: IconName }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

type NameEntry = { id: string; name: string };

const createEntryId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `name-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

type HoldClearButtonProps = {
  onClear: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
};

function HoldClearButton({ onClear, disabled = false, label = '清空名单', className = '' }: HoldClearButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const completed = useRef(false);
  const onClearRef = useRef(onClear);
  onClearRef.current = onClear;

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  const complete = () => {
    timer.current = null;
    completed.current = true;
    setHolding(false);
    onClearRef.current();
  };

  const start = () => {
    if (disabled || timer.current !== null) return;
    completed.current = false;
    setHolding(true);
    timer.current = window.setTimeout(complete, 500);
  };

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    const cancelWhenHidden = () => { if (document.hidden) cancel(); };
    document.addEventListener('visibilitychange', cancelWhenHidden);
    window.addEventListener('blur', cancel);
    return () => {
      document.removeEventListener('visibilitychange', cancelWhenHidden);
      window.removeEventListener('blur', cancel);
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    start();
  };
  const handlePointerEnd = () => cancel();
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
      event.preventDefault();
      start();
    }
  };
  const handleKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      cancel();
    }
  };
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (completed.current) completed.current = false;
  };

  return <button
    type="button"
    className={`hold-clear${holding ? ' hold-clear-holding' : ''}${className ? ` ${className}` : ''}`}
    disabled={disabled}
    aria-label={`${label}，长按 0.5 秒执行`}
    onPointerDown={handlePointerDown}
    onPointerUp={handlePointerEnd}
    onPointerCancel={handlePointerEnd}
    onLostPointerCapture={handlePointerEnd}
    onKeyDown={handleKeyDown}
    onKeyUp={handleKeyUp}
    onClick={handleClick}
  ><span className="hold-clear-progress" aria-hidden="true" /><span className="hold-clear-content"><Icon name="clear" />{label}</span></button>;
}

const units = (value: string) => [...value].reduce((total, char) => total + (char.charCodeAt(0) > 127 ? 2 : 1), 0);
const limitName = (value: string) => [...value].reduce((result, char) => units(result + char) <= 12 ? result + char : result, '');
const percent = (value: number) => `${Math.round(value * 100)}%`;
const formatTextPosition = (value: number) => {
  if (Math.abs(value) < 0.01) return '居中';
  return value > 0 ? `向上 ${Math.round(value * 100)}%` : `向下 ${Math.round(Math.abs(value) * 100)}%`;
};

async function prepareBackground(file: File) {
  if (!['image/jpeg', 'image/png'].includes(file.type)) throw new Error('请选择 JPEG 或 PNG 图片');
  if (file.size > 10 * 1024 * 1024) throw new Error('背景图片不能超过 10 MB');
  const image = await createImageBitmap(file);
  try {
    const width = 2338;
    const height = Math.round(width / NAMEPLATE_ASPECT_RATIO);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('当前浏览器无法处理背景图片');
    const sourceRatio = image.width / image.height;
    let sourceX = 0, sourceY = 0, sourceWidth = image.width, sourceHeight = image.height;
    if (sourceRatio > NAMEPLATE_ASPECT_RATIO) {
      sourceWidth = image.height * NAMEPLATE_ASPECT_RATIO;
      sourceX = (image.width - sourceWidth) / 2;
    } else {
      sourceHeight = image.width / NAMEPLATE_ASPECT_RATIO;
      sourceY = (image.height - sourceHeight) / 2;
    }
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const bytes = await (await fetch(dataUrl)).arrayBuffer();
    return { bytes, dataUrl, name: file.name };
  } finally {
    image.close();
  }
}

function PreviewName({ name, style }: { name: string; style: React.CSSProperties }) {
  const text = useRef<SVGTextElement>(null);
  const [matrix, setMatrix] = useState('matrix(1 0 0 1 0 0)');

  useLayoutEffect(() => {
    let cancelled = false;
    const measure = async () => {
      await document.fonts.load('100px "Nameplate SimSun"', name);
      if (cancelled || !text.current) return;
      const bounds = text.current.getBBox();
      if (bounds.width <= 0 || bounds.height <= 0) return;
      const scaleX = 100 / bounds.width;
      const scaleY = 100 / bounds.height;
      setMatrix(`matrix(${scaleX} 0 0 ${scaleY} ${-bounds.x * scaleX} ${-bounds.y * scaleY})`);
    };
    void measure();
    return () => { cancelled = true; };
  }, [name]);

  return <svg className="preview-name" viewBox="0 0 100 100" preserveAspectRatio="none" style={style} aria-hidden="true"><text ref={text} x="0" y="0" transform={matrix}>{name}</text></svg>;
}

function App() {
  const [names, setNames] = useState<NameEntry[]>(() => [{ id: createEntryId(), name: '' }]);
  const [options, setOptions] = useState<NameplateOptions>(PLAIN_NAMEPLATE_OPTIONS);
  const [stylePanelOpen, setStylePanelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPrintNotice, setShowPrintNotice] = useState(false);
  const [showBatchEditor, setShowBatchEditor] = useState(false);
  const [batchNames, setBatchNames] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const nameListRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef(new Map<string, HTMLInputElement>());
  const deleteTimer = useRef<number | null>(null);
  const pendingFocusId = useRef<string | null>(null);
  const validNames = () => names.map(entry => entry.name.trim()).filter(Boolean);
  const namedCount = names.filter(entry => entry.name.trim()).length;
  const previewName = validNames()[0] || '张三';
  const previewBackground = options.background?.dataUrl ?? `${import.meta.env.BASE_URL}images/nameplate-background.jpg`;
  const previewTextHeight = 69.82 * options.textScale;
  const previewMaximumOffset = Math.max(0, (100 - previewTextHeight) / 2 - 5.32);
  const previewTextTop = 50 - previewMaximumOffset * options.textVerticalPosition;

  useEffect(() => {
    if (!showPrintNotice && !showBatchEditor) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setShowPrintNotice(false); setShowBatchEditor(false); }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', close);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', close); };
  }, [showPrintNotice, showBatchEditor]);

  const clearPendingDelete = () => {
    if (deleteTimer.current !== null) window.clearTimeout(deleteTimer.current);
    deleteTimer.current = null;
    setPendingDeleteId(null);
  };

  useEffect(() => () => {
    if (deleteTimer.current !== null) window.clearTimeout(deleteTimer.current);
  }, []);

  useEffect(() => {
    const cancelOutsideList = (event: PointerEvent) => {
      if (!nameListRef.current?.contains(event.target as Node)) clearPendingDelete();
    };
    document.addEventListener('pointerdown', cancelOutsideList, true);
    return () => document.removeEventListener('pointerdown', cancelOutsideList, true);
  }, []);

  useEffect(() => {
    const id = pendingFocusId.current;
    if (!id) return;
    pendingFocusId.current = null;
    requestAnimationFrame(() => {
      const input = inputRefs.current.get(id);
      input?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      input?.focus();
    });
  }, [names.length]);

  const addPerson = () => {
    const id = createEntryId();
    pendingFocusId.current = id;
    clearPendingDelete();
    setNames(current => [...current, { id, name: '' }]);
  };

  const update = (id: string, value: string) => {
    clearPendingDelete();
    setNames(current => current.map(entry => entry.id === id ? { ...entry, name: limitName(value) } : entry));
  };

  const clearNames = () => {
    clearPendingDelete();
    setNames([{ id: createEntryId(), name: '' }]);
  };

  const openBatch = () => { clearPendingDelete(); setBatchNames(names.map(entry => entry.name).join('\n')); setShowBatchEditor(true); };

  const applyBatch = () => {
    const next = batchNames.split(/\r?\n/).map(limitName);
    const entries = next.some(name => name.trim())
      ? next.map((name, index) => ({ id: names[index]?.id ?? createEntryId(), name }))
      : [{ id: createEntryId(), name: '' }];
    clearPendingDelete();
    setNames(entries);
    setShowBatchEditor(false);
  };

  const handleDelete = (id: string) => {
    if (pendingDeleteId === id) {
      if (deleteTimer.current !== null) window.clearTimeout(deleteTimer.current);
      deleteTimer.current = null;
      setPendingDeleteId(null);
      setNames(current => current.length === 1
        ? [{ ...current[0], name: '' }]
        : current.filter(entry => entry.id !== id));
      return;
    }
    if (deleteTimer.current !== null) window.clearTimeout(deleteTimer.current);
    setPendingDeleteId(id);
    deleteTimer.current = window.setTimeout(() => {
      deleteTimer.current = null;
      setPendingDeleteId(current => current === id ? null : current);
    }, 3000);
  };
  const selectBackground = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const background = await prepareBackground(file);
      setOptions(current => ({ ...current, background, backgroundEnabled: true }));
    } catch (error) {
      console.error('背景图片处理失败', error);
      event.target.value = '';
    } finally { setBusy(false); }
  };
  const toggleStylePanel = () => {
    const nextOpen = !stylePanelOpen;
    setStylePanelOpen(nextOpen);
    setOptions(nextOpen ? DEFAULT_NAMEPLATE_OPTIONS : PLAIN_NAMEPLATE_OPTIONS);
    if (fileInput.current) fileInput.current.value = '';
  };
  const generate = async () => {
    const valid = validNames();
    if (!valid.length) return;
    setBusy(true);
    try { await downloadNameplatesPdf(valid, options); }
    catch (error) { console.error('生成 PDF 失败', error); }
    finally { setBusy(false); }
  };
  const requestPrint = () => { if (!validNames().length) return; setShowPrintNotice(true); };
  const confirmPrint = async () => {
    setShowPrintNotice(false); setBusy(true);
    try { await openNameplatesPdfForPrint(validNames(), options); }
    catch (error) { console.error('打印 PDF 失败', error); }
    finally { setBusy(false); }
  };

  return <main>
    <header><h1>桌签制作</h1><p>人员姓名最长6个汉字或12个英文字母</p></header>
    <section>
      <div className="toolbar"><div className="toolbar-heading"><h2>参会人员</h2><p>目前参会人员为{namedCount}人</p></div><HoldClearButton onClear={clearNames} disabled={!namedCount} /></div>
      <div className="name-list" ref={nameListRef}>{names.map((entry, index) => {
        const number = String(index + 1).padStart(2, '0');
        const pending = pendingDeleteId === entry.id;
        return <div className="row" key={entry.id}><span className="row-index" aria-hidden="true">{number}</span><input ref={input => { if (input) inputRefs.current.set(entry.id, input); else inputRefs.current.delete(entry.id); }} id={`name-${entry.id}`} aria-label={`参会人员 ${number}`} value={entry.name} placeholder="请输入参会人员姓名" onChange={event => update(entry.id, event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addPerson(); } }} /><button type="button" className={`delete${pending ? ' delete-pending' : ''}`} onClick={() => handleDelete(entry.id)} aria-label={pending ? `确认删除人员 ${number}` : `准备删除人员 ${number}`} title={pending ? '再次点击确认删除' : '点击后再次确认删除'}><Icon name={pending ? 'clear' : 'close'} /></button></div>;
      })}</div>
      <div className="actions"><div className="action-group"><button className="add-person" onClick={addPerson}><Icon name="add" />添加参会人员</button><button onClick={openBatch}><Icon name="batch" />批量填写/修改</button><button className={`style-toggle${stylePanelOpen ? ' style-toggle-active' : ''}`} aria-pressed={stylePanelOpen} onClick={toggleStylePanel}>自定义桌签样式</button></div><div className="action-group action-group-right"><button className="primary" disabled={busy} onClick={generate}><Icon name="download" />{busy ? '处理中…' : '生成 PDF'}</button><button disabled={busy} onClick={requestPrint}><Icon name="print" />打印 PDF</button></div></div>

      {stylePanelOpen && <div className="style-panel style-panel-open">
        <div className="style-panel-heading"><div><h2>桌签样式</h2><p>打开后可调整背景、姓名大小和上下位置</p></div></div>
        <div className="style-editor">
          <div className="style-controls">
            <div className="background-picker"><label className="file-button">选择背景图片<input ref={fileInput} type="file" accept="image/jpeg,image/png" onChange={selectBackground} disabled={busy} /></label></div>
            <p className="control-hint">支持 JPEG、PNG，最大 10 MB；推荐尺寸 2338 × 1110 px，约 300 DPI；图片将自动居中裁剪</p>
            <label className="range-control"><span><strong>背景大小</strong><output>{percent(options.backgroundScale)}</output></span><input type="range" min="0.75" max="1.25" step="0.05" value={options.backgroundScale} onChange={event => setOptions(current => ({ ...current, backgroundScale: Number(event.target.value) }))} /></label>
            <label className="range-control"><span><strong>姓名大小</strong><output>{percent(options.textScale)}</output></span><input type="range" min="0.5" max="1" step="0.05" value={options.textScale} onChange={event => setOptions(current => ({ ...current, textScale: Number(event.target.value) }))} /></label>
            <div className="range-control"><span><strong>姓名位置</strong><span className="position-output"><output>{formatTextPosition(options.textVerticalPosition)}</output><button type="button" onClick={() => setOptions(current => ({ ...current, textVerticalPosition: 0 }))}>居中</button></span></span><input aria-label="姓名位置" type="range" min="-1" max="1" step="0.05" value={options.textVerticalPosition} onChange={event => setOptions(current => ({ ...current, textVerticalPosition: Number(event.target.value) }))} /></div>
          </div>
          <div className="preview-area"><div className="nameplate-preview" aria-label="桌签单框预览"><img src={previewBackground} alt="" style={{ opacity: options.backgroundEnabled ? 1 : 0, transform: `translate(-50%, -50%) scale(${options.backgroundScale})` }} /><PreviewName name={previewName} style={{ top: `${previewTextTop}%`, width: `${76.37 * options.textScale}%`, height: `${previewTextHeight}%` }} /></div><span>单框预览，文字与边框保留至少 5 mm 安全距离</span></div>
        </div>
      </div>}
    </section>
    {showBatchEditor && <div className="dialog-backdrop" role="presentation"><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="batch-title"><h2 id="batch-title">批量填写/修改</h2><p className="dialog-hint">每行填写1名参会人员，最长6个汉字或12个英文字母</p><textarea autoFocus value={batchNames} onChange={event => setBatchNames(event.target.value)} placeholder={'张三\n李四\nWang Wu'} /><div className="dialog-actions dialog-actions-spread"><HoldClearButton onClear={() => setBatchNames('')} disabled={!batchNames} label="清空内容" /><div className="dialog-actions"><button onClick={() => setShowBatchEditor(false)}><Icon name="close" />取消</button><button className="primary" onClick={applyBatch}><Icon name="confirm" />应用</button></div></div></div></div>}
    {showPrintNotice && <div className="dialog-backdrop" role="presentation"><div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="print-title"><h2 id="print-title">打印前请确认</h2><p>请在打印窗口的“缩放”相关选项中选择“按实际大小打印”或“100%”，不要选择“适合页面”，以免实际桌签大小与规格不一致</p><div className="dialog-actions"><button onClick={() => setShowPrintNotice(false)}><Icon name="close" />取消</button><button className="primary" autoFocus onClick={confirmPrint}><Icon name="print" />我知道了，继续打印</button></div></div></div>}
  </main>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
