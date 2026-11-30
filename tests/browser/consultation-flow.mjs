import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { chromium } from 'playwright'

const output = await mkdtemp(join(tmpdir(), 'consultation-71-'))
async function assertLayout(page, stage) {
  await page.clock.runFor(1500)
  const overflow = await page.evaluate(() => {
    // Browser clocks advance JS timers, not CSS animation timelines.
    for (const animation of document.getAnimations()) {
      if (animation.effect && Number.isFinite(animation.effect.getComputedTiming().endTime)) animation.finish()
    }
    const issues = []
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('document overflow')
    const root = document.querySelector('[role="dialog"][aria-modal="true"]') ?? document.body
    for (const element of [root, ...root.querySelectorAll('*')]) {
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element)
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight || style.visibility === 'hidden' || style.opacity === '0' || element.closest('[aria-hidden="true"]')) continue
      const label = `${element.tagName} ${element.getAttribute('aria-label') ?? element.getAttribute('role') ?? ''}`
      if (rect.left < -1 || rect.right > innerWidth + 1) issues.push(`${label}: outside viewport`)
      if (element.children.length && ['auto', 'scroll'].includes(style.overflowX) && element.scrollWidth > element.clientWidth + 1) issues.push(`${label}: horizontal scroll`)
    }
    return issues.slice(0, 15)
  })
  assert.deepEqual(overflow, [], `${stage}: layout overflow`)
}
const server = await createServer({ configFile: false, envDir: false, plugins: [react(), {
  name: 'synthetic-consultation', enforce: 'pre',
  resolveId(source, importer) { if (importer?.includes('/features/location/') && /^\.\/naver(MapLoader|LocationSearch)$/.test(source)) return resolve('tests/browser/location-fixture.js') },
  configureServer(vite) { vite.middlewares.use(async (req, res, next) => {
    if (!['/', '/login'].includes(req.url.split('?')[0])) return next()
    res.setHeader('Content-Type', 'text/html')
    res.end(await vite.transformIndexHtml(req.url, (await readFile('index.html', 'utf8')).replace('/src/main.tsx', '/tests/browser/consultation-fixture.jsx')))
  }) },
}], cacheDir: join(output, 'cache'), server: { host: '127.0.0.1', port: 18471, strictPort: false } })
let browser, page
try {
  await server.listen()
  browser = await chromium.launch()
  const base = `http://127.0.0.1:${server.httpServer.address().port}`
  console.log(`Artifacts: ${output}`)
  for (const [width, height] of [[1920, 1080], [1366, 768], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height } })
    page = await context.newPage()
    page.setDefaultTimeout(15000)
    const errors = [], blocked = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === base && !url.pathname.startsWith('/api')) return route.continue()
      if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) return route.continue()
      if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/gh/orioncactus/pretendard/')) return route.continue()
      blocked.push(url.origin + url.pathname); return route.abort()
    })
    await page.clock.install()
    const advance = () => page.clock.runFor(60000)
    const click = async name => {
      const button = page.getByRole('button', { name, exact: true })
      if (name.endsWith(' 메뉴')) { await button.focus(); await button.press('Enter') }
      else await button.click()
    }
    const history = () => page.evaluate(() => JSON.parse(localStorage.getItem('pingdom-ai-consultation-history-v1:901')))
    const openSaved = async () => {
      if (width <= 640) await page.setViewportSize({ width: 1366, height })
      await click('합성 카페 상담'); await advance()
      if (width <= 640) await page.setViewportSize({ width, height })
    }
    await page.goto(base)
    await page.getByRole('button', { name: '로그아웃', exact: true }).waitFor()
    assert.equal(
      await page.getByRole('button', { name: '새 상담', exact: true }).isVisible(),
      width > 768,
      'the sidebar remains hidden on mobile while the logout button stays available',
    )
    const prompt = page.getByRole('textbox', { name: 'AI 질문 입력' })
    const send = page.getByRole('button', { name: '질문 보내기', exact: true })
    const attach = page.getByRole('button', { name: '추가 기능', exact: true })
    await prompt.waitFor()
    const promptHeight = () => prompt.evaluate(element => {
      for (const animation of element.getAnimations()) animation.finish()
      return element.getBoundingClientRect().height
    })
    const initialHeight = await promptHeight()
    assert.equal(await send.isDisabled(), true)
    await attach.click()
    const menu = page.getByRole('menu', { name: '추가할 항목 선택', exact: true })
    await menu.waitFor()
    await menu.getByRole('menuitem', { name: /파일 첨부/ }).click()
    await menu.waitFor({ state: 'hidden' })
    await attach.click()
    await prompt.focus()
    await menu.waitFor({ state: 'hidden' })

    const recommendation = '수원역 근처에 브런치 카페를 열고 싶어요.'
    await click(recommendation)
    await page.clock.runFor(500)
    assert.equal(await prompt.inputValue(), recommendation)
    assert.equal(await prompt.evaluate(element => element === document.activeElement), true)
    await prompt.press('Shift+Enter')
    assert.ok((await prompt.inputValue()).includes('\n'), 'Shift+Enter inserts a line break')
    assert.equal(await page.evaluate(() => window.qa.requests.length), 0)
    await prompt.fill(Array(12).fill('합성 줄바꿈 질문').join('\n'))
    await page.clock.runFor(500)
    const tall = await promptHeight()
    assert.ok(tall > initialHeight && tall <= 141, 'textarea expands but stops at 140px')
    assert.equal(await prompt.evaluate(element => element.style.overflowY), 'auto')
    await prompt.fill('합성 카페 상담')
    await page.clock.runFor(500)
    assert.ok((await promptHeight()) < tall, 'removing lines shrinks the textarea')
    await prompt.press('Enter')
    await prompt.waitFor({ state: 'hidden' })
    assert.equal(await send.count(), 0, 'handoff has no second submit control')
    await advance()
    await page.getByRole('button', { name: '선택하기', exact: true }).waitFor()
    assert.equal(await prompt.isDisabled(), true)
    await assertLayout(page, 'category')
    await click('카페')
    await click('선택하기')
    await advance()
    await page.getByRole('textbox', { name: '희망 장소 검색' }).waitFor()
    await assertLayout(page, 'location')
    await page.getByRole('textbox', { name: '희망 장소 검색' }).fill('합성 장소')
    await click('장소 검색')
    await page.getByRole('button').filter({ hasText: '합성 장소' }).click()
    await click('지도 보기')
    const map = page.getByLabel('네이버 대한민국 지도')
    const adjustMap = (type, detail) => map.evaluate((element, { type, detail }) => {
      element.dispatchEvent(new CustomEvent(`synthetic-map-${type}`, { detail }))
    }, { type, detail })
    await page.getByText('지도를 클릭하거나 마커를 이동해 세부 위치를 지정하세요.').waitFor()
    await adjustMap('click', [37.6, 127.1])
    await page.getByText(/위도 37\.600000/).waitFor()
    await adjustMap('dragend', [37.7, 127.2])
    await page.getByText(/위도 37\.700000/).waitFor()
    await click('이 장소로 선택')
    await advance()
    await page.getByRole('button', { name: '이 고객층으로 선택', exact: true }).waitFor()
    await assertLayout(page, 'customers')
    await click('20대'); await click('내국인'); await click('이 고객층으로 선택')
    await advance()
    await page.getByRole('button', { name: '이 시간대로 선택', exact: true }).waitFor()
    await assertLayout(page, 'operating hours')
    await page.getByRole('button', { name: /^시작/ }).click(); await click('09:00')
    await click('18:00')
    await click('이 시간대로 선택'); await advance()
    await page.getByRole('heading', { name: '상담 정보 확인' }).waitFor()
    await assertLayout(page, 'summary initial')
    const conversationScrollTop = () => page.getByRole('heading', { name: '상담 정보 확인' }).evaluate(element => {
      let container = element.parentElement
      while (container && getComputedStyle(container).overflowY !== 'auto') container = container.parentElement
      return container?.scrollTop ?? 0
    })
    const beforeWheel = await conversationScrollTop()
    await page.mouse.move(width > 768 ? (width + 256) / 2 : width / 2, height / 2)
    await page.mouse.wheel(0, beforeWheel > 1 ? -250 : 250)
    await page.waitForFunction(before => [...document.querySelectorAll('main *')].some(element =>
      getComputedStyle(element).overflowY === 'auto' && element.scrollHeight > element.clientHeight && element.scrollTop !== before,
    ), beforeWheel)
    assert.notEqual(await conversationScrollTop(), beforeWheel, 'conversation remains vertically scrollable')
    assert.equal(await page.locator('main').evaluate(element => element.scrollLeft), 0)
    await page.getByRole('button', { name: '수정', exact: true }).first().click()
    const categoryEditor = page.locator('[aria-label="가게 업종 수정"]')
    await categoryEditor.getByRole('button', { name: '음식점', exact: true }).click()
    await categoryEditor.getByRole('button', { name: '적용', exact: true }).click()
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('pingdom-ai-consultation-history-v1:901')).sessions[0].confirmedCategory === 'RESTAURANT')
    const edited = (await history()).sessions[0]
    assert.equal(edited.confirmedCategory, 'RESTAURANT')
    assert.equal(edited.confirmedLocation.displayName, '합성 장소')
    assert.equal(edited.confirmedLocation.latitude, 37.7)
    assert.equal(edited.confirmedLocation.source, 'map')
    assert.deepEqual(edited.confirmedTargetCustomer.ageGroups, ['20대'])
    assert.equal(edited.confirmedOperatingHours.startTime, '09:00')
    await assertLayout(page, 'summary')
    await page.screenshot({ path: join(output, `summary-${width}.png`) })
    const openReport = page.getByRole('button', { name: '이 정보로 분석 요청', exact: true })
    await openReport.click()
    const consentDialog = page.getByRole('dialog', { name: '보고서 보관 확인', exact: true })
    const email = consentDialog.getByRole('textbox', { name: '이메일', exact: true })
    await email.waitFor()
    assert.equal(await email.evaluate(element => element === document.activeElement), true)
    assert.equal(await page.locator('#root').evaluate(element => element.inert), true)
    await page.keyboard.press('Shift+Tab')
    const cancelReport = consentDialog.getByRole('button', { name: '취소', exact: true })
    assert.equal(await cancelReport.evaluate(element => element === document.activeElement), true, 'disabled submit is skipped')
    await page.keyboard.press('Tab')
    assert.equal(await email.evaluate(element => element === document.activeElement), true)
    await page.keyboard.press('Escape')
    await consentDialog.waitFor({ state: 'hidden' })
    assert.equal(await openReport.evaluate(element => element === document.activeElement), true)
    assert.equal(await page.locator('#root').evaluate(element => element.inert), false)
    assert.equal(await page.evaluate(() => window.qa.requests.filter(item => item.url === '/analysis/reports/location').length), 0)
    const requestReport = async (consentWasRetained = false) => {
      const previous = await page.evaluate(() => window.qa.requests.filter(item => item.url === '/analysis/reports/location').length)
      await click('이 정보로 분석 요청')
      const dialog = page.getByRole('dialog', { name: '보고서 보관 확인' })
      await assertLayout(page, 'report consent dialog')
      assert.equal(await dialog.getByRole('textbox', { name: '이메일', exact: true }).inputValue(), 'synthetic-901@example.test')
      assert.equal(await dialog.getByRole('checkbox').isChecked(), consentWasRetained)
      assert.equal(await dialog.getByRole('button', { name: '분석 요청하기' }).isDisabled(), !(await dialog.getByRole('checkbox').isChecked()))
      await dialog.getByRole('checkbox').check()
      await dialog.getByRole('button', { name: '분석 요청하기' }).click()
      await page.waitForFunction(previous => window.qa.requests.filter(item => item.url === '/analysis/reports/location').length > previous, previous)
      const body = await page.evaluate(() => JSON.parse(window.qa.requests.filter(item => item.url === '/analysis/reports/location').at(-1).data))
      assert.deepEqual(body, {
        region: '합성 주소', category: '음식점', targetCustomerGroup: '20대 내국인',
        operatingHours: '평일 09:00~18:00', email: 'synthetic-901@example.test', privacyConsent: true,
      }, 'report request must match selected conditions and the authenticated account')
    }
    await page.evaluate(() => { window.qa.mode = 'failure' })
    await requestReport(); await advance()
    await page.getByRole('alert').waitFor()
    assert.equal(await prompt.getAttribute('placeholder'), '분석 요청에 실패했어요')
    await page.getByText('상담 정보 확인에서 다시 요청해 주세요.', { exact: true }).waitFor()
    await assertLayout(page, 'report error')
    assert.equal((await history()).sessions[0].confirmedLocation.displayName, '합성 장소')
    await page.evaluate(() => { window.qa.mode = 'success' })
    await requestReport(true); await advance()
    const pdf = page.getByRole('button', { name: /다운로드/ })
    await pdf.waitFor()
    assert.equal(await prompt.getAttribute('placeholder'), '상권 분석이 완료됐어요')
    await page.getByText('PDF 보고서를 다운로드해 주세요.', { exact: true }).waitFor()
    await assertLayout(page, 'report success')
    const download = page.waitForEvent('download'); await pdf.click()
    assert.equal((await download).suggestedFilename(), 'synthetic.pdf')
    await page.reload(); await advance()
    assert.equal(await pdf.count(), 0, 'reload restores the list, not the active conversation')
    await openSaved(); await pdf.waitFor()
    assert.equal(await prompt.getAttribute('placeholder'), '상권 분석이 완료됐어요')
    assert.equal(await page.getByText(/위도 37\.700000/).count(), 1, 'restores the adjusted map point')
    assert.equal(await page.evaluate(() => window.qa.requests.length), 0, 'PDF restoration must not request a paid analysis')
    assert.equal((await history()).sessions.length, 1)
    await page.evaluate(() => {
      const key = 'pingdom-ai-consultation-history-v1:901'
      const saved = JSON.parse(localStorage.getItem(key))
      saved.sessions[0].isSummaryConfirmed = false
      localStorage.setItem(key, JSON.stringify(saved))
    })
    await page.reload(); await advance(); await openSaved()
    await page.evaluate(() => { window.qa.mode = 'hold' })
    await requestReport()
    await page.waitForFunction(() => typeof window.qa.release === 'function')
    assert.equal(await prompt.getAttribute('placeholder'), '상권을 분석하고 있어요')
    assert.equal(await page.getByRole('button', { name: '상권 분석 중...', exact: true }).isDisabled(), true)
    assert.equal(await page.evaluate(() => window.qa.requests.filter(item => item.url === '/analysis/reports/location').length), 1)
    await page.evaluate(() => window.qa.account(902)); await advance()
    await page.evaluate(() => window.qa.release()); await advance()
    assert.equal(await pdf.count(), 0, 'late report cannot enter another account')
    await page.evaluate(() => window.qa.account(901)); await advance(); await openSaved(); await pdf.waitFor()
    // The mobile sidebar is intentionally hidden in the current product.
    if (width > 768) {
      await click('합성 카페 상담 메뉴')
      await page.getByRole('menuitem', { name: '이름 변경' }).click()
      const rename = page.getByRole('textbox', { name: '세션 이름 변경' })
      await rename.waitFor()
      assert.equal(await rename.evaluate(element => document.activeElement === element), true)
      await rename.fill('저장하지 않을 이름')
      await rename.press('Escape')
      await rename.waitFor({ state: 'hidden' })
      assert.equal((await history()).sessions[0].title, '합성 카페 상담')
      await click('합성 카페 상담 메뉴')
      await page.getByRole('menuitem', { name: '이름 변경' }).click()
      await rename.fill('합성 이름 변경'); await rename.press('Enter')
      await click('합성 이름 변경 메뉴'); await page.getByRole('menuitem', { name: '고정하기' }).click()
      assert.equal((await history()).sessions[0].isPinned, true)
      await page.getByLabel('고정된 채팅 목록').getByRole('button', { name: '합성 이름 변경', exact: true }).waitFor()
      await click('새 상담')
      await page.getByRole('textbox', { name: 'AI 질문 입력' }).waitFor()
      await click('합성 이름 변경'); await advance(); await pdf.waitFor()
      await click('합성 이름 변경 메뉴'); await page.getByRole('menuitem', { name: '삭제', exact: true }).click()
      await page.getByRole('dialog', { name: '채팅을 삭제할까요?' }).getByRole('button', { name: '취소' }).click()
      assert.equal((await history()).sessions.length, 1)
      await click('합성 이름 변경 메뉴'); await page.getByRole('menuitem', { name: '삭제', exact: true }).click()
      await page.getByRole('dialog', { name: '채팅을 삭제할까요?' }).getByRole('button', { name: '삭제', exact: true }).click()
      assert.equal((await history()).sessions.length, 0)
    }
    await page.evaluate(() => window.qa.account(902)); await advance()
    await page.getByRole('textbox', { name: 'AI 질문 입력' }).waitFor()
    assert.equal(await pdf.count(), 0, 'another account cannot see the prior report')
    assert.deepEqual(await page.evaluate(() => window.qa.unexpected), [])
    assert.deepEqual(errors, [])
    assert.deepEqual(blocked, [])
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    console.log(`PASS ${width}x${height}: flow, consent, retry, PDF restoration/download, account isolation`)
    await context.close()
  }
  const deletionContext = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  page = await deletionContext.newPage()
  page.setDefaultTimeout(15000)
  const deletionErrors = []
  page.on('pageerror', error => deletionErrors.push(error.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    return url.origin === base && !url.pathname.startsWith('/api') ? route.continue() : route.abort()
  })
  const legacy = JSON.parse(await readFile(new URL('../fixtures/consultation-history-v1.json', import.meta.url), 'utf8'))
  const first = legacy.sessions[0]
  const second = { ...first, id: 'report-second', title: '두 번째 합성 상담' }
  await page.addInitScript(seed => localStorage.setItem('pingdom-ai-consultation-history-v1:901', JSON.stringify(seed)), {
    activeSessionId: first.id, sessions: [first, second],
  })
  await page.goto(base)
  await page.getByRole('button', { name: first.title, exact: true }).waitFor()
  await page.evaluate(async () => {
    await window.qa.seedReport(901, 'legacy-cafe', 'first.pdf')
    await window.qa.seedReport(901, 'report-second', 'second.pdf')
  })
  await page.getByRole('button', { name: first.title, exact: true }).click()
  const restoredReport = page.getByRole('button', { name: /다운로드/ })
  await restoredReport.waitFor()
  await page.getByRole('button', { name: second.title, exact: true }).click()
  await page.getByRole('button', { name: first.title, exact: true }).click()
  await page.getByRole('button', { name: second.title, exact: true }).click()
  await restoredReport.waitFor()
  const secondDownload = page.waitForEvent('download')
  await restoredReport.click()
  assert.equal((await secondDownload).suggestedFilename(), 'second.pdf')
  const openDeletion = async title => {
    const menu = page.getByRole('button', { name: `${title} 메뉴`, exact: true })
    await menu.focus(); await menu.press('Enter')
    await page.getByRole('menuitem', { name: '삭제', exact: true }).click()
    return menu
  }
  const firstMenu = await openDeletion(first.title)
  const deleteDialog = page.getByRole('dialog', { name: '채팅을 삭제할까요?', exact: true })
  const cancelDeletion = deleteDialog.getByRole('button', { name: '취소', exact: true })
  const confirmDeletion = deleteDialog.getByRole('button', { name: '삭제', exact: true })
  const deletionAlert = deleteDialog.getByRole('alert')
  const newChat = page.getByRole('button', { name: '새 상담', exact: true })
  const assertFocus = async (locator, message) => {
    await locator.waitFor()
    assert.equal(await locator.evaluate(element => document.activeElement === element), true, message)
  }
  await assertFocus(cancelDeletion, 'deletion initially focuses the safe action')
  assert.equal(await page.locator('aside').evaluate(element => element.inert), true)
  assert.equal(await page.locator('main').evaluate(element => Boolean(element.closest('[inert]'))), true)
  for (const [key, target] of [
    ['Tab', confirmDeletion], ['Tab', cancelDeletion], ['Shift+Tab', confirmDeletion], ['Shift+Tab', cancelDeletion],
  ]) {
    await page.keyboard.press(key)
    await assertFocus(target, `${key} stays in the deletion dialog`)
  }
  await page.keyboard.press('Escape')
  await deleteDialog.waitFor({ state: 'hidden' })
  await assertFocus(firstMenu, 'Escape restores the correct history menu button')
  assert.equal(await page.locator('aside').evaluate(element => element.inert), false)
  assert.equal(await page.locator('main').evaluate(element => Boolean(element.closest('[inert]'))), false)
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'legacy-cafe')), true)

  await openDeletion(first.title)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.keyboard.press('Escape')
  await deleteDialog.waitFor({ state: 'hidden' })
  await assertFocus(page.getByRole('main'), 'a hidden sidebar returns focus to the visible main region')
  await page.setViewportSize({ width: 1366, height: 768 })

  await openDeletion(first.title)
  await deleteDialog.getByRole('heading').click()
  assert.equal(await deleteDialog.isVisible(), true, 'clicking inside does not dismiss the dialog')
  await page.screenshot({ path: join(output, 'history-delete-1366.png'), animations: 'disabled' })
  await page.mouse.click(8, 8)
  await deleteDialog.waitFor({ state: 'hidden' })
  await assertFocus(firstMenu, 'backdrop cancellation restores the menu button')
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'legacy-cafe')), true)
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'report-second')), true)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pingdom-ai-consultation-history-v1:901')).sessions.length), 2)
  await openDeletion(first.title)
  await cancelDeletion.click()
  await assertFocus(firstMenu, 'the cancel button restores the menu button')
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'legacy-cafe')), true)
  await openDeletion(first.title)
  await cancelDeletion.press('Tab')
  await assertFocus(confirmDeletion, 'keyboard can confirm the selected deletion')
  const failNextHistoryWrite = () => page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key === 'pingdom-ai-consultation-history-v1:901') {
        Storage.prototype.setItem = original
        throw new DOMException('Synthetic quota', 'QuotaExceededError')
      }
      return original.call(this, key, value)
    }
  })
  const savedHistory = () => page.evaluate(() => JSON.parse(localStorage.getItem('pingdom-ai-consultation-history-v1:901')))
  await failNextHistoryWrite()
  await confirmDeletion.press('Enter')
  await deletionAlert.waitFor()
  assert.match(await deletionAlert.innerText(), /상담과 PDF는 그대로입니다/)
  await assertFocus(confirmDeletion, 'a failed write keeps keyboard focus in the dialog')
  assert.equal((await savedHistory()).sessions.length, 2)
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'legacy-cafe')), true)
  await page.setViewportSize({ width: 390, height: 844 })
  await assertLayout(page, 'deletion write error')
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.keyboard.press('Escape')
  await assertFocus(firstMenu, 'cancelling a failed delete restores the original menu')
  const secondMenu = page.getByRole('button', { name: `${second.title} 메뉴`, exact: true })
  await secondMenu.focus(); await secondMenu.press('Enter')
  const pinAction = page.getByRole('menuitem', { name: /^(?:고정하기|고정 해제)$/ })
  await pinAction.click()
  assert.equal((await savedHistory()).sessions.length, 2, 'a later unrelated write cannot remove the consultation')
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'legacy-cafe')), true)
  await openDeletion(first.title)
  assert.equal(await deletionAlert.count(), 0, 'reopening has no stale error')
  await confirmDeletion.press('Enter')
  await assertFocus(newChat, 'when the deleted menu disappears, focus returns to new consultation')
  await page.waitForFunction(async () => !(await window.qa.hasReport(901, 'legacy-cafe')))
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'report-second')), true)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pingdom-ai-consultation-history-v1:901')).activeSessionId), second.id)
  await restoredReport.waitFor()
  await openDeletion(second.title)
  await failNextHistoryWrite()
  await confirmDeletion.click()
  await deletionAlert.waitFor()
  assert.equal((await savedHistory()).activeSessionId, second.id)
  assert.equal((await savedHistory()).sessions.length, 1)
  assert.equal(await page.evaluate(() => window.qa.hasReport(901, 'report-second')), true)
  // The same dialog can retry after storage access returns.
  await confirmDeletion.click()
  await assertFocus(newChat, 'deleting the active consultation applies the same fallback')
  await page.waitForFunction(async () => !(await window.qa.hasReport(901, 'report-second')))
  await page.getByRole('textbox', { name: 'AI 질문 입력' }).waitFor()
  assert.equal(await restoredReport.count(), 0)
  assert.equal(await page.evaluate(() => window.qa.requests.length), 0)
  assert.deepEqual(deletionErrors, [])
  console.log('PASS actual page: deletion write failures preserve sessions and PDFs; cancel and retry work with keyboard focus')
  await deletionContext.close()
  for (const mode of ['corrupt', 'blocked', 'write-denied']) {
    const context = await browser.newContext()
    const testPage = await context.newPage()
    const errors = []
    testPage.on('pageerror', error => errors.push(error.message))
    await testPage.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort())
    await testPage.addInitScript(mode => {
      if (mode === 'corrupt') localStorage.setItem('pingdom-ai-consultation-history-v1:901', '{broken')
      else if (mode === 'blocked') {
        const get = Storage.prototype.getItem, set = Storage.prototype.setItem
        Storage.prototype.getItem = function (...args) { if (this === localStorage) throw new Error('Synthetic storage denial'); return get.apply(this, args) }
        Storage.prototype.setItem = function (...args) { if (this === localStorage) throw new Error('Synthetic storage denial'); return set.apply(this, args) }
      } else {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (this === localStorage && key.startsWith('pingdom-ai-consultation-history-v1:')) throw new Error('Synthetic quota')
          return set.call(this, key, value)
        }
      }
    }, mode)
    await testPage.goto(base)
    await testPage.getByRole('textbox', { name: 'AI 질문 입력' }).waitFor()
    await testPage.getByText(mode === 'write-denied' ? /브라우저에 저장하지 못했습니다/ : /저장된 상담 일부를 불러오지 못했습니다/).waitFor()
    if (mode === 'corrupt') {
      assert.equal(await testPage.evaluate(() => localStorage.getItem('pingdom-ai-consultation-history-v1:901')), '{broken')
    }
    assert.deepEqual(errors, [])
    console.log(`PASS storage ${mode}: initial screen remains usable and explains the failure`)
    await context.close()
  }
} catch (error) {
  if (page && !page.isClosed()) { await page.screenshot({ path: join(output, 'failure.png') }); console.log((await page.locator('body').innerText()).slice(-6000)) }
  throw error
} finally { await browser?.close(); await server.close() }
