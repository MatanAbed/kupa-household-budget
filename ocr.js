/**
 * OCR מקומי לחלוטין (tesseract.js) — המודלים ארוזים בתוך האפליקציה,
 * כך שגם קובץ ה-HTML הבודד עובד בלי אינטרנט והתמונה לא יוצאת מהמחשב.
 */
let workerPromise

async function createLocalWorker(onProgress) {
  const [{ createWorker }, workerSrc, coreSrc, hebUrl] = await Promise.all([
    import('tesseract.js'),
    import('tesseract.js/dist/worker.min.js?raw').then((m) => m.default),
    import('tesseract.js-core/tesseract-core-lstm.wasm.js?raw').then((m) => m.default),
    import('../assets/ocr/heb.traineddata.gz?inline').then((m) => m.default),
  ])
  const b64 = hebUrl.slice(hebUrl.indexOf(',') + 1)
  // קוד שרץ בתוך ה-Worker לפני tesseract: מפנה את טעינת נתוני השפה לקובץ המקומי (הליבה מוטמעת ישירות ב-Worker)
  const prelude = `
    const __heb = ${JSON.stringify(b64)};
    const __fetch = self.fetch.bind(self);
    self.fetch = (u, o) => {
      if (String(u).includes('local-lang/heb.traineddata')) {
        const bin = atob(__heb); const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return Promise.resolve(new Response(arr));
      }
      return __fetch(u, o);
    };
  `
  const workerUrl = URL.createObjectURL(new Blob([prelude, '\n', coreSrc, '\nself.TesseractCore = TesseractCore;\n', workerSrc], { type: 'text/javascript' }))
  return createWorker('heb', 1, {
    workerPath: workerUrl,
    workerBlobURL: false,
    corePath: 'https://local-core/',
    langPath: 'https://local-lang',
    cacheMethod: 'none',
    gzip: true,
    logger: (m) => onProgress?.(m),
  })
}

export async function ocrImage(source, onProgress) {
  if (!workerPromise) workerPromise = createLocalWorker(onProgress).catch((e) => { workerPromise = null; throw e })
  const worker = await workerPromise
  const { data } = await worker.recognize(source)
  return data.text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
}

/** רינדור עמוד ראשון של PDF סרוק לתמונה ואז OCR */
export async function ocrPdf(file, getPdfjs, onProgress) {
  const pdfjs = await getPdfjs()
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const lines = []
  for (let p = 1; p <= Math.min(doc.numPages, 2); p++) {
    const page = await doc.getPage(p)
    const viewport = page.getViewport({ scale: 2.2 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width; canvas.height = viewport.height
    await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise
    lines.push(...(await ocrImage(canvas, onProgress)))
  }
  return lines
}
