import styled from 'styled-components'
import { appColors } from '../../styles/theme'

export const DeleteDialogBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #15151d42;
`

export const DeleteDialog = styled.section`
  width: min(360px, 100%);
  padding: 24px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 20px 52px #14142036;
`

export const DeleteDialogTitle = styled.h2`
  margin: 0;
  color: ${appColors.strongText};
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.03em;
`

export const DeleteDialogDescription = styled.p`
  margin: 10px 0 0;
  color: ${appColors.softText};
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
`

export const DeleteDialogActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 24px;
`

export const DeleteDialogButton = styled.button`
  min-height: 36px;
  padding: 0 13px;
  border: 0;
  border-radius: 8px;
  background: #efeff1;
  color: ${appColors.text};
  font-size: 13px;
  font-weight: 500;

  &:hover {
    background: #e4e4e7;
  }

  &[data-danger='true'] {
    background: ${appColors.primary};
    color: #fff;
  }

  &[data-danger='true']:hover {
    background: ${appColors.primary};
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 2px;
  }
`
