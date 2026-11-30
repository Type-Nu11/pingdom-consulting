import type { LocationAnalysisReport } from './locationAnalysisReportApi'

const DATABASE_NAME = 'pingdom-consulting'
const DATABASE_VERSION = 1
const REPORT_STORE_NAME = 'location-analysis-reports'

type StoredPdfBytes = { pdfBytes: ArrayBuffer; filename: string }

const pendingWrites = new Map<string, Promise<void>>()

function reportKey(userId: number, sessionId: string) {
  return `${userId}:${sessionId}`
}

function byteReportKey(key: string) {
  // Older versions only look up the Blob key. Never put bytes at that key.
  return `bytes:${key}`
}

function openReportDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION)

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(REPORT_STORE_NAME)) {
        request.result.createObjectStore(REPORT_STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function readLocationAnalysisReport(
  userId: number,
  sessionId: string,
): Promise<LocationAnalysisReport | null> {
  const key = reportKey(userId, sessionId)
  await pendingWrites.get(key)?.catch(() => undefined)
  const database = await openReportDatabase()

  try {
    const store = database.transaction(REPORT_STORE_NAME).objectStore(REPORT_STORE_NAME)
    // Read as one snapshot; prefer a Blob if an older build saved this session.
    const [report, bytes] = await Promise.all([
      readRecord<LocationAnalysisReport>(store, key),
      readRecord<StoredPdfBytes>(store, byteReportKey(key)),
    ])
    if (report?.pdf instanceof Blob && typeof report.filename === 'string') return report
    if (bytes?.pdfBytes instanceof ArrayBuffer && typeof bytes.filename === 'string') {
      return { pdf: new Blob([bytes.pdfBytes], { type: 'application/pdf' }), filename: bytes.filename }
    }
    if (report === undefined && bytes === undefined) return null
    throw new Error('저장된 PDF 형식을 확인할 수 없습니다.')
  } finally {
    database.close()
  }
}

function readRecord<T>(store: IDBObjectStore, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const request = store.get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function queueReportWrite(key: string, write: () => Promise<void>) {
  // A delete started during PDF conversion must run after the pending write.
  const previous = pendingWrites.get(key)?.catch(() => undefined) ?? Promise.resolve()
  const pending = previous.then(write).finally(() => {
    if (pendingWrites.get(key) === pending) pendingWrites.delete(key)
  })
  pendingWrites.set(key, pending)
  return pending
}

async function writeReport(change: (store: IDBObjectStore) => void) {
  const database = await openReportDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(REPORT_STORE_NAME, 'readwrite')
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error ?? new DOMException('PDF 저장소 작업이 취소되었습니다.', 'AbortError'))
      try {
        change(transaction.objectStore(REPORT_STORE_NAME))
      } catch (error) {
        transaction.abort()
        reject(error)
      }
    })
  } finally {
    database.close()
  }
}

export function saveLocationAnalysisReport(
  userId: number,
  sessionId: string,
  report: LocationAnalysisReport,
) {
  const key = reportKey(userId, sessionId)
  return queueReportWrite(key, async () => {
    const fallbackKey = byteReportKey(key)
    try {
      await writeReport(store => {
        store.put(report, key)
        store.delete(fallbackKey)
      })
      return
    } catch (error) {
      // WebKit's non-persistent storage can reject Blob writes with UnknownError.
      if (!(error instanceof DOMException) || !['UnknownError', 'DataCloneError'].includes(error.name)) throw error
    }
    const record: StoredPdfBytes = { pdfBytes: await report.pdf.arrayBuffer(), filename: report.filename }
    await writeReport(store => {
      store.put(record, fallbackKey)
      store.delete(key)
    })
  })
}

export function deleteLocationAnalysisReport(userId: number, sessionId: string) {
  const key = reportKey(userId, sessionId)
  return queueReportWrite(key, () => writeReport(store => {
    store.delete(key)
    store.delete(byteReportKey(key))
  }))
}
