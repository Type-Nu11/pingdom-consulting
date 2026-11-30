import { useState, type FormEvent } from 'react'
import {
  OPERATING_DAYS,
  type OperatingDays,
  type OperatingHours,
} from '../../features/consultation/model/operatingHours.types'
import { OPERATING_TIME_OPTIONS } from '../../features/consultation/model/operatingHoursOptions'
import { StageHeader, StageTitle, StageBadge, StageForm, StageConfirmButton, PanelError } from '../../styles/consultationUi'
import * as S from './OperatingHoursPanel.styles'

type OperatingHoursPanelProps = {
  confirmedOperatingHours: OperatingHours | null
  onConfirm: (operatingHours: OperatingHours) => void
}

export default function OperatingHoursPanel({
  confirmedOperatingHours,
  onConfirm,
}: OperatingHoursPanelProps) {
  const [startTime, setStartTime] = useState(
    confirmedOperatingHours?.startTime ?? '',
  )
  const [endTime, setEndTime] = useState(
    confirmedOperatingHours?.endTime ?? '',
  )
  const [operatingDays, setOperatingDays] = useState<OperatingDays>(
    confirmedOperatingHours?.operatingDays ?? '평일',
  )
  const [activeTimeField, setActiveTimeField] = useState<'start' | 'end' | null>(
    null,
  )
  const isConfirmed = confirmedOperatingHours !== null
  const hasInvalidTimeRange = Boolean(
    startTime && endTime && startTime >= endTime,
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!startTime || !endTime || hasInvalidTimeRange || isConfirmed) {
      return
    }

    onConfirm({ operatingDays, startTime, endTime })
  }

  function selectTime(time: string) {
    if (activeTimeField === 'start') {
      setStartTime(time)
      setActiveTimeField('end')
      return
    }

    if (activeTimeField === 'end') {
      setEndTime(time)
      setActiveTimeField(null)
    }
  }

  return (
    <S.OperatingHoursPanel data-confirmed={isConfirmed}>
      <StageHeader>
        <StageTitle>주요 운영 시간대</StageTitle>
        <StageBadge>4단계</StageBadge>
      </StageHeader>

      <StageForm onSubmit={handleSubmit}>
        <S.OperatingHoursQuestion>
          언제부터 언제까지 운영할 계획인가요?
        </S.OperatingHoursQuestion>
        <S.OperatingHoursHelp>
          일반적으로 운영할 요일과 시작·종료 시간을 선택해 주세요.
        </S.OperatingHoursHelp>

        <S.OperatingDaysField>
          <S.OperatingDaysLabel>운영 요일</S.OperatingDaysLabel>
          <S.OperatingDaysOptions aria-label="운영 요일 선택">
            {OPERATING_DAYS.map((days) => (
              <S.OperatingDayOption
                key={days}
                type="button"
                data-selected={operatingDays === days}
                aria-pressed={operatingDays === days}
                onClick={() => setOperatingDays(days)}
                disabled={isConfirmed}
              >
                {days}
              </S.OperatingDayOption>
            ))}
          </S.OperatingDaysOptions>
        </S.OperatingDaysField>

        <S.TimeFieldGrid>
          <S.TimeFieldButton
            type="button"
            data-active={activeTimeField === 'start'}
            data-selected={Boolean(startTime)}
            aria-expanded={activeTimeField === 'start'}
            onClick={() =>
              setActiveTimeField((currentField) =>
                currentField === 'start' ? null : 'start',
              )
            }
            disabled={isConfirmed}
          >
            <span>시작</span>
            <strong>{startTime || '시간 선택'}</strong>
          </S.TimeFieldButton>

          <S.TimeRangeConnector aria-hidden="true">→</S.TimeRangeConnector>

          <S.TimeFieldButton
            type="button"
            data-active={activeTimeField === 'end'}
            data-selected={Boolean(endTime)}
            aria-expanded={activeTimeField === 'end'}
            onClick={() =>
              setActiveTimeField((currentField) =>
                currentField === 'end' ? null : 'end',
              )
            }
            disabled={isConfirmed}
          >
            <span>종료</span>
            <strong>{endTime || '시간 선택'}</strong>
          </S.TimeFieldButton>
        </S.TimeFieldGrid>

        {activeTimeField ? (
          <S.TimePicker>
            <S.TimePickerHeader>
              <strong>{activeTimeField === 'start' ? '시작 시간' : '종료 시간'} 선택</strong>
              <span>30분 단위</span>
            </S.TimePickerHeader>
            <S.TimeGrid aria-label={`${activeTimeField === 'start' ? '시작' : '종료'} 시간 선택`}>
              {(activeTimeField === 'start'
                ? OPERATING_TIME_OPTIONS.slice(0, -1)
                : OPERATING_TIME_OPTIONS
              ).map((time) => {
                const isSelected =
                  activeTimeField === 'start'
                    ? startTime === time
                    : endTime === time

                return (
                  <S.TimeOption
                    key={time}
                    type="button"
                    data-selected={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => selectTime(time)}
                  >
                    {time}
                  </S.TimeOption>
                )
              })}
            </S.TimeGrid>
          </S.TimePicker>
        ) : null}

        {hasInvalidTimeRange ? (
          <PanelError role="alert">
            종료 시간은 시작 시간보다 늦어야 합니다.
          </PanelError>
        ) : null}

        <StageConfirmButton
          type="submit"
          disabled={!startTime || !endTime || hasInvalidTimeRange || isConfirmed}
        >
          {isConfirmed ? '운영 시간 선택 완료' : '이 시간대로 선택'}
        </StageConfirmButton>
      </StageForm>
    </S.OperatingHoursPanel>
  )
}
