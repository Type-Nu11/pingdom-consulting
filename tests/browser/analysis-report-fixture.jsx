import React, { useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AxiosError } from 'axios'
import { apiClient } from '../../src/features/api/apiClient'
import { useAnalysisReport } from '../../src/features/analysis/hooks/useAnalysisReport'
import { deleteLocationAnalysisReport, readLocationAnalysisReport, saveLocationAnalysisReport } from '../../src/features/analysis/locationAnalysisReportStorage'

window.reportQa = { requests: [], completions: 0, unexpected: [], reads: [], deferReads: false, downloads: [], revoked: [] }
const qa = window.reportQa
const nativeOpen = IDBFactory.prototype.open
IDBFactory.prototype.open = function (...args) {
  if (qa.blockStorage) throw new DOMException('Synthetic unavailable storage', 'SecurityError')
  return nativeOpen.apply(this, args)
}
const nativeGet = IDBObjectStore.prototype.get
IDBObjectStore.prototype.get = function (...args) {
  const request = nativeGet.apply(this, args)
  request.addEventListener('success', event => {
    if (!qa.deferReads || !request.onsuccess || String(args[0]).startsWith('bytes:')) return
    const handler = request.onsuccess
    request.onsuccess = null
    qa.reads.push(() => handler.call(request, event))
  }, { once: true })
  return request
}
const nativePut = IDBObjectStore.prototype.put
IDBObjectStore.prototype.put = function (...args) {
  if (qa.rejectNextBlob && args[0]?.pdf instanceof Blob) {
    qa.rejectNextBlob = false
    throw new DOMException('Synthetic Blob storage failure', 'DataCloneError')
  }
  const request = nativePut.apply(this, args)
  if (qa.abortNextWrite) {
    qa.abortNextWrite = false
    const transaction = this.transaction
    request.addEventListener('success', () => transaction.abort(), { once: true })
  }
  return request
}

async function withReportStore(mode, action) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('pingdom-consulting', 1)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await action(db.transaction('location-analysis-reports', mode))
  } finally {
    db.close()
  }
}

function seedLegacyReport(userId, sessionId, filename) {
  return withReportStore('readwrite', tx => new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error)
    tx.objectStore('location-analysis-reports').put({
      pdf: new Blob(['%PDF legacy'], { type: 'application/pdf' }), filename,
    }, `${userId}:${sessionId}`)
  }))
}

async function readLegacyDownload(userId, sessionId) {
  // Reproduce the previous version's key lookup and object URL creation.
  const record = await withReportStore('readonly', tx => new Promise((resolve, reject) => {
    const request = tx.objectStore('location-analysis-reports').get(`${userId}:${sessionId}`)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
  if (!record) return null
  const url = URL.createObjectURL(record.pdf)
  try {
    return { filename: record.filename, content: await record.pdf.text() }
  } finally {
    URL.revokeObjectURL(url)
  }
}

function fetchPdf() {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('GET', '/report-pdf-qa')
    xhr.responseType = 'blob'
    xhr.onload = () => xhr.status === 200 ? resolve(xhr.response) : reject(new Error('Synthetic PDF fetch failed'))
    xhr.onerror = () => reject(new Error('Synthetic PDF fetch failed'))
    xhr.send()
  })
}
const nativeClick = HTMLAnchorElement.prototype.click
HTMLAnchorElement.prototype.click = function () {
  if (!this.download) return nativeClick.call(this)
  qa.downloads.push({ filename: this.download, href: this.href, attached: this.isConnected })
}
const nativeRevoke = URL.revokeObjectURL
URL.revokeObjectURL = url => { qa.revoked.push(url); nativeRevoke(url) }
apiClient.defaults.adapter = config => new Promise((resolve, reject) => {
  if (config.url !== '/analysis/reports/location') {
    qa.unexpected.push(config.url); reject(new Error('Unexpected synthetic request')); return
  }
  qa.requests.push({
    config, payload: JSON.parse(config.data), signal: config.signal,
    resolve(filename = 'synthetic.pdf') {
      resolve({ config, data: new Blob(['%PDF-1.4 synthetic'], { type: 'application/pdf' }), status: 200, statusText: 'OK', headers: filename ? { 'content-disposition': `attachment; filename="${filename}"` } : {} })
    },
    reject(status = 502, code) {
      reject(new AxiosError('Synthetic failure', 'ERR_BAD_RESPONSE', config, {}, { config, status, data: { code }, headers: {} }))
    },
    timeout() { reject(new AxiosError('Synthetic timeout', 'ECONNABORTED', config)) },
  })
}).finally(() => { qa.completions += 1 })

function Session({ userId, switchAccount, unmount }) {
  const [activeSessionId, setActiveSessionId] = useState('session-a')
  const [confirmed, setConfirmed] = useState(false)
  const [typewriterComplete, setTypewriterComplete] = useState(false)
  const report = useAnalysisReport({ userId, activeSessionId, initialLoadingDelay: 1500 })
  const { analysisProgressStage, scheduleAnalysisLoading } = report
  useEffect(() => {
    if (analysisProgressStage !== 'message' || !typewriterComplete) return
    return scheduleAnalysisLoading()
  }, [analysisProgressStage, typewriterComplete, scheduleAnalysisLoading])
  useLayoutEffect(() => {
    qa.state = { userId, activeSessionId, confirmed, submitting: report.isSubmittingAnalysisReport,
      error: report.analysisReportSubmissionError, filename: report.locationAnalysisReport?.filename ?? null,
      stage: analysisProgressStage, storageIssue: report.reportStorageIssue, deletionFailed: report.reportDeletionFailed }
    const reset = () => {
      report.cancelAnalysisReport(); report.clearAnalysisProgressMessageTimer(); report.resetAnalysisReportState()
      setConfirmed(false); setTypewriterComplete(false)
    }
    qa.actions = {
      submit() {
        void report.submitAnalysisReport(() => ({ region: '합성 지역', category: '카페', targetCustomerGroup: '20대', operatingHours: '평일 09:00~18:00', email: `synthetic-${userId}@example.invalid`, privacyConsent: true }), () => setConfirmed(true), () => setConfirmed(false))
      },
      reset, cancel: report.cancelAnalysisReport, clearError: report.clearAnalysisReportError,
      select(id) { reset(); setActiveSessionId(id) },
      finishTypewriter() { setTypewriterComplete(true) },
      download: report.downloadAnalysisReport, delete: report.deleteReport,
      seed(id, sessionId, filename) { return saveLocationAnalysisReport(id, sessionId, { pdf: new Blob(['%PDF synthetic']), filename }) },
      seedLegacy: seedLegacyReport,
      readLegacyDownload,
      async saveHttpPdf(id, sessionId) { await saveLocationAnalysisReport(id, sessionId, { pdf: await fetchPdf(), filename: 'http.pdf' }) },
      async deleteDuringSave(id, sessionId) {
        const pdf = new Blob(['%PDF synthetic'])
        let release, beginConversion
        const wait = new Promise(resolve => { release = resolve })
        const conversionStarted = new Promise(resolve => { beginConversion = resolve })
        const convert = pdf.arrayBuffer.bind(pdf)
        pdf.arrayBuffer = async () => { beginConversion(); await wait; return convert() }
        qa.rejectNextBlob = true
        const save = saveLocationAnalysisReport(id, sessionId, { pdf, filename: 'pending.pdf' })
        await conversionStarted
        const deleteSaved = deleteLocationAnalysisReport(id, sessionId)
        release()
        await Promise.all([save, deleteSaved])
      },
      async storedContent(id, sessionId) {
        const item = await readLocationAnalysisReport(id, sessionId)
        return item ? { filename: item.filename, type: item.pdf.type, content: await item.pdf.text() } : null
      },
      async stored(id, sessionId) { return (await readLocationAnalysisReport(id, sessionId))?.filename ?? null },
      switchAccount, unmount,
    }
  })
  return <p role="status">Synthetic report account {userId}</p>
}
function Fixture() {
  const [userId, setUserId] = useState(901)
  const [mounted, setMounted] = useState(true)
  return mounted ? <Session key={userId} userId={userId} switchAccount={setUserId} unmount={() => setMounted(false)} /> : <p>Unmounted</p>
}
createRoot(document.getElementById('root')).render(<React.StrictMode><Fixture /></React.StrictMode>)
