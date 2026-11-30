import styled from 'styled-components'
import { appColors } from '../../styles/theme'

export const TargetCustomerPanel = styled.section`
  margin-top: 20px;
  overflow: hidden;
  border-radius: 20px;
  background: ${appColors.surface};
  box-shadow: 0 12px 34px #0000000a;
`

export const TargetCustomerQuestion = styled.p`
  margin: 0;
  color: ${appColors.strongText};
  font-size: clamp(18px, 2vw, 21px);
  font-weight: 500;
  letter-spacing: -0.04em;
  line-height: 1.4;
`

export const TargetCustomerHelp = styled.p`
  margin: 8px 0 0;
  color: ${appColors.muted};
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.6;
`

export const TargetCustomerGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  margin-top: 22px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`

export const TargetCustomerCard = styled.section`
  display: grid;
  align-content: space-between;
  gap: 22px;
  padding: 18px;
  border: 1px solid ${appColors.border};
  border-radius: 16px;
  background: ${appColors.surface};
  color: ${appColors.text};
  text-align: left;
`

export const CardHeader = styled.div`
  display: grid;
  gap: 7px;

  strong {
    color: ${appColors.strongText};
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.025em;
  }

  span {
    color: ${appColors.muted};
    font-size: 13px;
    letter-spacing: -0.02em;
    line-height: 1.55;
  }
`

export const OptionList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`

export const OptionButton = styled.button`
  min-height: 38px;
  padding: 0 12px;
  border: 1px solid ${appColors.border};
  border-radius: 12px;
  background: ${appColors.surface};
  color: ${appColors.text};
  font-size: 13px;
  font-weight: 500;
  transition:
    border-color 150ms ease,
    background 150ms ease,
    transform 150ms ease;

  &:hover:not(:disabled) {
    border-color: ${appColors.primarySoft};
    background: ${appColors.primaryTint};
  }

  &[data-selected='true'] {
    border-color: ${appColors.primary};
    background: #ff19560d;
    color: ${appColors.primary};
  }

  &:active:not(:disabled) {
    transform: scale(0.97);
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
  }

  &:disabled:not([data-selected='true']) {
    opacity: 0.55;
  }
`
