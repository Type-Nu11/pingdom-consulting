const location = { id: 'synthetic-location', displayName: '합성 장소', address: '합성 주소', roadAddress: '합성 도로', latitude: 37.5, longitude: 127, source: 'search' }
export async function searchNaverLocations() { return [location] }
export async function reverseNaverAddress(_maps, position) {
  return { ...location, latitude: position.lat(), longitude: position.lng(), source: 'map' }
}
class LatLng { constructor(lat, lng) { this.latitude = lat; this.longitude = lng } lat() { return this.latitude } lng() { return this.longitude } }
class Map { constructor(container) { this.container = container; container.textContent = '합성 지도 SDK' } setOptions() {} setCenter() {} setZoom() {} setSize() {} destroy() { this.container.textContent = '' } }
class Marker {
  constructor(options) { this.container = options.map.container; this.position = options.position }
  setPosition(position) { this.position = position }
  getPosition() { return this.position }
  setMap() {}
  setDraggable() {}
}
const removes = new WeakMap()
const Event = {
  addListener(instance, type, callback) {
    // Drive the SDK callbacks without requiring tiles, network, or a physical drag.
    const listener = ({ detail: [lat, lng] }) => {
      const coord = new LatLng(lat, lng)
      if (type === 'dragend') instance.setPosition(coord)
      callback({ coord })
    }
    const name = `synthetic-map-${type}`
    instance.container.addEventListener(name, listener)
    removes.set(instance, () => instance.container.removeEventListener(name, listener))
  },
  clearInstanceListeners(instance) {
    removes.get(instance)?.()
    removes.delete(instance)
  },
}
export async function loadNaverMaps() { return { LatLng, Map, Marker, Size: class {}, Event } }
