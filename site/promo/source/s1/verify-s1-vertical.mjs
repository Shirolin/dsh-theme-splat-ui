import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../..')
const promoDir = resolve(root, 'site/promo')
const s1OutDir = join(promoDir, 's1-vertical')
const samplesOnly = process.argv.includes('--samples-only')
const allowSilent = process.argv.includes('--allow-silent')
const renderArg = process.argv.find((v) => v.startsWith('--render='))?.slice(9)
const videoArg = process.argv.find((v) => v.startsWith('--video='))?.slice(8)
const renderDir = resolve(root, renderArg ?? '.tmp/promo-s1-vertical/render')
const videoPath = resolve(root, videoArg ?? 'site/promo/splat-street-s1-vertical.mp4')
const chromePath = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const SAFE_AREA = [40, 44, 1040, 1396]
const S1_VERTICAL_REQUIRED_SOURCES = ['stage-s1-vertical.html', 's1-vertical.css', 'film-s1-vertical.js', 's1-copy.js']
const EXPECTED_S1_TRANSITIONS = ['clapper-snap', 'slosher-arc', 'charger-beam', 'super-jump-drop', 'kraken-spiral', 'zapfish-flash']

// 24 sample timestamps spanning all 8 shots, all 6 transitions, and static end [27.50, 28.50, 29.967].
const SAMPLE_CHECK_TIMES = [
  0.28, 0.95, 1.35, 2.6, 4.4, 5.95, 6.2, 7.2, 8.1, 8.42, 10.2, 11.45, 12.1, 13.8, 14.9, 16.0, 18.0, 19.6, 20.6, 22.6, 23.8, 27.5, 28.5, 29.9666667,
]

const CANONICAL_SHOT_META = [
  { time: 1.35, title: '尚兴开涂', image: 'shot-01.png' },
  { time: 4.4, title: '海螺塔主舞台', image: 'shot-02.png' },
  { time: 8.42, title: '橙蓝阵营互换', image: 'shot-03.png' },
  { time: 12.1, title: '漫画三格交互', image: 'shot-04.png' },
  { time: 14.9, title: '祭典午夜点灯', image: 'shot-05.png' },
  { time: 18.0, title: '电光钴蓝夜战', image: 'shot-06.png' },
  { time: 20.6, title: '深靛 Diff 与窄屏', image: 'shot-07.png' },
  { time: 28.0, title: '尚兴广场终局', image: 'shot-08.png' },
]

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const countMetric = (value) => (Array.isArray(value) ? value.length : Number(value ?? 0))

function formatJsonFiles(paths) {
  const biomeBin = join(root, 'node_modules/@biomejs/biome/bin/biome')
  const result = spawnSync(process.execPath, [biomeBin, 'format', '--write', ...paths], { cwd: root, encoding: 'utf8', windowsHide: true })
  if (result.status !== 0) throw Error(`biome format failed: ${result.stderr || result.stdout}`)
}

function runCommand(command, args, encoding = 'utf8') {
  const result = spawnSync(command, args, { encoding, windowsHide: true, maxBuffer: 64 * 1024 * 1024 })
  if (result.status !== 0) {
    const err = Buffer.isBuffer(result.stderr) ? result.stderr.toString('utf8') : result.stderr
    throw Error(`${command} failed (${result.status}): ${err}`)
  }
  return result.stdout
}

function startStaticServer(rootDir) {
  const normalizedRoot = resolve(rootDir)
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
      const targetPath = resolve(normalizedRoot, urlPath.replace(/^\/+/, ''))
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
    server.listen(0, '127.0.0.1', () => res({ server, port: server.address().port }))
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
        const line = (await readFile(join(profileDir, 'DevToolsActivePort'), 'utf8')).trim().split(/\r?\n/)[0]
        if (line && /^\d+$/.test(line)) cdpPort = Number(line)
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

  return {
    send,
    evaluate,
    errors,
    close: async () => {
      if (socket.readyState === 1) {
        try {
          await send('Browser.close')
        } catch {}
        socket.close()
      }
      if (child.exitCode === null) child.kill('SIGKILL')
    },
  }
}

const LOCKED_S2_PATHS = [
  'site/promo/splat-street-landscape-animatic.mp4',
  'site/promo/splat-street-vertical.mp4',
  'site/promo/cover-landscape.png',
  'site/promo/poster-landscape.webp',
  'site/promo/cover-vertical.png',
  'site/promo/poster-vertical.webp',
  'site/promo/social-card.png',
  'site/promo/landscape-animatic',
  'site/promo/source/stage-landscape.html',
  'site/promo/source/landscape.css',
  'site/promo/source/film-landscape.js',
  'site/promo/source/landscape-copy.js',
  'site/promo/source/landscape-transitions.js',
  'site/promo/source/capture-landscape.mjs',
  'site/promo/source/encode-animatic.ps1',
  'site/promo/source/verify-animatic.mjs',
  'site/promo/source/stage-vertical.html',
  'site/promo/source/stage.css',
  'site/promo/source/film-vertical.js',
  'site/promo/source/capture-vertical.mjs',
  'site/promo/source/encode-vertical.ps1',
  'site/promo/source/verify-vertical.mjs',
  'site/promo/source/render-covers.mjs',
]

const LOCKED_S1_LANDSCAPE_PATHS = [
  'site/promo/splat-street-s1-landscape.mp4',
  'site/promo/cover-s1-landscape.png',
  'site/promo/poster-s1-landscape.webp',
  'site/promo/s1-landscape',
  'site/promo/source/s1/stage-s1-landscape.html',
  'site/promo/source/s1/s1-landscape.css',
  'site/promo/source/s1/film-s1-landscape.js',
  'site/promo/source/s1/s1-copy.js',
  'site/promo/source/s1/s1-transitions.js',
  'site/promo/source/s1/capture-s1-landscape.mjs',
  'site/promo/source/s1/render-s1-cover.mjs',
  'site/promo/source/s1/encode-s1-landscape.ps1',
  'site/promo/source/s1/verify-s1-promo.mjs',
]

async function verifyProtectedIntegrity() {
  const lockedPaths = [...LOCKED_S2_PATHS, ...LOCKED_S1_LANDSCAPE_PATHS]

  const diffOut = runCommand('git', ['-C', root, 'diff', '--name-only', 'HEAD', '--', ...lockedPaths]).trim()
  const changedFiles = diffOut ? diffOut.split(/\r?\n/).filter(Boolean) : []
  assert.equal(changedFiles.length, 0, `Locked S2 / S1-landscape promo files modified relative to HEAD: ${changedFiles.join(', ')}`)

  const statusOut = runCommand('git', ['-C', root, 'status', '--porcelain', '--', ...lockedPaths]).trim()
  const dirtyEntries = statusOut ? statusOut.split(/\r?\n/).filter(Boolean) : []
  assert.equal(dirtyEntries.length, 0, `Locked S2 / S1-landscape promo paths have git status changes: ${dirtyEntries.join('; ')}`)

  const s2LandscapeVer = JSON.parse(await readFile(join(promoDir, 'landscape-animatic/verification.json'), 'utf8'))
  assert.equal(
    sha256(await readFile(join(promoDir, 'splat-street-landscape-animatic.mp4'))),
    s2LandscapeVer.videoSha256,
    'Splatoon 2 landscape video SHA256 mismatch!',
  )

  const s2VerticalVer = JSON.parse(await readFile(join(promoDir, 'verification.json'), 'utf8'))
  assert.equal(sha256(await readFile(join(promoDir, 'splat-street-vertical.mp4'))), s2VerticalVer.videoSha256, 'Splatoon 2 vertical video SHA256 mismatch!')

  const s1LandscapeVer = JSON.parse(await readFile(join(promoDir, 's1-landscape/verification.json'), 'utf8'))
  assert.equal(
    sha256(await readFile(join(promoDir, 'splat-street-s1-landscape.mp4'))),
    s1LandscapeVer.videoSha256,
    'Splatoon 1 landscape video SHA256 mismatch!',
  )

  return {
    intact: true,
    s2CheckedCount: LOCKED_S2_PATHS.length,
    s1LandscapeCheckedCount: LOCKED_S1_LANDSCAPE_PATHS.length,
    checkedCount: lockedPaths.length,
    method: 'git-head-diff+video-sha256',
  }
}

function assertDiagnostics(diagnosticsList) {
  const shotsSeen = new Set()
  const transitionsSeen = new Set()
  let nonTransitionChecked = 0

  for (const d of diagnosticsList) {
    assert.ok(d && typeof d === 'object', 'invalid diagnostics entry')
    const tLabel = typeof d.t === 'number' ? `${d.t.toFixed(3)}s` : String(d.t)
    const textOverflow = countMetric(d.textOverflowCount)
    assert.equal(textOverflow, 0, `textOverflowCount=${textOverflow} at ${tLabel} (shot ${d.shotId})`)

    if (d.shotId) shotsSeen.add(d.shotId)
    if (d.inTransition && d.transitionType) transitionsSeen.add(d.transitionType)

    if (!d.inTransition) {
      nonTransitionChecked++
      const safeViolations = countMetric(d.safeAreaViolations)
      assert.equal(safeViolations, 0, `safeAreaViolations at ${tLabel} (shot ${d.shotId}): ${JSON.stringify(d.safeAreaViolations)}`)

      const particleOverlaps = countMetric(d.particleOverlaps)
      assert.equal(particleOverlaps, 0, `nonTxParticleOverlaps=${particleOverlaps} at ${tLabel} (shot ${d.shotId})`)
    }
  }

  assert.equal(shotsSeen.size, 8, `expected all 8 S1 shots covered, got ${shotsSeen.size}: [${[...shotsSeen].join(', ')}]`)
  for (const txType of EXPECTED_S1_TRANSITIONS) {
    assert.ok(transitionsSeen.has(txType), `missing expected S1 transition "${txType}"; observed [${[...transitionsSeen].join(', ')}]`)
  }

  return {
    checked: diagnosticsList.length,
    nonTransitionChecked,
    shotsCovered: shotsSeen.size,
    shotsSeen: [...shotsSeen],
    transitionTypes: [...transitionsSeen],
    textSafeArea: SAFE_AREA,
    textOverflowCount: 0,
    safeAreaViolations: 0,
    nonTxParticleOverlaps: 0,
  }
}

function assertNunitoLoaded(fonts) {
  assert.ok(Array.isArray(fonts), 'missing fonts manifest')
  const loaded = fonts.filter((f) => f.family.replace(/['"]/g, '') === 'Nunito' && f.status === 'loaded')
  assert.ok(loaded.length > 0, `Nunito font failed to load: ${JSON.stringify(fonts)}`)
}

function decodeRawRgbFrame(mp4Path, frameIndex, width, height) {
  const buf = runCommand(
    'ffmpeg',
    ['-v', 'error', '-i', mp4Path, '-vf', `select=eq(n\\,${frameIndex})`, '-vframes', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    null,
  )
  const expectedBytes = width * height * 3
  assert.equal(buf.length, expectedBytes, `decoded RGB buffer length mismatch at frame ${frameIndex}`)
  return buf
}

function meanAbsoluteDiff(bufA, bufB) {
  assert.equal(bufA.length, bufB.length)
  let sum = 0
  for (let i = 0; i < bufA.length; i++) {
    sum += Math.abs(bufA[i] - bufB[i])
  }
  return sum / bufA.length
}

await mkdir(s1OutDir, { recursive: true })

if (samplesOnly) {
  const protectedIntegrity = await verifyProtectedIntegrity()
  await mkdir(join(root, '.tmp'), { recursive: true })
  const tempDir = await mkdtemp(join(root, '.tmp/s1-vverify-'))
  const { server, port: httpPort } = await startStaticServer(root)
  let cdp = null

  try {
    cdp = await launchChromeCdp(join(tempDir, 'chrome-profile'))
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1440, deviceScaleFactor: 2, mobile: false })
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/site/promo/source/s1/stage-s1-vertical.html?capture=1` })

    for (let i = 0; i < 200; i++) {
      if (await cdp.evaluate('window.__PROMO_READY__ === true')) break
      if (i === 199) throw Error('S1 vertical stage did not become ready')
      await wait(100)
    }
    await cdp.evaluate('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))')

    const spec = await cdp.evaluate('window.PROMO_SPEC')
    assert.equal(spec.width, 1080)
    assert.equal(spec.height, 1440)
    assert.equal(spec.fps, 30)
    assert.equal(spec.duration, 30)
    assert.equal(spec.totalFrames, 900)
    assert.equal(spec.staticEndStart, 27.5)

    const fonts = await cdp.evaluate('Array.from(document.fonts).map((f) => ({ family: f.family, weight: String(f.weight), status: f.status }))')
    assertNunitoLoaded(fonts)

    const diagnosticsList = []
    for (const t of SAMPLE_CHECK_TIMES) {
      await cdp.evaluate(`Promise.resolve(window.setPromoTime(${t})).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))`)
      diagnosticsList.push(await cdp.evaluate('window.getPromoDiagnostics()'))
    }
    const frameChecks = assertDiagnostics(diagnosticsList)

    // Non-sequential determinism + static-end pixel check across [27.50, 28.50, 29.967].
    const determinism = []
    for (const t of [18.0, 8.9, 18.0, 27.5, 28.5, 29.9666667]) {
      await cdp.evaluate(`Promise.resolve(window.setPromoTime(${t})).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))`)
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false })
      determinism.push({ time: t, sha256: sha256(Buffer.from(shot.data, 'base64')) })
    }
    assert.equal(determinism[0].sha256, determinism[2].sha256, 'non-sequential setPromoTime(18.0) is not deterministic')
    assert.equal(determinism[3].sha256, determinism[4].sha256, 'ending is not static between 27.50s and 28.50s')
    assert.equal(determinism[3].sha256, determinism[5].sha256, 'ending is not static between 27.50s and 29.967s')
    assert.equal(cdp.errors.length, 0, `stage runtime errors: ${JSON.stringify(cdp.errors)}`)

    const report = {
      status: 'pass',
      mode: 'samples-only',
      edition: 'splatoon1-vertical',
      verifiedAt: new Date().toISOString(),
      spec: {
        width: spec.width,
        height: spec.height,
        fps: spec.fps,
        duration: spec.duration,
        totalFrames: spec.totalFrames,
        staticEndStart: spec.staticEndStart,
      },
      frameChecks,
      determinism,
      fonts,
      protectedIntegrity,
    }
    const samplesVerPath = join(s1OutDir, 'samples-verification.json')
    await writeFile(samplesVerPath, `${JSON.stringify(report, null, 2)}\n`)
    formatJsonFiles([samplesVerPath])
    console.log(
      `PASS (--samples-only): ${SAMPLE_CHECK_TIMES.length} timestamps checked, ${frameChecks.shotsCovered} shots, ${frameChecks.transitionTypes.length} transitions, deterministic + static [27.50..29.967], S2 & S1-landscape intact (${protectedIntegrity.checkedCount} paths)`,
    )
  } finally {
    if (cdp) await cdp.close()
    await new Promise((r) => server.close(r))
    await wait(200)
    await rm(tempDir, { recursive: true, force: true }).catch(() => {})
  }
} else {
  const protectedIntegrity = await verifyProtectedIntegrity()
  const manifest = JSON.parse(await readFile(join(renderDir, 'capture-manifest.json'), 'utf8'))
  const diagnostics = JSON.parse(await readFile(join(renderDir, 'frame-diagnostics.json'), 'utf8'))

  assert.equal(manifest.frames, 900)
  assert.equal(manifest.sampling.dsf, 2)
  assert.deepEqual([manifest.sampling.width, manifest.sampling.height], [2160, 2880])
  assert.equal(manifest.consoleErrors.length, 0)
  assert.ok(Array.isArray(manifest.determinism) && manifest.determinism.length >= 6, 'missing determinism hashes')
  assert.equal(manifest.determinism[0].sha256, manifest.determinism[2].sha256, 'non-sequential setPromoTime is not deterministic')
  assert.equal(manifest.determinism[3].sha256, manifest.determinism[4].sha256, 'ending is not static between 27.50s and 28.50s')
  assert.equal(manifest.determinism[3].sha256, manifest.determinism[5].sha256, 'ending is not static between 27.50s and 29.967s')

  for (const file of S1_VERTICAL_REQUIRED_SOURCES) {
    assert.ok(manifest.sourceSha256?.[file], `manifest missing sourceSha256 for ${file}`)
  }
  for (const [file, expected] of Object.entries(manifest.sourceSha256)) {
    assert.equal(sha256(await readFile(join(here, file))), expected, `S1 vertical source changed after capture: ${file}`)
  }
  assertNunitoLoaded(manifest.fonts)

  assert.equal(diagnostics.length, 900)
  const frameChecks = assertDiagnostics(diagnostics)

  const probe = JSON.parse(runCommand('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', videoPath]))
  const v = probe.streams.find((s) => s.codec_type === 'video' && s.disposition?.attached_pic !== 1)
  const a = probe.streams.find((s) => s.codec_type === 'audio')
  const coverPic = probe.streams.find((s) => s.disposition?.attached_pic === 1)

  assert.ok(v, 'video stream missing')
  assert.ok(coverPic, 'embedded attached_pic cover stream missing')
  assert.equal(coverPic.width, 1080)
  assert.equal(coverPic.height, 1440)

  for (const [key, expected] of Object.entries({
    codec_name: 'h264',
    width: 1080,
    height: 1440,
    r_frame_rate: '30/1',
    avg_frame_rate: '30/1',
    pix_fmt: 'yuv420p',
    color_space: 'bt709',
    color_transfer: 'bt709',
    color_primaries: 'bt709',
    nb_frames: '900',
  })) {
    assert.equal(v[key], expected, `video.${key}`)
  }
  assert.ok(Math.abs(Number(probe.format.duration) - 30) < 0.05, `unexpected format duration: ${probe.format.duration}`)

  if (!allowSilent) {
    assert.ok(a, 'audio stream missing (pass --allow-silent to verify silent preview)')
    assert.equal(a.codec_name, 'aac')
    assert.equal(a.sample_rate, '48000')
    assert.equal(a.channels, 2)
    assert.ok(Math.abs(Number(a.duration) - 30) < 0.25, `unexpected audio duration: ${a.duration}`)
  }

  // Full decode check for bitstream integrity.
  runCommand('ffmpeg', ['-v', 'error', '-xerror', '-i', videoPath, '-f', 'null', '-'])

  // Check MP4 faststart (moov before mdat) and x264 CRF 18.0 marker.
  const bytes = await readFile(videoPath)
  const atoms = []
  for (let pos = 0; pos + 8 <= bytes.length; ) {
    const size = bytes.readUInt32BE(pos)
    const type = bytes.toString('ascii', pos + 4, pos + 8)
    atoms.push({ type, offset: pos })
    if (size < 8) break
    pos += size
  }
  const moov = atoms.find((atom) => atom.type === 'moov')
  const mdat = atoms.find((atom) => atom.type === 'mdat')
  assert.ok(moov && mdat && moov.offset < mdat.offset, 'MP4 is not faststart (moov must precede mdat)')
  assert.ok(bytes.includes('crf=18.0'), 'x264 crf=18.0 encoding parameter not found')

  // Decoded MP4 static-end check across frames 825 (27.50s), 855 (28.50s), and 899 (29.967s).
  const f825 = decodeRawRgbFrame(videoPath, 825, 1080, 1440)
  const f855 = decodeRawRgbFrame(videoPath, 855, 1080, 1440)
  const f899 = decodeRawRgbFrame(videoPath, 899, 1080, 1440)
  const staticDiffMid = meanAbsoluteDiff(f825, f855)
  const staticDiffEnd = meanAbsoluteDiff(f825, f899)
  assert.ok(staticDiffMid <= 1.0, `decoded MP4 static end drifted at 28.50s (MAD=${staticDiffMid.toFixed(3)})`)
  assert.ok(staticDiffEnd <= 1.0, `decoded MP4 static end drifted at 29.967s (MAD=${staticDiffEnd.toFixed(3)})`)

  // Verify standalone cover PNG and poster WebP dimensions.
  const coverStream = JSON.parse(runCommand('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', join(promoDir, 'cover-s1-vertical.png')])).streams[0]
  assert.equal(coverStream.width, 1080)
  assert.equal(coverStream.height, 1440)
  const posterStream = JSON.parse(runCommand('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', join(promoDir, 'poster-s1-vertical.webp')])).streams[0]
  assert.equal(posterStream.width, 1080)
  assert.equal(posterStream.height, 1440)

  const result = {
    status: 'pass',
    edition: 'splatoon1-vertical',
    verifiedAt: new Date().toISOString(),
    video: {
      width: v.width,
      height: v.height,
      fps: 30,
      duration: Number(probe.format.duration),
      frames: 900,
      codec: v.codec_name,
      pixelFormat: v.pix_fmt,
      colorSpace: v.color_space,
      crf: 18,
    },
    audio: a
      ? {
          codec: a.codec_name,
          sampleRate: Number(a.sample_rate),
          channels: a.channels,
          bitRate: Number(a.bit_rate),
          durationSeconds: Number(a.duration),
        }
      : null,
    audioStreams: a ? 1 : 0,
    embeddedCover: true,
    faststart: true,
    fullDecode: true,
    staticEndDecodeMad: {
      t27_50_to_28_50: Number(staticDiffMid.toFixed(4)),
      t27_50_to_29_97: Number(staticDiffEnd.toFixed(4)),
    },
    frameChecks,
    determinism: manifest.determinism,
    fonts: manifest.fonts,
    protectedIntegrity,
    endingStaticFromSeconds: 27.5,
    shots: CANONICAL_SHOT_META,
    videoSha256: sha256(bytes),
  }

  const verificationPath = join(s1OutDir, 'verification.json')
  await writeFile(verificationPath, `${JSON.stringify(result, null, 2)}\n`)
  formatJsonFiles([verificationPath])
  console.log(
    `PASS: 900 frames verified (1080x1440), ${frameChecks.shotsCovered} shots, ${frameChecks.transitionTypes.length} S1 transitions, bt709/faststart/attached_pic OK, static end MAD=${staticDiffEnd.toFixed(4)}, S2 & S1-landscape intact (${protectedIntegrity.checkedCount} paths); ${videoPath}`,
  )
}
