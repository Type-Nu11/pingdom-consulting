import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'

const root = new URL('../', import.meta.url)
const baseline = JSON.parse(readFileSync(new URL('./fixtures/analysis-report-structure-baseline.json', import.meta.url), 'utf8'))
const parse = path => ts.createSourceFile(path, readFileSync(new URL(path, root), 'utf8'), ts.ScriptTarget.Latest, true, path.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
const page = parse('src/pages/home/AiHomePage.tsx')
const source = parse('src/features/analysis/hooks/useAnalysisReport.ts')
const main = page.statements.find(node => node.name?.text === 'AiHomePage')
const hook = source.statements.find(node => node.name?.text === 'useAnalysisReport')
const declarations = block => block.statements.filter(ts.isVariableStatement).flatMap(node => [...node.declarationList.declarations])
const nameOf = node => ts.isArrayBindingPattern(node.name) ? node.name.elements[0].name.text : node.name.text
function canonical(node) {
  const children = []
  ts.forEachChild(node, child => { children.push(canonical(child)) })
  return [node.kind, ...(children.length ? children : [node.text ?? null])]
}
const digest = input => createHash('sha256').update(input).digest('hex')
const hash = node => digest(JSON.stringify(canonical(node)))

test('report states and resource refs have one owner and retain the original initializers', () => {
  assert.equal(baseline.baseCommit, '4c49b5f3010242b319805e47b1716e64f88a52ff')
  assert.equal(baseline.sourcePath, 'src/pages/home/AiHomePage.tsx')
  assert.equal(baseline.hashAlgorithm, 'sha256')
  for (const [name, expected] of Object.entries(baseline.declarations)) {
    const owned = declarations(hook.body).filter(node => nameOf(node) === name)
    assert.equal(owned.length, 1, name)
    assert.equal(hash(owned[0]), expected, name)
    assert.equal(declarations(main.body).filter(node => nameOf(node) === name).length, 0, name)
  }
  assert.equal(hash(source.statements.find(node => node.name?.text === 'AnalysisProgressStage')), baseline.stage)
  assert.equal(hash(declarations(source).find(node => node.name.text === 'ANALYSIS_PROGRESS_MESSAGE_GAP_MS')), baseline.gap)
})

test('report hook uses existing API/storage without owning inputs, consent or consultation state', () => {
  assert.deepEqual(source.statements.filter(ts.isImportDeclaration).map(node => node.moduleSpecifier.text), ['react', '../locationAnalysisReportApi', '../locationAnalysisReportStorage', '../../api/apiClient'])
  assert.doesNotMatch(source.text, /useConsultationFlow|useConsultationHistory|setIsSummaryConfirmed|privacyConsent|localStorage|sessionStorage|pages\//)
  assert.doesNotMatch(page.text, /analysisReportRequestRef|analysisProgressMessageTimerRef|requestLocationAnalysisReport|readLocationAnalysisReport|saveLocationAnalysisReport|deleteLocationAnalysisReport|URL\.createObjectURL/)
  assert.equal(declarations(main.body).filter(node => ts.isCallExpression(node.initializer) && node.initializer.expression.getText(page) === 'useAnalysisReport').length, 1)
  const submit = hook.body.statements.find(node => node.name?.text === 'submitAnalysisReport')
  assert.deepEqual(submit.parameters.map(node => node.name.text), ['buildRequest', 'confirmSummary', 'clearSummaryConfirmation'])
})

function originalHomeStyles() {
  const read = name => readFileSync(new URL(`src/pages/home/${name}`, root), 'utf8')
  const body = (name, first) => {
    const content = read(name)
    const start = content.indexOf(first)
    assert.ok(start >= 0, first)
    return content.slice(start).trimEnd() + '\n\n'
  }
  const sidebar = body('ConsultationSidebar.styles.ts', 'export const Sidebar =')
  const brand = sidebar.indexOf('export const BrandLogo')
  const newChat = sidebar.indexOf('export const NewChatButton')
  assert.ok(brand > 0 && newChat > brand)
  const controls = body('ConsultationControls.styles.ts', 'export const LogoutButton')
  const icon = controls.indexOf('export const iconStroke')
  assert.ok(icon > 0)
  const moved = sidebar.slice(0, brand) + controls.slice(0, icon) + sidebar.slice(brand, newChat)
    + controls.slice(icon + 'export '.length) + sidebar.slice(newChat)
    + body('ConsultationDeleteDialog.styles.ts', 'export const DeleteDialogBackdrop')
  const order = JSON.parse(readFileSync(new URL('./fixtures/consultation-style-order.json', import.meta.url), 'utf8'))
  const declarations = new Map()
  for (const name of ['ConsultingLayout', 'ConsultationStart', 'ConsultationConversation', 'ConsultationComposer']) {
    const source = parse(`src/pages/home/${name}.styles.ts`)
    for (const node of source.statements.filter(ts.isVariableStatement)) {
      const id = node.declarationList.declarations[0].name.text
      assert.ok(!declarations.has(id), id)
      declarations.set(id, node.getText(source))
    }
  }
  assert.deepEqual([...declarations.keys()].sort(), [...order].sort())
  return "import styled, { keyframes } from 'styled-components'\nimport { appColors } from '../../styles/theme'\n\n"
    + order.map(name => (name === 'Workspace' ? moved : '') + declarations.get(name)).join('\n\n') + '\n'
}

test('API and reassembled page styling match the original bytes', () => {
  for (const [path, expected] of Object.entries(baseline.files)) {
    const actual = path === 'src/pages/home/AiHomePage.styles.ts' ? originalHomeStyles() : readFileSync(new URL(path, root))
    assert.equal(digest(actual), expected, path)
  }
})

test('PDF storage keeps the original database version, store and account/session key', () => {
  const storage = parse('src/features/analysis/locationAnalysisReportStorage.ts')
  const constants = new Map(declarations(storage).map(node => [node.name.text, node.initializer.getText(storage)]))
  assert.equal(constants.get('DATABASE_NAME'), "'pingdom-consulting'")
  assert.equal(constants.get('DATABASE_VERSION'), '1')
  assert.equal(constants.get('REPORT_STORE_NAME'), "'location-analysis-reports'")
  const key = storage.statements.find(node => node.name?.text === 'reportKey')
  assert.equal(key.body.statements[0].expression.getText(storage), '`${userId}:${sessionId}`')
})
