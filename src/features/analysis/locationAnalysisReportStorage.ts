import type { LocationAnalysisReport } from './locationAnalysisReportApi'

const DATABASE_NAME = 'pingdom-consulting'
const DATABASE_VERSION = 1
const REPORT_STORE_NAME = 'location-analysis-reports'

type StoredReport = { pdfBytes: ArrayBuffer; filename: string }

const pendingWrites = new Map<string, Promise<void>>()

function reportKey(userId: number, sessionId: string) {
  return `${userId}:${sessionId}`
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
    const record = await new Promise<StoredReport | LocationAnalysisReport | undefined>((resolve, reject) => {
      const request = database
        .transaction(REPORT_STORE_NAME)
        .objectStore(REPORT_STORE_NAME)
        .get(key)

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    if (record === undefined) return null
    if (record && typeof record.filename === 'string') {
      if ('pdfBytes' in record && record.pdfBytes instanceof ArrayBuffer) {
        return { pdf: new Blob([record.pdfBytes], { type: 'application/pdf' }), filename: record.filename }
      }
      if ('pdf' in record && record.pdf instanceof Blob) return record
    }
    throw new Error('저장된 PDF 형식을 확인할 수 없습니다.')
  } finally {
    database.close()
  }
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
      change(transaction.objectStore(REPORT_STORE_NAME))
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
    const record: StoredReport = { pdfBytes: await report.pdf.arrayBuffer(), filename: report.filename }
    await writeReport(store => store.put(record, key))
  })
}

export function deleteLocationAnalysisReport(userId: number, sessionId: string) {
  const key = reportKey(userId, sessionId)
  return queueReportWrite(key, () => writeReport(store => store.delete(key)))
}
