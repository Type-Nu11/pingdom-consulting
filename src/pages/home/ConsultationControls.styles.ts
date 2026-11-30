import styled from 'styled-components'
import { appColors } from '../../styles/theme'

export const LogoutButton = styled.button`
  flex-shrink: 0;
  padding: 9px 10px;
  border: 1px solid ${appColors.border};
  border-radius: 9px;
  background: ${appColors.surface};
  color: ${appColors.muted};
  font-size: 12px;
  &:hover { background: ${appColors.surfaceLow}; }
  &:focus-visible { outline: 2px solid ${appColors.primary}; outline-offset: 2px; }
`

export const iconStroke = `
  svg {
    width: 19px;
    height: 19px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
`
