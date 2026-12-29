import { preview } from 'vite'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

// Optional release check. Requires a production build, Chrome and playwright-core.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 5197, open: false } })
const base = server.resolvedUrls.local[0]
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, timeout: 10000 })
  console.log('Chrome', browser.version())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  // Keep the test anonymous and offline even when the bundle has production credentials.
  await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort())
  await page.addInitScript(() => {
    const make = AudioContext.prototype.createDynamicsCompressor
    AudioContext.prototype.createDynamicsCompressor = function () {
      const master = make.call(this)
      const analyser = this.createAnalyser()
      master.connect(analyser)
      window.peak = () => {
        const signal = new Float32Array(analyser.fftSize)
        analyser.getFloatTimeDomainData(signal)
        return Math.max(...signal.map(Math.abs))
      }
      return master
    }
  })
  await page.goto(base + '#/key')
  const button = name => page.getByRole('button', { name, exact: true })
  await button('Practice settings').tap()
  const settings = page.getByRole('dialog', { name: 'Practice settings' })
  assert.ok(await settings.getByRole('button', { name: 'Calibrate' }).isDisabled())
  await settings.getByLabel('Pitch labels').selectOption('names')
  await page.keyboard.press('Escape')
  await button('Turn sound on').tap()
  const wheel = page.getByRole('radio')
  await wheel.first().waitFor()
  const peak = () => page.evaluate(() => window.peak())
  async function silence(wait) {
    await page.waitForTimeout(wait)
    const level = await peak()
    console.log('Tail peak', level)
    assert.ok(level < 0.0001)
  }
  const dial = page.getByRole('radiogroup', { name: /Circle of fifths/ })
  await dial.scrollIntoViewIfNeeded()
  const bounds = await dial.boundingBox()
  for (const radius of [0.41, 0.255]) {
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      await page.touchscreen.tap(bounds.x + bounds.width * (0.5 + radius * Math.sin(angle)),
        bounds.y + bounds.height * (0.5 - radius * Math.cos(angle)))
    }
  }
  await page.waitForTimeout(120)
  assert.ok(await peak() > 0.001, 'Touch input should sound a chord')
  await silence(1400)
  await wheel.first().focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(160)
  console.log('Wheel peak', await peak())
  assert.ok(await peak() > 0.001)
  for (let i = 0; i < 36; i++) await page.keyboard.press(i % 4 ? 'ArrowRight' : 'ArrowDown')
  await silence(1450)
  await button('Play the tune').tap()
  await button('Play again').waitFor({ timeout: 25000 })
  await silence(1200)
  await wheel.first().dispatchEvent('click')
  await page.waitForTimeout(100)
  await button('Play again').tap()
  await page.waitForTimeout(750)
  await button('Stop').tap()
  await page.waitForTimeout(150)
  for (let i = 0; i < 24; i++) await wheel.nth(i).dispatchEvent('click')
  await silence(1500)
  await wheel.first().dispatchEvent('click')
  await page.waitForTimeout(90)
  await page.evaluate(() => { location.hash = '#/community' })
  await page.getByText('Community challenges', { exact: true }).waitFor()
  await silence(300)
  await button('Practice settings').tap()
  assert.equal(await settings.getByLabel('Pitch labels').inputValue(), 'names')
  await settings.getByLabel('Rhythm syllables').selectOption('counting')
  await button('Calibrate').tap()
  await page.getByRole('dialog', { name: 'Tap calibration' }).waitFor()
  await page.keyboard.press('Escape')
  for (const width of [320, 390, 1280]) {
    await page.goto(base + '#/community')
    await page.setViewportSize({ width, height: 480 })
    await button('How Community works').tap()
    const guide = page.getByRole('dialog', { name: 'How Community works' })
    const topics = guide.locator('details')
    assert.equal(await topics.count(), 6)
    for (const topic of await topics.all()) {
      const summary = topic.locator('summary')
      assert.equal(await summary.locator('svg').count(), 2)
      if (!(await topic.evaluate(el => el.open))) await summary.tap()
      assert.ok(await topic.locator('div').isVisible())
    }
    assert.ok(await guide.getByText(/Existing links still work/).isVisible())
    assert.ok(await guide.evaluate(el => el.scrollWidth <= el.clientWidth && el.clientHeight <= innerHeight))
    await guide.getByRole('button', { name: 'Close' }).tap()
    await guide.waitFor({ state: 'hidden' })
    await page.setViewportSize({ width, height: 844 })
    for (const path of ['community', 'following', 'badges', 'wardrobe', 'collections', 'challenge', 'path', 'key', 'rhythm', 'sequence', 'unmask', 'odd', 'tuner', 'daily', 'atlas', 'account', 'creator-badges', 'credits', '']) {
      await page.evaluate(route => { location.hash = '#/' + route }, path)
      await page.locator('main h1').first().waitFor()
      await page.waitForTimeout(270)
      const [heading, overflow] = await page.evaluate(() => [
        document.querySelector('main h1')?.textContent, document.documentElement.scrollWidth - innerWidth,
      ])
      if (path === 'challenge') {
        const title = page.getByPlaceholder('Melody and rhythm mix')
        await title.fill('   ')
        assert.equal(await button('Copy the link').count(), 0)
        await title.fill('My first challenge')
        await button('Copy the link').waitFor()
        await button('Mode guide').tap()
        const modes = page.getByRole('dialog', { name: 'Mode guide' })
        await modes.getByText('Musical Memory', { exact: true }).waitFor()
        await modes.getByText('Write your own', { exact: true }).tap()
        await modes.getByText('Draw other questions', { exact: true }).waitFor()
        assert.ok(await modes.evaluate(el => el.scrollWidth <= el.clientWidth && el.clientHeight <= innerHeight))
        await page.keyboard.press('Escape')
        await modes.waitFor({ state: 'hidden' })
        assert.equal(await title.inputValue(), 'My first challenge')
      }
      if (path === 'challenge' && width === 320) {
        const mode = page.locator('main li select').first()
        const modes = await mode.locator('option').evaluateAll(options => options.map(o => o.value))
        for (const option of modes) {
          await mode.selectOption(option)
          const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
          if (excess > 0) errors.push({ width, option, excess })
        }
      }
      const mains = await page.locator('main').count()
      if (mains !== 1) errors.push({ width, path, mains })
      if (overflow || !heading || heading === 'This screen could not load') errors.push({ width, path, overflow, heading })
    }
  }
  await page.setViewportSize({width: 390, height: 844})
  await page.goto(base + '#/community')
  const firstStudio = page.getByRole('article').filter({ hasText: 'Toneling studio' }).first()
  await firstStudio.getByRole('button', { name: 'Add to favorites' }).tap()
  await firstStudio.getByText('Add to collection', { exact: true }).tap()
  await firstStudio.getByLabel('Collection name').fill('Browser check')
  await firstStudio.getByRole('button', { name: 'Create and add' }).tap()
  await firstStudio.getByText('In collections (1)').waitFor()
  await page.getByRole('link', { name: 'Collections', exact: true }).tap()
  await page.getByRole('heading', { name: 'Browser check' }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Browser check' }).waitFor()
  await page.getByRole('link', { name: 'Back to Community' }).tap()
  await button('Favorites').tap()
  await button('Remove favorite').waitFor()
  await button('Explore').tap()
  console.log('Guest collection and favorite survived reload')
  const fiveData = { title: 'Five test', seed: 'test', parts: [
    { skill: 'sequence', level: 'custom', count: 1, custom: { kind: 'five', pitches: [21, 108, 60, 61, 60] } },
  ] }
  await page.goto(base + '#/a/2.' + Buffer.from(JSON.stringify(fiveData)).toString('base64url'))
  await button('Turn sound on').tap()
  await button('Start').tap()
  await button('Hear five notes').tap()
  for (const key of ['Octave 0', 'A0', 'Octave 8', 'C8', 'Octave 4', 'C4', 'C#4', 'D4']) {
    await button(key).tap()
  }
  await button('Check guess').tap()
  await page.getByText('Guess 2 of 5').waitFor()
  await page.reload()
  await button('Turn sound on').tap()
  await button('Start').tap()
  await page.getByText('Guess 2 of 5').waitFor()
  await button('Hear five notes').tap()
  await button('C4').tap()
  await button('Check guess').tap()
  await page.getByText('Solved in 2 of 5').waitFor()
  console.log('Pitch Five solved across all octaves')
  console.log('Browser issues', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
