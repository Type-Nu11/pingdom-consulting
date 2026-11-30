import { useState } from 'react'
import type { LocationSelection } from '../../features/location/location.types'
import { useLocationSelection } from '../../features/location/useLocationSelection'
import { useNaverLocationMap } from '../../features/location/useNaverLocationMap'
import * as S from './LocationSelectionPanel.styles'

const NAVER_MAP_CLIENT_ID = import.meta.env.VITE_NAVER_MAP_CLIENT_ID

type LocationSelectionPanelProps = {
  confirmedLocation: LocationSelection | null
  initialLocation?: LocationSelection | null
  onConfirm: (location: LocationSelection) => void
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m3 6 5-2 8 3 5-2v13l-5 2-8-3-5 2Z" />
      <path d="M8 4v13M16 7v13" />
    </svg>
  )
}

export default function LocationSelectionPanel({
  confirmedLocation,
  initialLocation = null,
  onConfirm,
}: LocationSelectionPanelProps) {
  const [isMapVisible, setIsMapVisible] = useState(false)
  const isConfirmed = confirmedLocation !== null
  const selection = useLocationSelection(NAVER_MAP_CLIENT_ID, initialLocation ?? confirmedLocation, isConfirmed)
  const { query, selectedLocation, lookup } = selection
  const displayedLocation = confirmedLocation ?? selectedLocation
  const { containerRef, mapStatus, focusLocation, clearMarker } = useNaverLocationMap({
    clientId: NAVER_MAP_CLIENT_ID,
    visible: isMapVisible,
    locked: isConfirmed,
    location: displayedLocation,
    onPointSelect: selection.selectMapPoint,
  })

  return (
    <S.LocationPanel data-confirmed={isConfirmed}>
      <S.LocationPanelHeader>
        <S.LocationPanelTitle>희망 장소</S.LocationPanelTitle>
        <S.LocationHeaderActions>
          <S.MapToggle
            type="button"
            aria-expanded={isMapVisible}
            onClick={() => {
              if (isMapVisible) selection.cancelMapLookup()
              setIsMapVisible(!isMapVisible)
            }}
          >
            <MapIcon />
            {isMapVisible ? '지도 닫기' : '지도 보기'}
          </S.MapToggle>
          <S.LocationStepBadge>2단계</S.LocationStepBadge>
        </S.LocationHeaderActions>
      </S.LocationPanelHeader>

      <S.LocationContent>
        <S.LocationQuestion>어디에서 가게를 열고 싶으신가요?</S.LocationQuestion>
        <S.LocationHelp>
          장소나 주소를 검색한 뒤 후보를 선택하거나 지도에서 위치를 직접
          지정해 주세요.
        </S.LocationHelp>

        <S.LocationSearchArea>
          <S.LocationSearchForm onSubmit={event => {
            event.preventDefault()
            void selection.search()
          }} role="search">
            <S.LocationSearchInput
              value={confirmedLocation?.displayName ?? query}
              onChange={event => {
                selection.changeQuery(event.currentTarget.value)
                clearMarker()
              }}
              placeholder="예: 성수동 카페거리, 서울숲, 수원역"
              aria-label="희망 장소 검색"
              maxLength={60}
              disabled={isConfirmed}
            />
            <S.LocationSearchButton
              type="submit"
              aria-label="장소 검색"
              disabled={!query.trim() || isConfirmed || lookup.status === 'loading'}
            >
              <SearchIcon />
            </S.LocationSearchButton>
          </S.LocationSearchForm>

          {lookup.status === 'loading' ? (
            <S.SearchMessage role="status">장소와 주소를 확인하고 있어요.</S.SearchMessage>
          ) : null}
          {lookup.status === 'empty' ? (
            <S.SearchMessage role="status">
              검색 결과가 없습니다. 다른 장소명이나 주소를 입력해 주세요.
            </S.SearchMessage>
          ) : null}
          {lookup.status === 'error' ? (
            <S.SearchError role="alert">{lookup.message}</S.SearchError>
          ) : null}

          {lookup.status === 'success' ? (
            <S.LocationResults aria-label="장소 검색 결과">
              {lookup.results.map((place) => {
                const isSelected = displayedLocation?.id === place.id

                return (
                  <S.LocationResultButton
                    key={place.id}
                    type="button"
                    data-selected={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (selection.selectCandidate(place)) focusLocation(place)
                    }}
                    disabled={isConfirmed}
                  >
                    <S.ResultMain>
                      <strong>{place.displayName}</strong>
                    </S.ResultMain>
                    <S.ResultAddress>
                      {place.roadAddress || place.address}
                    </S.ResultAddress>
                  </S.LocationResultButton>
                )
              })}
            </S.LocationResults>
          ) : null}
        </S.LocationSearchArea>

        {isMapVisible ? (
          <S.MapView data-disabled={isConfirmed}>
            <S.MapViewport ref={containerRef} aria-label="네이버 대한민국 지도" />
            {mapStatus.status === 'loading' ? (
              <S.MapOverlay role="status">지도를 불러오고 있어요.</S.MapOverlay>
            ) : null}
            {mapStatus.status === 'error' ? (
              <S.MapOverlay role="alert">
                <strong>지도를 표시하지 못했습니다.</strong>
                <span>{mapStatus.message}</span>
              </S.MapOverlay>
            ) : null}
            {mapStatus.status === 'success' && !isConfirmed ? (
              <S.MapGuide>지도를 클릭하거나 마커를 이동해 세부 위치를 지정하세요.</S.MapGuide>
            ) : null}
          </S.MapView>
        ) : null}

        {displayedLocation ? (
          <S.SelectedLocation aria-live="polite">
            <S.SelectedLocationHeader>
              <span>선택한 장소</span>
              <strong>{displayedLocation.displayName}</strong>
            </S.SelectedLocationHeader>
            <p>{displayedLocation.roadAddress || displayedLocation.address}</p>
            <small>
              위도 {displayedLocation.latitude.toFixed(6)} · 경도{' '}
              {displayedLocation.longitude.toFixed(6)}
            </small>
          </S.SelectedLocation>
        ) : null}

        <S.LocationConfirmForm onSubmit={event => {
          event.preventDefault()
          const next = selection.confirmSelection()
          if (next) {
            setIsMapVisible(false)
            onConfirm(next)
          }
        }}>
          <S.LocationConfirmButton
            type="submit"
            disabled={!selectedLocation || isConfirmed}
          >
            {isConfirmed ? '장소 선택 완료' : '이 장소로 선택'}
          </S.LocationConfirmButton>
        </S.LocationConfirmForm>
      </S.LocationContent>
    </S.LocationPanel>
  )
}
