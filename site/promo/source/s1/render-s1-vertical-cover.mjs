import { spawn, spawnSync } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../..')
const outDir = resolve(root, 'site/promo')
const coverPng = join(outDir, 'cover-s1-vertical.png')
const posterWebp = join(outDir, 'poster-s1-vertical.webp')
const chromePath = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function runFfmpeg(args) {
  const result = spawnSync('ffmpeg', args, { encoding: 'utf8', windowsHide: true })
  if (result.status !== 0) throw Error(`ffmpeg failed: ${result.stderr}`)
}

function startStaticServer(rootDir, virtualRoutes = {}) {
  const normalizedRoot = resolve(rootDir)
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
      if (Object.hasOwn(virtualRoutes, urlPath)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        res.end(virtualRoutes[urlPath]())
        return
      }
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
  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    const entry = pending.get(msg.id)
    if (entry) {
      clearTimeout(entry.timer)
      pending.delete(msg.id)
      if (msg.error) entry.rej(Error(msg.error.message))
      else entry.res(msg.result)
    }
  }

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++nextId
      const timer = setTimeout(() => {
        pending.delete(id)
        rej(Error(`${method} timeout`))
      }, 30000)
      pending.set(id, { res, rej, timer })
      socket.send(JSON.stringify({ id, method, params }))
    })

  await send('Page.enable')
  await send('Runtime.enable')

  return {
    send,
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

function buildCoverHtml(httpPort) {
  const base = `http://127.0.0.1:${httpPort}`
  const wsOrangeLight = `${base}/site/promo/source/s1/assets/s1-workspace-orange-light.png`
  const wsBlueDark = `${base}/site/promo/source/s1/assets/s1-workspace-blue-dark.png`
  const brandSquid = `${base}/src/client/assets/splatoon1/s1-brand-squid.svg`

  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
@font-face { font-family: "Nunito"; font-weight: 700; src: url("${base}/site/assets/fonts/nunito-700.woff2") format("woff2"); }
@font-face { font-family: "Nunito"; font-weight: 900; src: url("${base}/site/assets/fonts/nunito-900.woff2") format("woff2"); }
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  width: 1080px;
  height: 1440px;
  overflow: hidden;
  position: relative;
  background: #f6f3e8;
  color: #141412;
  font-family: "Nunito", "Microsoft YaHei", "PingFang SC", sans-serif;
}
.bg-halftone {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(
      -45deg,
      rgba(20, 20, 18, 0.045) 0 6px,
      transparent 6px 18px
    );
}
.bg-top-clash {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(112deg, #ff8414 0 11%, transparent 11.2%),
    radial-gradient(circle at 88% 12%, rgba(255, 132, 20, 0.16), transparent 34%);
}
.bg-night-half {
  position: absolute;
  inset: 0;
  clip-path: polygon(0 60%, 100% 45%, 100% 100%, 0 100%);
  background:
    radial-gradient(circle at 82% 58%, rgba(43, 94, 255, 0.42), transparent 46%),
    radial-gradient(circle at 22% 90%, rgba(255, 132, 20, 0.22), transparent 42%),
    linear-gradient(rgba(109, 164, 255, 0.14) 1px, transparent 1px),
    linear-gradient(90deg, rgba(109, 164, 255, 0.14) 1px, transparent 1px),
    #151722;
  background-size: 100% 100%, 100% 100%, 34px 34px, 34px 34px, 100% 100%;
}
.slash-bolt {
  position: absolute;
  left: -80px;
  top: 744px;
  width: 1260px;
  height: 24px;
  background: #ffe119;
  border-top: 5px solid #141412;
  border-bottom: 5px solid #141412;
  transform: rotate(-11.2deg);
  box-shadow: 0 0 28px rgba(255, 225, 25, 0.55);
  z-index: 3;
}
.masthead {
  position: absolute;
  left: 56px;
  right: 56px;
  top: 52px;
  z-index: 8;
}
.masthead-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: #141412;
  color: #f6f3e8;
  font-size: 20px;
  font-weight: 900;
  letter-spacing: 0.08em;
  padding: 10px 22px;
  border-radius: 999px;
  border: 4px solid #141412;
  box-shadow: 6px 6px 0 #ff8414;
}
.eyebrow .num {
  background: #ffe119;
  color: #141412;
  padding: 2px 10px;
  border-radius: 999px;
}
.brand-squid {
  position: absolute;
  right: 8px;
  top: -8px;
  width: 158px;
  height: 158px;
  transform: rotate(9deg);
  filter: drop-shadow(6px 8px 0 rgba(20, 20, 18, 0.9));
  z-index: 9;
}
.brand-squid img {
  width: 100%;
  height: 100%;
  display: block;
}
.title-brand {
  font-size: 62px;
  font-weight: 900;
  line-height: 0.98;
  letter-spacing: -0.02em;
  color: #141412;
  text-shadow: 5px 5px 0 #ffe119;
  margin-bottom: 8px;
}
.title-main {
  font-size: 124px;
  font-weight: 900;
  line-height: 1.02;
  letter-spacing: -0.02em;
  color: #ff8414;
  -webkit-text-stroke: 10px #141412;
  paint-order: stroke fill;
  filter: drop-shadow(7px 8px 0 #2b5eff);
  margin-bottom: 18px;
}
.sub {
  display: inline-block;
  font-size: 28px;
  font-weight: 900;
  color: #141412;
  background: #fffdf6;
  border: 4px solid #141412;
  border-radius: 16px;
  padding: 10px 24px;
  transform: rotate(-1.5deg);
  box-shadow: 6px 6px 0 #141412;
}
.card {
  position: absolute;
  border-radius: 18px;
  padding: 7px;
}
.card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border-radius: 11px;
}
.card.day {
  left: 62px;
  top: 422px;
  width: 726px;
  height: 504px;
  background: #fffdf6;
  border: 5px solid #141412;
  box-shadow: 12px 14px 0 #ff8414;
  transform: rotate(-2.4deg);
  z-index: 5;
}
.card.night {
  right: 60px;
  top: 686px;
  width: 716px;
  height: 497px;
  background: #151722;
  border: 5px solid #2b5eff;
  box-shadow: 0 0 0 4px #ffe119, 12px 14px 0 #141412;
  transform: rotate(2.1deg);
  z-index: 7;
}
.badge-mode {
  position: absolute;
  top: -18px;
  right: 22px;
  font-size: 17px;
  font-weight: 900;
  letter-spacing: 0.06em;
  padding: 6px 16px;
  border-radius: 999px;
  border: 3.5px solid #141412;
}
.card.day .badge-mode {
  background: #ff8414;
  color: #141412;
  box-shadow: 4px 4px 0 #141412;
}
.card.night .badge-mode {
  background: #2b5eff;
  color: #fffbe7;
  border-color: #ffe119;
  box-shadow: 4px 4px 0 #141412;
}
.tape {
  position: absolute;
  width: 88px;
  height: 22px;
  border: 3.5px solid #141412;
}
.tape.day-t { left: -18px; top: -8px; background: #ffe119; transform: rotate(-28deg); }
.tape.night-t { right: -18px; bottom: -8px; background: #ff8414; transform: rotate(-26deg); }
.tower-badge {
  position: absolute;
  left: 118px;
  top: 862px;
  width: 136px;
  height: 136px;
  border-radius: 50%;
  background: #141412;
  border: 6px solid #ffe119;
  box-shadow: 0 0 0 5px #141412, 8px 10px 0 #2b5eff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 9;
  transform: rotate(-8deg);
}
.tower-badge .big {
  font-size: 52px;
  font-weight: 900;
  line-height: 0.9;
  color: #ffe119;
}
.tower-badge .small {
  font-size: 14px;
  font-weight: 900;
  letter-spacing: 0.12em;
  color: #ff8414;
}
.bottom-strip {
  position: absolute;
  left: 56px;
  right: 56px;
  bottom: 52px;
  z-index: 8;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}
.pills {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: center;
  gap: 14px;
}
.pill {
  font-size: 22px;
  font-weight: 900;
  padding: 10px 24px;
  border-radius: 999px;
  border: 4px solid #141412;
  box-shadow: 4px 5px 0 #141412;
  white-space: nowrap;
}
.pill.orange { background: #ff8414; color: #141412; }
.pill.blue { background: #2b5eff; color: #fffbe7; border-color: #ffe119; }
.pill.dark { background: #141412; color: #ffe119; border-color: #f6f3e8; }
.footer-tag {
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: #f6f3e8;
  background: rgba(20, 20, 18, 0.88);
  border: 3px solid #2b5eff;
  border-radius: 999px;
  padding: 7px 22px;
  box-shadow: 4px 4px 0 #141412;
}
</style></head><body>
  <div class="bg-halftone"></div>
  <div class="bg-top-clash"></div>
  <div class="bg-night-half"></div>
  <div class="slash-bolt"></div>
  <header class="masthead">
    <div class="masthead-top">
      <div class="eyebrow">INKOPOLIS PLAZA · 2015 <span class="num">01</span></div>
    </div>
    <div class="brand-squid"><img src="${brandSquid}" alt="Splatoon 1 尚兴广场乌贼徽章"></div>
    <div class="title-brand">SPLAT-STREET · 01</div>
    <div class="title-main">尚兴广场</div>
    <div class="sub">橙蓝双主场 · Splatfest 午夜祭典</div>
  </header>
  <div class="card day">
    <img src="${wsOrangeLight}" alt="斯普拉遁 1 橙方白昼工作台">
    <div class="tape day-t"></div>
    <div class="badge-mode">ORANGE DAY · 尚兴白昼</div>
  </div>
  <div class="card night">
    <img src="${wsBlueDark}" alt="斯普拉遁 1 蓝方祭典夜战工作台">
    <div class="tape night-t"></div>
    <div class="badge-mode">SPLATFEST · 电光钴蓝</div>
  </div>
  <div class="tower-badge">
    <span class="big">01</span>
    <span class="small">ZAPFISH</span>
  </div>
  <footer class="bottom-strip">
    <div class="pills">
      <div class="pill orange">橙方 #FF8414</div>
      <div class="pill blue">钴蓝 #2B5EFF</div>
      <div class="pill dark">S1 &amp; S2 双世代</div>
    </div>
    <div class="footer-tag">TURF WAR // 01 · SPLAT-STREET</div>
  </footer>
</body></html>`
}

for (const assetPath of [
  join(here, 'assets/s1-workspace-orange-light.png'),
  join(here, 'assets/s1-workspace-blue-dark.png'),
  join(root, 'src/client/assets/splatoon1/s1-brand-squid.svg'),
]) {
  try {
    await access(assetPath)
  } catch {
    throw Error(`Missing required S1 asset for vertical cover rendering: ${assetPath}`)
  }
}

await mkdir(outDir, { recursive: true })
await mkdir(join(root, '.tmp'), { recursive: true })
const tempDir = await mkdtemp(join(root, '.tmp/s1-vcover-'))
let httpPort = 0
const { server, port } = await startStaticServer(root, { '/__s1-vcover__.html': () => buildCoverHtml(httpPort) })
httpPort = port
let cdp = null

try {
  cdp = await launchChromeCdp(join(tempDir, 'chrome-profile'))
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1440, deviceScaleFactor: 2, mobile: false })
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/__s1-vcover__.html` })
  for (let i = 0; i < 100; i++) {
    const ready = await cdp.send('Runtime.evaluate', {
      expression: 'location.pathname === "/__s1-vcover__.html" && document.readyState === "complete"',
      returnByValue: true,
    })
    if (ready.result?.value === true) break
    if (i === 99) throw Error('S1 vertical cover document did not finish loading')
    await wait(50)
  }
  await cdp.send('Runtime.evaluate', {
    expression:
      'document.fonts.ready.then(() => Promise.all([...document.images].map((img) => img.complete ? 0 : new Promise((r) => { img.onload = img.onerror = r })))).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))',
    awaitPromise: true,
  })
  await wait(120)

  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false })
  const raw2xPng = join(tempDir, 'cover-s1-vertical-2x.png')
  await writeFile(raw2xPng, Buffer.from(data, 'base64'))

  runFfmpeg(['-hide_banner', '-y', '-i', raw2xPng, '-vf', 'scale=1080:1440:flags=lanczos', '-frames:v', '1', '-update', '1', coverPng])
  runFfmpeg(['-hide_banner', '-y', '-i', coverPng, '-c:v', 'libwebp', '-q:v', '88', '-update', '1', posterWebp])
  console.log(`Wrote ${coverPng} (1080x1440 from 2160x2880 supersample) and ${posterWebp} (libwebp q=88)`)
} finally {
  if (cdp) await cdp.close()
  await new Promise((r) => server.close(r))
  await wait(200)
  await rm(tempDir, { recursive: true, force: true }).catch(() => {})
}
