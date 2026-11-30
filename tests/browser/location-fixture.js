const location = { id: 'synthetic-location', displayName: '합성 장소', address: '합성 주소', roadAddress: '합성 도로', latitude: 37.5, longitude: 127, source: 'search' }
const qa = window.locationQa = {
  next: {},
  requests: [],
  maps: [],
  markers: [],
  handlers: 0,
}

function respond(kind, input, signal, result) {
  const mode = qa.next[kind]
  delete qa.next[kind]
  const request = { kind, input, signal }
  qa.requests.push(request)
  if (mode === 'error') return Promise.reject(new Error('합성 위치 조회 오류'))
  if (mode === 'empty') return Promise.resolve([])
  if (mode !== 'hold') return Promise.resolve(result)
  // Transport deliberately ignores abort so the UI's late-response guard is exercised.
  return new Promise((resolve, reject) => {
    request.finish = () => resolve(result)
    request.fail = () => reject(new Error('늦은 합성 위치 오류'))
  })
}

export function searchNaverLocations(query, _clientId, signal) {
  return respond('search', query, signal, [location])
}
export function reverseNaverAddress(_maps, position, signal) {
  const latitude = position.lat()
  const longitude = position.lng()
  return respond('address', { latitude, longitude }, signal, { ...location, latitude, longitude, source: 'map' })
}

class LatLng {
  constructor(lat, lng) { this.latitude = lat; this.longitude = lng }
  lat() { return this.latitude }
  lng() { return this.longitude }
}
class Map {
  constructor(container, { center, zoom }) {
    this.container = container
    this.center = center
    this.zoom = zoom
    this.sizes = []
    container.textContent = '합성 지도 SDK'
    qa.maps.push(this)
  }
  setOptions(options) { this.options = options }
  setCenter(center) { this.center = center }
  setZoom(zoom) { this.zoom = zoom }
  setSize(size) { this.sizes.push(size) }
  destroy() { this.destroyed = true; this.container.textContent = '' }
}
class Marker {
  constructor({ map, position, draggable }) {
    this.container = map.container
    this.position = position
    this.draggable = draggable
    qa.markers.push(this)
  }
  setPosition(position) { this.position = position }
  getPosition() { return this.position }
  setMap(map) { this.removed = map === null }
  setDraggable(draggable) { this.draggable = draggable }
}
class Size {
  constructor(width, height) { this.width = width; this.height = height }
}
const removes = new WeakMap()
const Event = {
  addListener(instance, type, callback) {
    const listener = ({ detail: [lat, lng] }) => {
      const coord = new LatLng(lat, lng)
      if (type === 'dragend') instance.setPosition(coord)
      callback({ coord })
    }
    const name = `synthetic-map-${type}`
    instance.container.addEventListener(name, listener)
    qa.handlers += 1
    const cleanups = removes.get(instance) ?? []
    cleanups.push(() => {
      instance.container.removeEventListener(name, listener)
      qa.handlers -= 1
    })
    removes.set(instance, cleanups)
  },
  clearInstanceListeners(instance) {
    for (const remove of removes.get(instance) ?? []) remove()
    removes.delete(instance)
  },
}
export function loadNaverMaps() {
  return respond('sdk', null, null, { LatLng, Map, Marker, Size, Event })
}
