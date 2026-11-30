import { useLayoutEffect, useRef, useState } from 'react'
import type { LocationSelection } from './location.types'
import { reverseNaverAddress, searchNaverLocations } from './naverLocationSearch'
import type { NaverLatLng, NaverMaps } from './naverMaps.types'

type Lookup =
  | { status: 'idle' | 'loading' | 'empty' }
  | { status: 'success'; results: LocationSelection[] }
  | { status: 'error'; message: string }

type LocationRequest = {
  kind: 'search' | 'address'
  controller: AbortController
}

export function useLocationSelection(
  clientId: string | undefined,
  startingLocation: LocationSelection | null,
  isConfirmed: boolean,
) {
  const [query, setQuery] = useState(startingLocation?.displayName ?? '')
  const [selectedLocation, setSelectedLocation] = useState(startingLocation)
  const [lookup, setLookup] = useState<Lookup>({ status: 'idle' })
  const activeRequest = useRef<LocationRequest | null>(null)
  const locked = useRef(isConfirmed)

  useLayoutEffect(() => {
    locked.current = isConfirmed
    if (isConfirmed) {
      activeRequest.current?.controller.abort()
      activeRequest.current = null
    }
  }, [isConfirmed])

  useLayoutEffect(() => () => {
    activeRequest.current?.controller.abort()
    activeRequest.current = null
  }, [])

  function cancelRequest(kind?: LocationRequest['kind']) {
    const request = activeRequest.current
    if (!request || (kind && request.kind !== kind)) return false
    activeRequest.current = null
    request.controller.abort()
    return true
  }

  function startRequest(kind: LocationRequest['kind']) {
    cancelRequest()
    const request = { kind, controller: new AbortController() }
    activeRequest.current = request
    setLookup({ status: 'loading' })
    return request
  }

  function finishRequest(request: LocationRequest) {
    if (activeRequest.current !== request || request.controller.signal.aborted || locked.current) return false
    activeRequest.current = null
    return true
  }

  function changeQuery(nextQuery: string) {
    if (locked.current) return
    cancelRequest()
    setQuery(nextQuery)
    setSelectedLocation(null)
    setLookup({ status: 'idle' })
  }

  async function search() {
    const trimmed = query.trim()
    if (!trimmed || locked.current) return
    const request = startRequest('search')
    try {
      const results = await searchNaverLocations(trimmed, clientId, request.controller.signal)
      if (finishRequest(request)) setLookup(results.length ? { status: 'success', results } : { status: 'empty' })
    } catch (error) {
      if (finishRequest(request)) {
        setLookup({ status: 'error', message: error instanceof Error ? error.message : '장소를 검색하지 못했습니다.' })
      }
    }
  }

  function selectCandidate(location: LocationSelection) {
    if (locked.current) return false
    cancelRequest()
    setQuery(location.displayName)
    setSelectedLocation(location)
    return true
  }

  async function selectMapPoint(maps: NaverMaps, position: NaverLatLng) {
    if (locked.current) return
    const request = startRequest('address')
    setSelectedLocation(null)
    try {
      const location = await reverseNaverAddress(maps, position, request.controller.signal)
      if (!finishRequest(request)) return
      setQuery(location.displayName)
      setSelectedLocation(location)
      setLookup({ status: 'idle' })
    } catch (error) {
      if (finishRequest(request)) {
        setLookup({ status: 'error', message: error instanceof Error ? error.message : '주소를 확인하지 못했습니다.' })
      }
    }
  }

  function cancelMapLookup() {
    if (cancelRequest('address')) setLookup({ status: 'idle' })
  }

  function confirmSelection() {
    if (locked.current || !selectedLocation || activeRequest.current?.kind === 'address') return null
    locked.current = true
    if (cancelRequest()) setLookup({ status: 'idle' })
    return selectedLocation
  }

  return { query, selectedLocation, lookup, changeQuery, search, selectCandidate, selectMapPoint, cancelMapLookup, confirmSelection }
}
