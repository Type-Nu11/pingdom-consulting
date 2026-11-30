import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { chromium } from 'playwright'

const output = await mkdtemp(join(tmpdir(), 'consultation-location-72-'))
const { sessions: [legacy] } = JSON.parse(await readFile(new URL('../fixtures/consultation-history-v1.json', import.meta.url), 'utf8'))
const draft = {
  ...legacy, id: 'location-first', title: '첫 위치 상담', confirmedLocation: null,
  confirmedTargetCustomer: null, confirmedOperatingHours: null, isSummaryConfirmed: false,
}
const other = { ...draft, id: 'location-second', title: '두 번째 위치 상담' }
const summary = { ...legacy, isSummaryConfirmed: false }
const otherSummary = { ...summary, id: 'location-summary-other', title: '다른 수정 가능 상담' }
const lockedSummary = { ...legacy, id: 'location-summary-locked', title: '분석을 요청한 상담' }
const html = (await readFile('index.html', 'utf8')).replace('/src/main.tsx', '/tests/browser/consultation-fixture.jsx')
const server = await createServer({
  configFile: false, envDir: false, cacheDir: join(output, 'cache'),
  server: { host: '127.0.0.1', port: 0 },
  plugins: [react(), {
    name: 'location-selection-fixture', enforce: 'pre',
    resolveId(source, importer) {
      if (importer?.includes('/features/location/') && /^\.\/naver(MapLoader|LocationSearch)$/.test(source)) return resolve('tests/browser/location-fixture.js')
    },
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        if (req.url !== '/') return next()
        res.setHeader('Content-Type', 'text/html')
        res.end(await vite.transformIndexHtml(req.url, html))
      })
    },
  }],
})
let browser, page
try {
  await server.listen()
  browser = await chromium.launch()
  page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
  page.setDefaultTimeout(10000)
  const base = 'http://127.0.0.1:' + server.httpServer.address().port
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' && /<form> cannot|hydration error/i.test(message.text())) errors.push(message.text())
  })
  await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort())
  await page.addInitScript(sessions => localStorage.setItem('pingdom-ai-consultation-history-v1:901', JSON.stringify({ sessions, activeSessionId: null })), [draft, other, summary, otherSummary, lockedSummary])
  const button = name => page.getByRole('button', { name, exact: true })
  const input = page.getByRole('textbox', { name: '희망 장소 검색', exact: true })
  const select = button('이 장소로 선택')
  const candidate = page.getByLabel('장소 검색 결과').getByRole('button', { name: /합성 장소/ })
  const map = page.getByLabel('네이버 대한민국 지도', { exact: true })
  const outcome = (kind, mode) => page.evaluate(({ kind, mode }) => { window.locationQa.next[kind] = mode }, { kind, mode })
  const requestCount = () => page.evaluate(() => window.locationQa.requests.length)
  const waitForRequest = async before => {
    await page.waitForFunction(before => window.locationQa.requests.length > before, before)
    return before
  }
  const finish = (index, result = 'finish') => page.evaluate(({ index, result }) => { window.locationQa.requests[index][result]() }, { index, result })
  const aborted = index => page.evaluate(index => window.locationQa.requests[index].signal.aborted, index)
  const point = (locator, type, detail) => locator.evaluate((element, { type, detail }) => {
    element.dispatchEvent(new CustomEvent('synthetic-map-' + type, { detail }))
  }, { type, detail })
  const stats = () => page.evaluate(() => {
    const { maps, markers, handlers } = window.locationQa
    return { maps: maps.length, liveMaps: maps.filter(item => !item.destroyed).length, liveMarkers: markers.filter(item => !item.removed).length, handlers }
  })
  const expectDisposed = async () => {
    await page.waitForFunction(() => window.locationQa.maps.every(item => item.destroyed))
    const { liveMaps, liveMarkers, handlers } = await stats()
    assert.deepEqual({ liveMaps, liveMarkers, handlers }, { liveMaps: 0, liveMarkers: 0, handlers: 0 })
  }
  const openSession = async title => { await button(title).click(); await input.waitFor() }

  await page.goto(base)
  await openSession(draft.title)
  await input.fill('실패할 검색')
  await outcome('search', 'error')
  await button('장소 검색').click()
  await page.getByRole('alert').filter({ hasText: '합성 위치 조회 오류' }).waitFor()
  await outcome('search', 'empty')
  await button('장소 검색').click()
  await page.getByText(/검색 결과가 없습니다/).waitFor()

  await outcome('search', 'hold')
  const pendingSearch = await requestCount()
  await button('장소 검색').click()
  await waitForRequest(pendingSearch)
  await input.fill('현재 검색')
  assert.equal(await aborted(pendingSearch), true)
  await button('장소 검색').click()
  await candidate.click()
  await finish(pendingSearch, 'fail')
  assert.equal(await input.inputValue(), '합성 장소')
  assert.equal(await page.getByRole('alert').count(), 0)

  await outcome('sdk', 'hold')
  const pendingSdk = await requestCount()
  await button('지도 보기').click()
  await waitForRequest(pendingSdk)
  await button('지도 닫기').click()
  await map.waitFor({ state: 'detached' })
  await finish(pendingSdk)
  await expectDisposed()
  assert.equal((await stats()).maps, 0, 'a closed surface cannot create a delayed SDK map')
  await outcome('sdk', 'error')
  await button('지도 보기').click()
  await page.getByText('지도를 표시하지 못했습니다.').waitFor()
  await button('지도 닫기').click()
  await button('지도 보기').click()
  await page.getByText('합성 지도 SDK', { exact: true }).waitFor()
  const marked = await stats()
  assert.deepEqual(marked, { maps: 1, liveMaps: 1, liveMarkers: 1, handlers: 2 })
  assert.equal(await page.evaluate(() => window.locationQa.maps.at(-1).center.latitude), 37.5)

  await page.waitForFunction(() => window.locationQa.maps.at(-1).sizes.some(size => size.width > 400))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => window.locationQa.maps.at(-1).sizes.at(-1)?.width < 390)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await page.setViewportSize({ width: 1366, height: 900 })

  await outcome('address', 'error')
  await point(map, 'click', [37.6, 127.1])
  await page.getByRole('alert').filter({ hasText: '합성 위치 조회 오류' }).waitFor()
  assert.equal(await select.isDisabled(), true, 'coordinates without an address cannot be confirmed')
  await outcome('address', 'hold')
  const earlierPoint = await requestCount()
  await point(map, 'click', [37.7, 127.2])
  await waitForRequest(earlierPoint)
  await point(map, 'dragend', [37.8, 127.3])
  await page.getByText(/위도 37\.800000/).waitFor()
  assert.equal(await aborted(earlierPoint), true)
  await finish(earlierPoint)
  assert.equal(await page.getByText(/위도 37\.700000/).count(), 0)
  assert.deepEqual(await stats(), marked, 'adjusting the location reuses the active marker and handlers')

  await outcome('address', 'hold')
  const closingPoint = await requestCount()
  await point(map, 'click', [37.9, 127.4])
  await waitForRequest(closingPoint)
  await button('지도 닫기').click()
  await expectDisposed()
  assert.equal(await aborted(closingPoint), true)
  await finish(closingPoint)
  assert.equal(await select.isDisabled(), true)
  assert.equal(await page.getByText(/위도 37\.900000/).count(), 0)

  await button('지도 보기').click()
  await page.getByText('합성 지도 SDK', { exact: true }).waitFor()
  await outcome('address', 'hold')
  const oldSessionPoint = await requestCount()
  await point(map, 'click', [38, 127.5])
  await waitForRequest(oldSessionPoint)
  await openSession(other.title)
  await map.waitFor({ state: 'detached' })
  await expectDisposed()
  assert.equal(await aborted(oldSessionPoint), true)
  await finish(oldSessionPoint)
  assert.equal(await input.inputValue(), '')
  assert.equal(await select.isDisabled(), true)

  await input.fill('전환 전에 시작한 검색')
  await outcome('search', 'hold')
  const oldSessionSearch = await requestCount()
  await button('장소 검색').click()
  await waitForRequest(oldSessionSearch)
  await openSession(draft.title)
  assert.equal(await aborted(oldSessionSearch), true)
  await finish(oldSessionSearch)
  assert.equal(await input.inputValue(), '')
  assert.equal(await candidate.count(), 0)

  const locationItem = page.getByText('희망 장소', { exact: true }).locator('../..').filter({ has: button('수정') })
  const editLocation = locationItem.getByRole('button', { name: '수정', exact: true })
  const editor = page.getByLabel('희망 장소 수정', { exact: true })
  const editMap = editor.getByLabel('네이버 대한민국 지도')
  await openSession(summary.title)
  await editLocation.click()
  await editor.getByRole('button', { name: '지도 보기', exact: true }).click()
  await editMap.getByText('합성 지도 SDK', { exact: true }).waitFor()
  await outcome('address', 'hold')
  const pendingSummaryPoint = await requestCount()
  await point(editMap, 'click', [38.2, 127.3])
  await waitForRequest(pendingSummaryPoint)
  await button(lockedSummary.title).click()
  await button('분석 요청 완료').waitFor()
  assert.equal(await editLocation.isDisabled(), true)
  assert.equal(await editor.count(), 0, 'the former editor must not appear in an already-confirmed consultation')
  await expectDisposed()
  assert.equal(await aborted(pendingSummaryPoint), true)
  await finish(pendingSummaryPoint)
  const savedSummary = id => page.evaluate(id => JSON.parse(localStorage.getItem('pingdom-ai-consultation-history-v1:901'))
    .sessions.find(item => item.id === id), id)
  assert.equal((await savedSummary(lockedSummary.id)).isSummaryConfirmed, true)
  assert.deepEqual((await savedSummary(lockedSummary.id)).confirmedLocation, lockedSummary.confirmedLocation)

  await openSession(summary.title)
  await editLocation.click()
  await editor.getByRole('textbox').fill('저장하지 않을 장소')
  await button(otherSummary.title).click()
  assert.equal(await editor.count(), 0, 'editing does not carry over to another editable consultation')
  await openSession(summary.title)
  assert.equal(await editor.count(), 0, 'switching back leaves the editor closed')

  await button('지도 보기').click()
  await page.getByText('합성 지도 SDK', { exact: true }).waitFor()
  assert.equal(await input.isDisabled(), true)
  const beforeLockedPoint = await requestCount()
  await point(map, 'click', [39, 128])
  await point(map, 'dragend', [39, 128])
  assert.equal(await requestCount(), beforeLockedPoint, 'confirmed locations do not run lookup on map events')
  assert.equal(await page.evaluate(() => window.locationQa.maps.at(-1).options.draggable), false)
  assert.equal(await page.evaluate(() => window.locationQa.markers.at(-1).draggable), false)
  const confirmedMap = await page.evaluate(() => window.locationQa.maps.length - 1)

  await editLocation.click()
  assert.equal(await editor.getByRole('textbox').inputValue(), legacy.confirmedLocation.displayName)
  await editor.getByRole('button', { name: '지도 보기', exact: true }).click()
  await editMap.getByText('합성 지도 SDK', { exact: true }).waitFor()
  await point(editMap, 'click', [38.4, 127.5])
  await editor.getByText(/위도 38\.400000/).waitFor()
  await editor.getByRole('button', { name: '장소 수정 취소', exact: true }).click()
  await page.waitForFunction(() => window.locationQa.maps.at(-1).destroyed === true)
  assert.equal((await stats()).liveMaps, 1, 'cancelling the editor leaves the read-only map open')
  await editLocation.click()
  assert.equal(await editor.getByText(/위도 37\.500000/).count(), 1)
  await editor.getByRole('button', { name: '지도 보기', exact: true }).click()
  await editMap.getByText('합성 지도 SDK', { exact: true }).waitFor()
  await point(editMap, 'click', [38.4, 127.5])
  await editor.getByText(/위도 38\.400000/).waitFor()
  await editor.getByRole('button', { name: '이 장소로 선택', exact: true }).click()
  await editor.waitFor({ state: 'detached' })
  await page.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem('pingdom-ai-consultation-history-v1:901'))
      .sessions.find(item => item.id === 'legacy-cafe')
    return saved.confirmedLocation.latitude === 38.4
      && saved.confirmedTargetCustomer === null && saved.confirmedOperatingHours === null
  })
  await page.waitForFunction(index => window.locationQa.maps[index].center.latitude === 38.4, confirmedMap)
  assert.equal(await page.evaluate(() => window.locationQa.markers.find(item => !item.removed).position.latitude), 38.4)
  await button('지도 닫기').click()
  await expectDisposed()
  assert.equal(await page.getByRole('dialog', { name: '보고서 보관 확인' }).count(), 0)
  assert.deepEqual(await page.evaluate(() => window.qa.requests), [])
  assert.deepEqual(errors, [])
  console.log('PASS search and SDK fail/retry, late search/address/SDK guards, resize, resource cleanup, session isolation, locked map and summary edit')
} catch (error) {
  if (page) await page.screenshot({ path: join(output, 'failure.png') })
  console.error('Artifacts: ' + output)
  throw error
} finally {
  await browser?.close()
  await server.close()
}
