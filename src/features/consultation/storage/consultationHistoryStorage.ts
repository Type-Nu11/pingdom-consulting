import type { ConsultationHistory, ConsultationSession } from '../model/consultation.types'

const CONSULTATION_HISTORY_STORAGE_KEY = 'pingdom-ai-consultation-history-v1'

export function readConsultationHistory(userId: number, onUnavailable?: () => void): ConsultationHistory {
  try {
    const storedHistory = window.localStorage.getItem(
      `${CONSULTATION_HISTORY_STORAGE_KEY}:${userId}`,
    )

    if (!storedHistory) {
      return { activeSessionId: null, sessions: [] }
    }

    const parsedHistory: unknown = JSON.parse(storedHistory)

    if (
      !parsedHistory ||
      typeof parsedHistory !== 'object' ||
      !Array.isArray((parsedHistory as ConsultationHistory).sessions)
    ) {
      onUnavailable?.()
      return { activeSessionId: null, sessions: [] }
    }

    const sessions = (parsedHistory as ConsultationHistory).sessions.filter(
      (session): session is ConsultationSession =>
        typeof session?.id === 'string' &&
        typeof session.title === 'string' &&
        typeof session.createdAt === 'number' &&
        typeof session.updatedAt === 'number' &&
        (typeof session.submittedPrompt === 'string' ||
          session.submittedPrompt === null),
    )
    if (sessions.length !== (parsedHistory as ConsultationHistory).sessions.length) {
      onUnavailable?.()
    }

    return {
      activeSessionId:
        typeof (parsedHistory as ConsultationHistory).activeSessionId === 'string'
          ? (parsedHistory as ConsultationHistory).activeSessionId
          : null,
      sessions,
    }
  } catch {
    onUnavailable?.()
    return { activeSessionId: null, sessions: [] }
  }
}

export function writeConsultationHistory(history: ConsultationHistory, userId: number) {
  try {
    window.localStorage.setItem(
      `${CONSULTATION_HISTORY_STORAGE_KEY}:${userId}`,
      JSON.stringify(history),
    )
    return true
  } catch {
    return false
  }
}
