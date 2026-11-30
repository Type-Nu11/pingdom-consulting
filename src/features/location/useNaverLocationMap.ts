import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { LocationSelection } from './location.types'
import { loadNaverMaps } from './naverMapLoader'
import type { NaverLatLng, NaverMaps, NaverMarker } from './naverMaps.types'

const DEFAULT_CENTER = { latitude: 37.566826, longitude: 126.9786567 }

type MapStatus = { status: 'loading' | 'success' } | { status: 'error'; message: string }
type MapControls = {
  focusLocation: (location: LocationSelection) => void
  clearMarker: () => void
  setLocked: (locked: boolean) => void
}

type MapOptions = {
  clientId: string | undefined
  visible: boolean
  locked: boolean
  location: LocationSelection | null
  onPointSelect: (maps: NaverMaps, position: NaverLatLng) => void
}

function interactionOptions(locked: boolean) {
  return {
    draggable: !locked,
    scrollWheel: !locked,
    pinchZoom: !locked,
    keyboardShortcuts: !locked,
    disableDoubleClickZoom: locked,
    disableDoubleTapZoom: locked,
    disableTwoFingerTapZoom: locked,
  }
}

export function useNaverLocationMap({ clientId, visible, locked, location, onPointSelect }: MapOptions) {
  const containerRef = useRef<HTMLDivElement>(null)
  const controls = useRef<MapControls | null>(null)
  const [mapStatus, setMapStatus] = useState<MapStatus>({ status: 'loading' })
  const getSelection = useEffectEvent(() => ({ location, locked }))
  const selectPoint = useEffectEvent((maps: NaverMaps, point: NaverLatLng) => {
    if (visible && !locked) onPointSelect(maps, point)
  })

  useEffect(() => {
    const container = containerRef.current
    if (!visible || !container) return

    let disposed = false
    let disposeMap: (() => void) | undefined
    setMapStatus({ status: 'loading' })

    void loadNaverMaps(clientId).then(maps => {
      if (disposed || containerRef.current !== container) return

      const initial = getSelection()
      const start = initial.location ?? DEFAULT_CENTER
      const center = new maps.LatLng(start.latitude, start.longitude)
      const resizeObserver = new ResizeObserver(() => {
        if (!disposed) map.setSize(new maps.Size(container.clientWidth, container.clientHeight))
      })
      const map = new maps.Map(container, { center, zoom: initial.location ? 16 : 7 })
      let marker: NaverMarker | null = null

      function clearMarker() {
        if (!marker) return
        maps.Event.clearInstanceListeners(marker)
        marker.setMap(null)
        marker = null
      }

      disposeMap = () => {
        controls.current = null
        resizeObserver.disconnect()
        clearMarker()
        maps.Event.clearInstanceListeners(map)
        map.destroy()
      }

      function placeMarker(point: NaverLatLng) {
        if (marker) {
          marker.setPosition(point)
          return
        }
        const created = new maps.Marker({
          map, position: point, draggable: !getSelection().locked, title: '선택한 위치',
        })
        marker = created
        maps.Event.addListener(created, 'dragend', () => {
          if (!disposed && marker === created) selectPoint(maps, created.getPosition())
        })
      }

      map.setOptions(interactionOptions(initial.locked))
      maps.Event.addListener(map, 'click', event => {
        if (disposed || !event?.coord || getSelection().locked) return
        placeMarker(event.coord)
        selectPoint(maps, event.coord)
      })
      if (initial.location) placeMarker(center)

      resizeObserver.observe(container)

      controls.current = {
        clearMarker,
        focusLocation(next) {
          const point = new maps.LatLng(next.latitude, next.longitude)
          placeMarker(point)
          map.setCenter(point)
          map.setZoom(16)
        },
        setLocked(nextLocked) {
          map.setOptions(interactionOptions(nextLocked))
          marker?.setDraggable(!nextLocked)
        },
      }
      setMapStatus({ status: 'success' })
    }).catch((error: unknown) => {
      if (disposed) return
      disposed = true
      disposeMap?.()
      disposeMap = undefined
      setMapStatus({ status: 'error', message: error instanceof Error ? error.message : '지도를 불러오지 못했습니다.' })
    })

    return () => {
      disposed = true
      disposeMap?.()
    }
  }, [clientId, visible])

  useEffect(() => controls.current?.setLocked(locked), [locked])

  const confirmedLocation = locked ? location : null
  useEffect(() => {
    // The summary editor can replace the confirmed point while this map is open.
    if (confirmedLocation) controls.current?.focusLocation(confirmedLocation)
  }, [confirmedLocation])

  return {
    containerRef, mapStatus,
    focusLocation: (next: LocationSelection) => controls.current?.focusLocation(next),
    clearMarker: () => controls.current?.clearMarker(),
  }
}
