import styled, { css } from 'styled-components'
import { appColors } from './theme'

export const stepBadgeBase = css`
  min-height: 26px;
  display: inline-flex;
  align-items: center;
  padding: 5px 9px;
  border-radius: 999px;
  background: ${appColors.surfaceLow};
  color: ${appColors.muted};
  font-size: 12px;
  font-weight: 500;
`

export const StageHeader = styled.header`
  min-height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 22px;
  border-bottom: 1px solid ${appColors.borderSoft};
`

export const StageTitle = styled.h2`
  margin: 0;
  color: ${appColors.strongText};
  font-size: 15px;
  font-weight: 600;
`

export const StageBadge = styled.span`
  ${stepBadgeBase}
  min-width: 46px;
  justify-content: center;
`

export const StageForm = styled.form`
  padding: 24px;

  @media (max-width: 520px) {
    padding: 20px 16px;
  }
`

export const StageConfirmButton = styled.button`
  width: 100%;
  min-height: 52px;
  margin-top: 22px;
  padding: 0 18px;
  border: 0;
  border-radius: 14px;
  background: ${appColors.primary};
  color: ${appColors.primaryText};
  font-size: 14px;
  font-weight: 600;
  transition:
    background 150ms ease,
    transform 150ms ease;

  &:hover:not(:disabled) {
    background: ${appColors.primaryHover};
  }

  &:active:not(:disabled) {
    transform: scale(0.995);
  }

  &:disabled {
    background: #eeeeef;
    color: #b7b7bd;
    cursor: default;
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 2px;
  }
`

export const PanelError = styled.p`
  margin: 10px 0 0;
  color: ${appColors.primary};
  font-size: 13px;
`

export const StorageNotice = styled.p`
  margin: 0;
  padding: 10px 14px;
  border: 1px solid ${appColors.primarySoft};
  border-radius: 8px;
  background: ${appColors.primaryTint};
  color: ${appColors.text};
  font-size: 13px;
  line-height: 1.5;
  word-break: keep-all;
  overflow-wrap: anywhere;
`
