import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../..')
const samplesOnly = process.argv.includes('--samples')
const fullMode = !samplesOnly || process.argv.includes('--full')
const outArg = process.argv.find((v) => v.startsWith('--out='))?.slice(6)
const fromFrameArg = process.argv.find((v) => v.startsWith('--from-frame='))?.slice(13)
const fromFrame = fromFrameArg ? Math.max(0, Number.parseInt(fromFrameArg, 10) || 0) : 0
const rangesArg = process.argv.find((v) => v.startsWith('--ranges='))?.slice(9)
const frameRanges = rangesArg
  ? rangesArg.split(',').map((part) => {
      const [a, b] = part.split('-').map((n) => Number.parseInt(n, 10))
      return [a, Number.isNaN(b) ? a : b]
    })
  : null
const renderDir = resolve(root, outArg ?? '.tmp/promo-s1-vertical/render')
const promoOutDir = resolve(root, 'site/promo/s1-vertical')
const samplesDir = join(promoOutDir, 'samples')
const chromePath = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const S1_VERTICAL_REQUIRED_SOURCES = ['stage-s1-vertical.html', 's1-vertical.css', 'film-s1-vertical.js', 's1-copy.js']
const S1_VERTICAL_OPTIONAL_SOURCES = ['s1-vertical-transitions.js', 's1-transitions.js']

const SAMPLE_FRAMES = [
  { id: 'shot-01-clapper', file: 'shot-01-clapper.png', t: 1.35, kind: 'shot', label: 'Shot 01 · 尚兴开涂' },
  { id: 'shot-02-plaza', file: 'shot-02-plaza.png', t: 4.4, kind: 'shot', label: 'Shot 02 · 尚兴塔主舞台' },
  { id: 'shot-03-split-a', file: 'shot-03-split-a.png', t: 7.2, kind: 'shot', label: 'Shot 03A · 橙蓝分屏' },
  { id: 'shot-03-split-swap', file: 'shot-03-split-swap.png', t: 8.42, kind: 'shot', label: 'Shot 03B · 钴蓝涂墨波' },
  { id: 'shot-04-manga', file: 'shot-04-manga.png', t: 12.1, kind: 'shot', label: 'Shot 04 · 漫画三格' },
  { id: 'shot-05-fest', file: 'shot-05-fest.png', t: 14.9, kind: 'shot', label: 'Shot 05 · 祭典点灯' },
  { id: 'shot-06-cobalt', file: 'shot-06-cobalt.png', t: 18.0, kind: 'shot', label: 'Shot 06 · 电光钴蓝' },
  { id: 'shot-07-diff', file: 'shot-07-diff.png', t: 20.6, kind: 'shot', label: 'Shot 07A · 深靛 Diff' },
  { id: 'shot-07-mobile', file: 'shot-07-mobile.png', t: 22.6, kind: 'shot', label: 'Shot 07B · 窄屏与设置' },
  { id: 'shot-08-finale', file: 'shot-08-finale.png', t: 28.0, kind: 'shot', label: 'Shot 08 · 尚兴终局' },
  { id: 'tx-01-clapper', file: 'tx-01-clapper.png', t: 0.28, kind: 'transition', label: 'TX 01 · 场记板打板' },
  { id: 'tx-02-slosher', file: 'tx-02-slosher.png', t: 2.6, kind: 'transition', label: 'TX 02 · 泼桶泼墨' },
  { id: 'tx-03-charger', file: 'tx-03-charger.png', t: 6.2, kind: 'transition', label: 'TX 03 · 狙击激光' },
  { id: 'tx-04-superjump', file: 'tx-04-superjump.png', t: 10.2, kind: 'transition', label: 'TX 04 · 超级跳着陆' },
  { id: 'tx-05-kraken', file: 'tx-05-kraken.png', t: 13.8, kind: 'transition', label: 'TX 05 · 大王乌贼旋涡' },
  { id: 'tx-06-zapfish', file: 'tx-06-zapfish.png', t: 23.8, kind: 'transition', label: 'TX 06 · 大电池鲶鱼闪电' },
]

const CANONICAL_SHOTS = [
  { file: 'shot-01.png', frame: Math.round(1.35 * 30), t: 1.35 },
  { file: 'shot-02.png', frame: Math.round(4.4 * 30), t: 4.4 },
  { file: 'shot-03.png', frame: Math.round(8.42 * 30), t: 8.42 },
  { file: 'shot-04.png', frame: Math.round(12.1 * 30), t: 12.1 },
  { file: 'shot-05.png', frame: Math.round(14.9 * 30), t: 14.9 },
  { file: 'shot-06.png', frame: Math.round(18.0 * 30), t: 18.0 },
  { file: 'shot-07.png', frame: Math.round(20.6 * 30), t: 20.6 },
  { file: 'shot-08.png', frame: Math.round(28.0 * 30), t: 28.0 },
]

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const countMetric = (value) => (Array.isArray(value) ? value.length : Number(value ?? 0))

function formatJsonFiles(paths) {
  const biomeBin = join(root, 'node_modules/@biomejs/biome/bin/biome')
  const result = spawnSync(process.execPath, [biomeBin, 'format', '--write', ...paths], { cwd: root, encoding: 'utf8', windowsHide: true })
  if (result.status !== 0) throw Error(`biome format failed: ${result.stderr || result.stdout}`)
}

async function collectSourceSha256() {
  const sourceSha256 = {}
  for (const file of S1_VERTICAL_REQUIRED_SOURCES) {
    sourceSha256[file] = sha256(await readFile(join(here, file)))
  }
  for (const file of S1_VERTICAL_OPTIONAL_SOURCES) {
    const fullPath = join(here, file)
    try {
      await access(fullPath)
      sourceSha256[file] = sha256(await readFile(fullPath))
    } catch {}
  }
  return sourceSha256
}

function startStaticServer(rootDir) {
  const normalizedRoot = resolve(rootDir)
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
      const rel = urlPath.replace(/^\/+/, '')
      const targetPath = resolve(normalizedRoot, rel)
      if (!targetPath.startsWith(normalizedRoot)) {
        res.writeHead(403)
        res.end('Forbidden')
        return
      }
      const data = await readFile(targetPath)
      const mime = MIME_TYPES[extname(targetPath).toLowerCase()] ?? 'application/octet-stream'
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' })
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end('Not Found')
    }
  })
  return new Promise((res, rej) => {
    server.once('error', rej)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      res({ server, port: addr.port })
    })
  })
}

async function launchChromeCdp(profileDir) {
  await mkdir(profileDir, { recursive: true })
  const child = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${profileDir}`,
      '--window-size=1080,1440',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true },
  )

  let cdpPort = null
  let stderrText = ''
  child.stderr.on('data', (chunk) => {
    const text = chunk.toString('utf8')
    stderrText += text
    const match = text.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//)
    if (match) cdpPort = Number(match[1])
  })

  for (let i = 0; i < 150; i++) {
    if (cdpPort === null) {
      try {
        const activePort = (await readFile(join(profileDir, 'DevToolsActivePort'), 'utf8')).trim().split(/\r?\n/)[0]
        if (activePort && /^\d+$/.test(activePort)) cdpPort = Number(activePort)
      } catch {}
    }
    if (cdpPort !== null) break
    if (child.exitCode !== null) throw Error(`Chrome exited early (${child.exitCode}): ${stderrText}`)
    await wait(100)
  }
  if (cdpPort === null) throw Error(`Chrome CDP port not discovered: ${stderrText}`)

  let target = null
  for (let i = 0; i < 100; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json()
      target = targets.find((t) => t.type === 'page')
      if (target) break
    } catch {}
    await wait(100)
  }
  if (!target) throw Error('Chrome CDP page target not found')

  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    socket.onopen = res
    socket.onerror = rej
  })

  let nextId = 0
  const pending = new Map()
  const errors = []
  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    const entry = pending.get(msg.id)
    if (entry) {
      clearTimeout(entry.timer)
      pending.delete(msg.id)
      if (msg.error) entry.rej(Error(msg.error.message))
      else entry.res(msg.result)
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params)
    }
  }

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++nextId
      const timer = setTimeout(() => {
        pending.delete(id)
        rej(Error(`${method} timeout`))
      }, 60000)
      pending.set(id, { res, rej, timer })
      socket.send(JSON.stringify({ id, method, params }))
    })

  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails))
    return result.result.value
  }

  await send('Page.enable')
  await send('Runtime.enable')

  const close = async () => {
    if (socket.readyState === 1) {
      try {
        await send('Browser.close')
      } catch {}
      socket.close()
    }
    if (child.exitCode === null) child.kill('SIGKILL')
  }

  return { send, evaluate, errors, close }
}

function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

async function renderContactSheet(cdp, httpPort, sampleEntries, outPath) {
  const sheetW = 2400
  const cols = 4
  const rows = Math.ceil(sampleEntries.length / cols)
  const headerH = 112
  const pad = 28
  const gap = 20
  const cardW = Math.floor((sheetW - pad * 2 - gap * (cols - 1)) / cols)
  const imgH = Math.round((cardW * 4) / 3)
  const captionH = 44
  const cardH = imgH + captionH
  const sheetH = headerH + pad + rows * cardH + (rows - 1) * gap + pad

  const cardsHtml = sampleEntries
    .map((entry) => {
      const imgUrl = `http://127.0.0.1:${httpPort}/site/promo/s1-vertical/samples/${encodeURIComponent(entry.file)}?v=${Date.now()}`
      const badgeClass = entry.kind === 'transition' ? 'badge badge--tx' : 'badge badge--shot'
      const badgeText = entry.kind === 'transition' ? 'TX' : 'SHOT'
      return `<article class="card">
        <div class="thumb"><img src="${imgUrl}" alt="${escapeHtml(entry.id)}"></div>
        <div class="meta">
          <span class="${badgeClass}">${badgeText}</span>
          <span class="id">${escapeHtml(entry.id)}</span>
          <span class="time">${entry.t.toFixed(2)}s</span>
          <span class="label">${escapeHtml(entry.label)}</span>
        </div>
      </article>`
    })
    .join('')

  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    @font-face { font-family: "Nunito"; font-weight: 700; src: url("http://127.0.0.1:${httpPort}/site/assets/fonts/nunito-700.woff2") format("woff2"); }
    @font-face { font-family: "Nunito"; font-weight: 900; src: url("http://127.0.0.1:${httpPort}/site/assets/fonts/nunito-900.woff2") format("woff2"); }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${sheetW}px; height: ${sheetH}px; overflow: hidden;
      background: #151722; color: #f6f3e8;
      font-family: "Nunito", "Microsoft YaHei", "PingFang SC", sans-serif;
    }
    header {
      height: ${headerH}px; padding: 0 ${pad}px;
      display: flex; align-items: center; justify-content: space-between;
      background: linear-gradient(100deg, #1b1e2e 0%, #151722 62%, #1d2440 100%);
      border-bottom: 4px solid #ff8414;
    }
    .title { display: flex; align-items: center; gap: 16px; }
    .tag {
      background: #ffe119; color: #141412; font-weight: 900; font-size: 20px;
      padding: 6px 14px; border-radius: 8px; border: 3px solid #141412;
      box-shadow: 3px 3px 0 #ff8414;
    }
    h1 { font-size: 34px; font-weight: 900; letter-spacing: 0.02em; }
    .sub { font-size: 18px; color: #c7cde0; font-weight: 700; }
    .grid {
      padding: ${pad}px;
      display: grid; grid-template-columns: repeat(${cols}, ${cardW}px); gap: ${gap}px;
    }
    .card {
      width: ${cardW}px; height: ${cardH}px;
      background: #1d202e; border: 3px solid #2e344d; border-radius: 10px; overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    }
    .thumb { width: 100%; height: ${imgH}px; background: #0e111a; overflow: hidden; }
    .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .meta {
      height: ${captionH}px; padding: 0 12px;
      display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700;
      border-top: 2px solid #2b3048;
    }
    .badge {
      font-size: 11px; font-weight: 900; padding: 2px 7px; border-radius: 999px;
      letter-spacing: 0.06em; flex-shrink: 0;
    }
    .badge--shot { background: #ff8414; color: #141412; }
    .badge--tx { background: #2b5eff; color: #fffbe7; }
    .id { color: #ffe119; font-weight: 900; flex-shrink: 0; }
    .time { color: #a9adc2; font-variant-numeric: tabular-nums; flex-shrink: 0; }
    .label { color: #f6f3e8; margin-left: auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  </style></head><body>
    <header>
      <div class="title">
        <span class="tag">TURF WAR // 01 · 3:4</span>
        <h1>SPLAT-STREET · 01 VERTICAL KEYFRAMES &amp; TRANSITIONS</h1>
      </div>
      <div class="sub">1080×1440 Logical · 2160×2880 DSF=2 Capture · 8 Shots + 6 S1 Transitions (${sampleEntries.length} Frames)</div>
    </header>
    <main class="grid">${cardsHtml}</main>
  </body></html>`

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: sheetW, height: sheetH, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Page.setDocumentContent', { frameId: (await cdp.send('Page.getFrameTree')).frameTree.frame.id, html })
  await cdp.evaluate(
    'document.fonts.ready.then(() => Promise.all([...document.images].map((img) => img.complete ? 0 : new Promise((r) => { img.onload = img.onerror = r })))).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))',
  )
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false })
  await writeFile(outPath, Buffer.from(shot.data, 'base64'))
}

function summarizeDiagnostics(records) {
  let safeAreaViolationCount = 0
  let textOverflowCount = 0
  let particleOverlapCount = 0
  let nonTransitionParticleOverlapCount = 0
  let maxSafeAreaViolations = 0
  let maxTextOverflowCount = 0
  let maxParticleOverlaps = 0
  const shotsSeen = new Set()
  const transitionsSeen = new Set()

  for (const rec of records) {
    const d = rec.diagnostics ?? rec
    const sav = countMetric(d?.safeAreaViolations)
    const tov = countMetric(d?.textOverflowCount)
    const pov = countMetric(d?.particleOverlaps)
    safeAreaViolationCount += sav
    textOverflowCount += tov
    particleOverlapCount += pov
    if (!d?.inTransition) nonTransitionParticleOverlapCount += pov
    if (sav > maxSafeAreaViolations) maxSafeAreaViolations = sav
    if (tov > maxTextOverflowCount) maxTextOverflowCount = tov
    if (pov > maxParticleOverlaps) maxParticleOverlaps = pov
    if (d?.shotId) shotsSeen.add(d.shotId)
    if (d?.inTransition && d?.transitionType) transitionsSeen.add(d.transitionType)
  }

  return {
    totalFrames: records.length,
    safeAreaViolationCount,
    textOverflowCount,
    particleOverlapCount,
    nonTransitionParticleOverlapCount,
    maxSafeAreaViolations,
    maxTextOverflowCount,
    maxParticleOverlaps,
    shotsSeen: [...shotsSeen],
    transitionsSeen: [...transitionsSeen],
  }
}

await mkdir(promoOutDir, { recursive: true })
await mkdir(samplesDir, { recursive: true })
if (fullMode) await mkdir(renderDir, { recursive: true })

await mkdir(join(root, '.tmp'), { recursive: true })
const tempRoot = await mkdtemp(join(root, '.tmp/s1-vcapture-'))
const { server, port: httpPort } = await startStaticServer(root)
let cdp = null

try {
  cdp = await launchChromeCdp(join(tempRoot, 'chrome-profile'))
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1440, deviceScaleFactor: 2, mobile: false })
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/site/promo/source/s1/stage-s1-vertical.html?capture=1` })

  for (let i = 0; i < 200; i++) {
    if (await cdp.evaluate('window.__PROMO_READY__ === true')) break
    if (i === 199) throw Error('S1 vertical stage did not reach window.__PROMO_READY__ === true')
    await wait(100)
  }
  await cdp.evaluate('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))')

  const spec = await cdp.evaluate('window.PROMO_SPEC')
  const fonts = await cdp.evaluate('Array.from(document.fonts).map((f) => ({ family: f.family, weight: String(f.weight), status: f.status }))')
  const started = Date.now()

  const renderAt = async (t) => {
    await cdp.evaluate(`Promise.resolve(window.setPromoTime(${t})).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))`)
    const diag = await cdp.evaluate('window.getPromoDiagnostics()')
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false })
    return { png: Buffer.from(shot.data, 'base64'), diagnostics: diag }
  }

  const sourceSha256 = await collectSourceSha256()

  if (samplesOnly && !process.argv.includes('--full')) {
    const sampleResults = []
    for (const [idx, item] of SAMPLE_FRAMES.entries()) {
      const { png, diagnostics } = await renderAt(item.t)
      await writeFile(join(samplesDir, item.file), png)
      sampleResults.push({ ...item, diagnostics })
      console.log(`Sample ${idx + 1}/${SAMPLE_FRAMES.length}: ${item.file} @ ${item.t.toFixed(2)}s`)
    }

    if (cdp.errors.length > 0) throw Error(`Stage runtime exceptions: ${JSON.stringify(cdp.errors)}`)

    const summary = summarizeDiagnostics(sampleResults)
    const report = {
      mode: 'samples',
      generatedAt: new Date().toISOString(),
      elapsedSeconds: (Date.now() - started) / 1000,
      width: 1080,
      height: 1440,
      sampling: { width: 2160, height: 2880, dsf: 2 },
      spec,
      fonts,
      consoleErrors: cdp.errors,
      sourceSha256,
      summary,
      samples: sampleResults,
    }
    const samplesDiagPath = join(promoOutDir, 'samples-diagnostics.json')
    await writeFile(samplesDiagPath, `${JSON.stringify(report, null, 2)}\n`)
    formatJsonFiles([samplesDiagPath])
    await renderContactSheet(cdp, httpPort, SAMPLE_FRAMES, join(promoOutDir, 'contact-sheet.png'))
    console.log(
      `Samples complete: ${SAMPLE_FRAMES.length} PNGs + contact-sheet.png (${report.elapsedSeconds.toFixed(1)}s) | safeAreaViolations=${summary.safeAreaViolationCount} textOverflow=${summary.textOverflowCount} nonTxParticleOverlaps=${summary.nonTransitionParticleOverlapCount}`,
    )
  } else {
    const totalFrames = Number(spec?.totalFrames ?? 900)
    const fps = Number(spec?.fps ?? 30)
    let diagnostics = []
    if (frameRanges || fromFrame > 0) {
      const existingDiag = JSON.parse(await readFile(join(renderDir, 'frame-diagnostics.json'), 'utf8'))
      if (!Array.isArray(existingDiag) || existingDiag.length < totalFrames) {
        throw Error(`Cannot run incremental capture: existing frame-diagnostics.json has ${existingDiag?.length ?? 0} entries`)
      }
      diagnostics = frameRanges ? existingDiag.slice() : existingDiag.slice(0, fromFrame)
      console.log(
        frameRanges ? `Re-rendering ranges ${rangesArg}` : `Reusing cached frames 0..${fromFrame - 1}; re-rendering frames ${fromFrame}..${totalFrames - 1}`,
      )
    }

    for (let i = fromFrame; i < totalFrames; i++) {
      if (frameRanges && !frameRanges.some(([a, b]) => i >= a && i <= b)) continue
      const t = i / fps
      const { png, diagnostics: diag } = await renderAt(t)
      await writeFile(join(renderDir, `frame_${String(i).padStart(4, '0')}.png`), png)
      diagnostics[i] = diag
      if (i % 30 === 0 || i === totalFrames - 1) {
        console.log(`Captured ${i + 1}/${totalFrames} (${t.toFixed(2)}s)`)
      }
    }

    const determinism = []
    for (const t of [18.0, 8.9, 18.0, 27.5, 28.5, 29.9666667]) {
      const { png } = await renderAt(t)
      determinism.push({ time: t, sha256: sha256(png) })
    }
    if (determinism[0].sha256 !== determinism[2].sha256) throw Error('setPromoTime is not deterministic across non-sequential calls')
    if (determinism[3].sha256 !== determinism[4].sha256 || determinism[3].sha256 !== determinism[5].sha256) {
      throw Error('ending is not static across [27.50, 28.50, 29.967]')
    }
    if (cdp.errors.length > 0) throw Error(`Stage runtime exceptions: ${JSON.stringify(cdp.errors)}`)

    for (const shot of CANONICAL_SHOTS) {
      const src = join(renderDir, `frame_${String(shot.frame).padStart(4, '0')}.png`)
      await copyFile(src, join(promoOutDir, shot.file))
    }

    for (const item of SAMPLE_FRAMES) {
      const frameIdx = Math.min(totalFrames - 1, Math.max(0, Math.round(item.t * fps)))
      await copyFile(join(renderDir, `frame_${String(frameIdx).padStart(4, '0')}.png`), join(samplesDir, item.file))
    }

    const summary = summarizeDiagnostics(diagnostics)
    const manifest = {
      width: 1080,
      height: 1440,
      logicalStage: { width: Number(spec?.width ?? 1080), height: Number(spec?.height ?? 1440) },
      sampling: { width: 2160, height: 2880, dsf: 2 },
      fps,
      duration: Number(spec?.duration ?? 30),
      frames: totalFrames,
      elapsedSeconds: (Date.now() - started) / 1000,
      determinism,
      fonts,
      consoleErrors: cdp.errors,
      sourceSha256,
      summary,
    }

    const outManifestPath = join(promoOutDir, 'capture-manifest.json')
    await writeFile(join(renderDir, 'capture-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
    await writeFile(join(renderDir, 'frame-diagnostics.json'), `${JSON.stringify(diagnostics, null, 2)}\n`)
    await copyFile(join(renderDir, 'capture-manifest.json'), outManifestPath)
    formatJsonFiles([outManifestPath])
    await renderContactSheet(cdp, httpPort, SAMPLE_FRAMES, join(promoOutDir, 'contact-sheet.png'))

    console.log(
      `Full capture complete: ${totalFrames} frames (${manifest.elapsedSeconds.toFixed(1)}s) + 8 shot refs + contact-sheet.png | safeAreaViolations=${summary.safeAreaViolationCount} textOverflow=${summary.textOverflowCount} nonTxParticleOverlaps=${summary.nonTransitionParticleOverlapCount}`,
    )
  }
} finally {
  if (cdp) await cdp.close()
  await new Promise((r) => server.close(r))
  await wait(200)
  await rm(tempRoot, { recursive: true, force: true }).catch(() => {})
}
