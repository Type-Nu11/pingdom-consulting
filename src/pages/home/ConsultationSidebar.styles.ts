import styled from 'styled-components'
import { appColors } from '../../styles/theme'
import { iconStroke } from './ConsultationControls.styles'

export const Sidebar = styled.aside`
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px 12px 12px;
  border-right: 1px solid #e9e9eb;
  background: ${appColors.surface};

  @media (max-width: 768px) {
    display: none;
  }
`

export const SidebarHeader = styled.div`
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
`

export const AccountPanel = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 4px 4px;
  border-top: 1px solid ${appColors.borderSoft};
`

export const AccountInfo = styled.div`
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  strong, span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  span { color: ${appColors.muted}; }
`

export const BrandLogo = styled.img`
  width: 168px;
  height: auto;
  display: block;
`

export const NewChatButton = styled.button`
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 24px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: #ececee;
  color: ${appColors.text};
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  transition: background 160ms ease;

  ${iconStroke}

  &:hover {
    background: #e4e4e6;
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 2px;
  }
`

export const SidebarContent = styled.div`
  min-height: 0;
  flex: 1;
  padding: 20px 10px 28px;
`

export const PinnedSection = styled.section`
  margin: 20px 10px 0;
`

export const PinnedLabel = styled.p`
  margin: 0;
  color: ${appColors.softText};
  font-size: 12px;
  font-weight: 500;
`

export const SidebarLabel = styled.p`
  margin: 0;
  color: ${appColors.softText};
  font-size: 12px;
  font-weight: 500;
`

export const EmptyHistory = styled.p`
  margin: 12px 0 0;
  color: ${appColors.muted};
  font-size: 13px;
  line-height: 1.55;
`

export const HistoryList = styled.div`
  display: grid;
  gap: 4px;
  margin-top: 12px;
`

export const HistoryItem = styled.div`
  position: relative;
  min-width: 0;
  min-height: 40px;
  display: flex;
  align-items: center;
  margin: 0 -8px;
  padding: 0 8px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: ${appColors.text};
  transition: background 160ms ease;

  &:hover {
    background: #ececee;
  }

  &:hover > div,
  &:focus-within > div {
    opacity: 1;
    pointer-events: auto;
  }
`

export const HistorySelectButton = styled.button`
  height: 40px;
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  text-align: left;

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: -2px;
  }
`

export const HistoryTitle = styled.strong`
  display: block;
  overflow: hidden;
  font-size: 13px;
  font-weight: 300;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
`

export const HistoryActions = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  margin-left: 8px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease;
`

export const HistoryMenuToggle = styled.button`
  width: 20px;
  height: 28px;
  display: grid;
  place-items: center;
  padding: 0 0 1px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: ${appColors.softText};
  font-family: Arial, sans-serif;
  font-size: 17px;
  font-weight: 300;
  letter-spacing: 0;
  line-height: 1;

  &:hover,
  &[aria-expanded='true'] {
    background: #dedee2;
    color: ${appColors.text};
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 1px;
  }
`

export const HistoryMenu = styled.div`
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 4;
  min-width: 124px;
  display: grid;
  padding: 5px;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 8px 22px #1b1b241f;
`

export const HistoryMenuItem = styled.button`
  padding: 8px 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: ${appColors.text};
  font-size: 12px;
  text-align: left;

  &:hover {
    background: #f1f1f3;
  }

  &[data-danger='true'] {
    color: ${appColors.primary};
  }
`

export const HistoryRenameForm = styled.form`
  height: 40px;
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
  padding: 0;
`

export const HistoryRenameInput = styled.input`
  box-sizing: border-box;
  width: 100%;
  height: 40px;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: ${appColors.text};
  font-size: 13px;
  font-weight: 300;
  letter-spacing: inherit;
  line-height: 1.4;

  &:focus {
    box-shadow: none;
  }
`
