import { StorageNotice } from '../../styles/consultationUi'

type ConsultationStorageFeedbackProps = {
  readFailed: boolean
  writeFailed: boolean
  reportStorageIssue: 'read' | 'save' | null
  reportDeletionFailed: boolean
}

export function ConsultationStorageFeedback({
  readFailed, writeFailed, reportStorageIssue, reportDeletionFailed,
}: ConsultationStorageFeedbackProps) {
  const historyNotice = readFailed
    ? '저장된 상담 일부를 불러오지 못했습니다. 기존 이력을 보호하기 위해 이 탭의 상담은 저장하지 않습니다.'
    : writeFailed
      ? '상담을 브라우저에 저장하지 못했습니다. 이 탭을 닫기 전에 필요한 내용을 따로 보관해 주세요.'
      : null
  const reportNotice = reportStorageIssue === 'read'
    ? '저장된 PDF를 불러오지 못했습니다. 브라우저 저장소 설정을 확인한 뒤 상담을 다시 열어 주세요.'
    : reportStorageIssue === 'save'
      ? 'PDF를 브라우저에 저장하지 못했습니다. 이 탭을 닫기 전에 PDF를 다운로드해 주세요.'
      : null

  return (
    <>
      {historyNotice ? <StorageNotice role="status">{historyNotice}</StorageNotice> : null}
      {reportNotice ? <StorageNotice role="status">{reportNotice}</StorageNotice> : null}
      {reportDeletionFailed ? (
        <StorageNotice role="status">상담은 삭제됐지만 브라우저에서 PDF를 지우지 못했습니다.</StorageNotice>
      ) : null}
    </>
  )
}
