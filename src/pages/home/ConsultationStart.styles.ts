import styled from 'styled-components'
import { appColors } from '../../styles/theme'

export const EmptyState = styled.section`
  position: relative;
  z-index: 1;
  width: min(760px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: auto;
  text-align: center;
  transform: translateY(5vh);

  > h1,
  > p,
  > section {
    transition:
      opacity 420ms ease,
      transform 420ms ease;
  }

  @media (max-height: 640px) {
    transform: none;
  }

  &[data-leaving='true'] {
    pointer-events: none;
  }

  &[data-leaving='true'] > h1,
  &[data-leaving='true'] > p,
  &[data-leaving='true'] > section {
    opacity: 0;
    transform: translateY(-16px);
  }

  @media (prefers-reduced-motion: reduce) {
    > h1,
    > p,
    > section {
      transition: none;
    }
  }
`

export const MessageTitle = styled.h1`
  margin: 0;
  color: ${appColors.strongText};
  font-size: clamp(25px, 3vw, 31px);
  font-weight: 500;
  letter-spacing: -0.045em;
  line-height: 1.35;
`

export const MessageText = styled.p`
  max-width: 590px;
  margin: 12px auto 0;
  color: ${appColors.muted};
  font-size: 15px;
  letter-spacing: -0.025em;
  line-height: 1.7;

  @media (max-width: 520px) {
    max-width: 310px;
    font-size: 14px;
  }

  @media (max-height: 640px) {
    margin-top: 6px;
  }
`

export const StarterPromptSection = styled.section`
  width: min(760px, 100%);
  margin-top: 14px;
  padding: 6px;
  border: 1px solid #ffffff;
  border-radius: 18px;
  background: #ffffff9c;
  box-shadow: 0 12px 28px #00000008;
  text-align: left;

  @media (max-height: 640px) {
    margin-top: 10px;
  }
`

export const StarterPromptList = styled.div`
  display: grid;
  gap: 2px;
`

export const StarterPromptButton = styled.button`
  max-width: 100%;
  min-height: 46px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: ${appColors.muted};
  font-size: 16px;
  font-weight: 400;
  letter-spacing: -0.025em;
  line-height: 1.55;
  text-align: left;
  transition:
    background 150ms ease,
    color 150ms ease,
    transform 150ms ease;

  &:hover {
    background: ${appColors.primaryTint};
    color: ${appColors.text};
  }

  &:active {
    transform: scale(0.985);
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 2px;
  }
`

export const StarterPromptIcon = styled.span`
  width: 18px;
  height: 18px;
  flex: none;
  display: grid;
  place-items: center;
  color: ${appColors.softText};

  svg {
    width: 100%;
    height: 100%;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.65;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
`
