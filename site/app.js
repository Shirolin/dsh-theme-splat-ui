const INK_STOPS = [
  [0, 0.6],
  [20, 0.5],
  [50, 0.12],
  [100, 0],
]

const GREEN_HEX = {
  joycon: '#1EDC00',
  neon: '#9AE528',
  lime: '#D3F510',
}

const S1_SIDE_HEX = {
  orange: '#FF8414',
  blue: '#2558FF',
}

const EDITION_LABEL = {
  splatoon2: 'Splatoon 2',
  splatoon1: 'Splatoon 1',
}

const PROMO_EDITIONS = {
  s2: {
    src: 'promo/splat-street-landscape-animatic.mp4',
    poster: 'promo/poster-landscape.webp',
    headingKey: 'landing.promo.heading',
    leadKey: 'landing.promo.lead',
    videoAriaKey: 'landing.promo.videoAria',
    breakdownHref: 'promo/animatic-landscape.html',
    breakdownKey: 'landing.promo.landscapeLink',
  },
  s1: {
    src: 'promo/splat-street-s1-landscape.mp4',
    poster: 'promo/poster-s1-landscape.webp',
    headingKey: 'landing.promo.s1Heading',
    leadKey: 'landing.promo.s1Lead',
    videoAriaKey: 'landing.promo.s1VideoAria',
    breakdownHref: 'promo/s1-animatic.html',
    breakdownKey: 'landing.promo.s1BreakdownLink',
  },
}

const FIXTURES = {
  'conversation-workspace': { width: 940, height: 860 },
  'appearance-panel': { width: 900, height: 900 },
  'deliverables-diff': { width: 760, height: 520 },
  'boot-loading': { width: 900, height: 620 },
}

function inkToVeil(ink) {
  const clamped = Math.min(100, Math.max(0, ink))
  for (let i = 0; i < INK_STOPS.length - 1; i++) {
    const [ink0, veil0] = INK_STOPS[i]
    const [ink1, veil1] = INK_STOPS[i + 1]
    if (clamped <= ink1) {
      const t = (clamped - ink0) / (ink1 - ink0)
      return Math.round((veil0 - t * (veil0 - veil1)) * 1000) / 1000
    }
  }
  return 0
}

const showcase = document.querySelector('#showcase')
const stage = document.querySelector('#showcase-stage')
const viewport = document.querySelector('#showcase-viewport')
const iframe = document.querySelector('#showcase-frame')
const fixturePathCode = document.querySelector('#showcase-fixture-path')
const fixtureOpenLink = document.querySelector('#showcase-open-link')
const fixtureTabs = [...document.querySelectorAll('[data-fixture-tab]')]
const modeButtons = [...document.querySelectorAll('[data-mode-set]')]
const density = document.querySelector('#density')
const densityValue = document.querySelector('#density-value')
const inkPresetButtons = [...document.querySelectorAll('[data-ink-preset]')]
const editionPresetButtons = [...document.querySelectorAll('[data-edition-preset]')]
const editionValue = document.querySelector('#edition-value')
const greenPresetButtons = [...document.querySelectorAll('[data-green-preset]')]
const greenValue = document.querySelector('#green-value')
const greenPanel = document.querySelector('#landing-green-panel')
const s1SidePresetButtons = [...document.querySelectorAll('[data-s1-side-preset]')]
const s1SideValue = document.querySelector('#s1-side-value')
const s1SidePanel = document.querySelector('#landing-s1-side-panel')
const copyButton = document.querySelector('[data-copy]')
const promoSection = document.querySelector('#promo')
const promoHeading = document.querySelector('#promo-heading')
const promoLead = document.querySelector('#promo-lead')
const promoVideo = document.querySelector('#promo-video')
const promoBreakdownLink = document.querySelector('#promo-breakdown-link')
const promoEditionTabs = [...document.querySelectorAll('[data-promo-edition][role="tab"]')]

let activePromoEdition = 's2'

function applyPromoCopy(editionKey) {
  const cfg = PROMO_EDITIONS[editionKey] ?? PROMO_EDITIONS.s2
  const i18n = window.splatSiteI18n
  if (promoHeading) {
    promoHeading.dataset.i18n = cfg.headingKey
    const txt = i18n?.t(cfg.headingKey)
    if (txt) promoHeading.textContent = txt
  }
  if (promoLead) {
    promoLead.dataset.i18n = cfg.leadKey
    const txt = i18n?.t(cfg.leadKey)
    if (txt) promoLead.textContent = txt
  }
  if (promoVideo) {
    promoVideo.dataset.i18nAttr = `aria-label:${cfg.videoAriaKey}`
    const aria = i18n?.t(cfg.videoAriaKey)
    if (aria) promoVideo.setAttribute('aria-label', aria)
  }
  if (promoBreakdownLink) {
    promoBreakdownLink.setAttribute('href', cfg.breakdownHref)
    promoBreakdownLink.dataset.i18n = cfg.breakdownKey
    const txt = i18n?.t(cfg.breakdownKey)
    if (txt) promoBreakdownLink.textContent = txt
  }
}

function setPromoEdition(editionKey) {
  const cfg = PROMO_EDITIONS[editionKey]
  if (!cfg) return
  activePromoEdition = editionKey
  if (promoSection) promoSection.dataset.promoEdition = editionKey
  for (const tab of promoEditionTabs) {
    const active = tab.dataset.promoEdition === editionKey
    tab.classList.toggle('is-active', active)
    tab.setAttribute('aria-selected', String(active))
  }
  if (promoVideo) {
    const canControlMedia = !/jsdom/i.test(navigator.userAgent ?? '')
    if (canControlMedia && typeof promoVideo.pause === 'function') {
      promoVideo.pause()
    }
    if (promoVideo.getAttribute('src') !== cfg.src) {
      promoVideo.setAttribute('src', cfg.src)
    }
    if (promoVideo.getAttribute('poster') !== cfg.poster) {
      promoVideo.setAttribute('poster', cfg.poster)
    }
    if (canControlMedia && typeof promoVideo.load === 'function') {
      promoVideo.load()
    }
  }
  applyPromoCopy(editionKey)
}

for (const tab of promoEditionTabs) {
  tab.addEventListener('click', () => setPromoEdition(tab.dataset.promoEdition))
}

window.splatSiteI18n?.onChange(() => {
  applyPromoCopy(activePromoEdition)
})

const state = {
  mode: 'light',
  fixture: 'conversation-workspace',
  ink: 50,
  edition: 'splatoon2',
  green: 'joycon',
  s1Side: 'orange',
  dirty: false,
}

function layoutStage() {
  if (!stage || !viewport || !iframe) return
  const meta = FIXTURES[state.fixture] ?? FIXTURES['conversation-workspace']
  const stageWidth = stage.clientWidth
  if (!stageWidth) return
  const scale = Math.min(1, stageWidth / meta.width)
  viewport.style.width = `${Math.round(meta.width * scale)}px`
  viewport.style.height = `${Math.round(meta.height * scale)}px`
  iframe.style.width = `${meta.width}px`
  iframe.style.height = `${meta.height}px`
  iframe.style.transform = scale < 1 ? `scale(${scale})` : ''
}

function postAppearance() {
  if (!state.dirty || !iframe?.contentWindow) return
  iframe.contentWindow.postMessage(
    {
      type: 'splat-ui:appearance',
      patch: {
        edition: state.edition,
        veil: inkToVeil(state.ink),
        green: state.green,
        s1Side: state.s1Side,
      },
    },
    '*',
  )
}

function syncFixtureFrame() {
  const src = `showcase/generated/${state.fixture}-${state.mode}.html`
  if (fixturePathCode) fixturePathCode.textContent = src
  if (fixtureOpenLink) fixtureOpenLink.setAttribute('href', src)
  if (iframe && iframe.getAttribute('src') !== src) {
    if (stage) stage.classList.add('is-loading')
    iframe.setAttribute('src', src)
  }
  layoutStage()
}

if (iframe) {
  iframe.addEventListener('load', () => {
    if (stage) stage.classList.remove('is-loading')
    layoutStage()
    postAppearance()
  })
}

if (stage && typeof ResizeObserver === 'function') {
  const observer = new ResizeObserver(layoutStage)
  observer.observe(stage)
} else if (typeof window !== 'undefined') {
  window.addEventListener('resize', layoutStage)
}

function setFixture(name) {
  if (!FIXTURES[name]) return
  state.fixture = name
  for (const tab of fixtureTabs) {
    const active = tab.dataset.fixtureTab === name
    tab.classList.toggle('is-active', active)
    tab.setAttribute('aria-selected', String(active))
  }
  syncFixtureFrame()
}

for (const tab of fixtureTabs) {
  tab.addEventListener('click', () => setFixture(tab.dataset.fixtureTab))
}

function setMode(mode) {
  if (!showcase) return
  state.mode = mode === 'dark' ? 'dark' : 'light'
  showcase.dataset.mode = state.mode
  for (const button of modeButtons) {
    const active = button.dataset.modeSet === state.mode
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }
  syncFixtureFrame()
}

for (const button of modeButtons) {
  button.addEventListener('click', () => setMode(button.dataset.modeSet))
}

function setDensity(value, markDirty = true) {
  const amount = Math.min(100, Math.max(0, Number(value)))
  state.ink = amount
  if (markDirty) state.dirty = true
  if (density && density.value !== String(amount)) density.value = String(amount)
  if (densityValue) densityValue.textContent = `${amount}%`
  if (showcase) showcase.style.setProperty('--paper-density', String(inkToVeil(amount)))
  for (const button of inkPresetButtons) {
    const active = Number(button.dataset.inkPreset) === amount
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }
  postAppearance()
}

if (density) {
  density.addEventListener('input', () => setDensity(density.value, true))
  setDensity(density.value, false)
}

for (const button of inkPresetButtons) {
  button.addEventListener('click', () => setDensity(button.dataset.inkPreset, true))
}

function setGreen(green, markDirty = true) {
  if (!GREEN_HEX[green]) return
  state.green = green
  if (markDirty) state.dirty = true
  if (showcase) showcase.style.setProperty('--stage-accent', GREEN_HEX[green])
  if (greenValue) greenValue.textContent = GREEN_HEX[green]
  for (const button of greenPresetButtons) {
    const active = button.dataset.greenPreset === green
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }
  postAppearance()
}

for (const button of greenPresetButtons) {
  button.addEventListener('click', () => setGreen(button.dataset.greenPreset, true))
}

function setEdition(next, fromUser = false) {
  if (!EDITION_LABEL[next]) return
  state.edition = next
  if (fromUser) state.dirty = true
  if (editionValue) editionValue.textContent = EDITION_LABEL[next]
  for (const button of editionPresetButtons) {
    const active = button.dataset.editionPreset === next
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }
  const isS1 = next === 'splatoon1'
  if (greenPanel) greenPanel.hidden = isS1
  if (s1SidePanel) s1SidePanel.hidden = !isS1
  postAppearance()
}

for (const button of editionPresetButtons) {
  button.addEventListener('click', () => setEdition(button.dataset.editionPreset, true))
}

function setS1Side(next, fromUser = false) {
  if (!S1_SIDE_HEX[next]) return
  state.s1Side = next
  if (fromUser) state.dirty = true
  if (s1SideValue) s1SideValue.textContent = S1_SIDE_HEX[next]
  for (const button of s1SidePresetButtons) {
    const active = button.dataset.s1SidePreset === next
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  }
  postAppearance()
}

for (const button of s1SidePresetButtons) {
  button.addEventListener('click', () => setS1Side(button.dataset.s1SidePreset, true))
}

layoutStage()

if (copyButton) {
  let resetTimer = null
  copyButton.addEventListener('click', async () => {
    const pre = copyButton.closest('.command')?.querySelector('pre')
    const lines = pre ? [...pre.querySelectorAll('code > span')].map((el) => el.textContent.trim()).filter(Boolean) : []
    const text = lines.length > 0 ? lines.join('\n') : (pre?.textContent?.trim() ?? '')
    const i18n = window.splatSiteI18n
    copyButton.classList.remove('is-copied', 'is-error')
    try {
      await navigator.clipboard.writeText(text)
      copyButton.textContent = i18n?.t('landing.install.copied') || '已复制'
      copyButton.classList.add('is-copied')
    } catch {
      copyButton.textContent = i18n?.t('landing.install.copyFailed') || '复制失败，请手动选择'
      copyButton.classList.add('is-error')
    }
    if (resetTimer !== null) window.clearTimeout(resetTimer)
    resetTimer = window.setTimeout(() => {
      resetTimer = null
      copyButton.classList.remove('is-copied', 'is-error')
      copyButton.textContent = window.splatSiteI18n?.t('landing.install.copyBtn') || '复制命令'
    }, 1800)
  })
}

const reveals = document.querySelectorAll('.reveal')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function show(element) {
  element.classList.add('is-visible')
  if (reducedMotion || typeof element.animate !== 'function') return
  element.animate(
    [
      { opacity: 0, transform: 'translateY(24px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
  )
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        show(entry.target)
        observer.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  )
  for (const element of reveals) observer.observe(element)
} else {
  for (const element of reveals) element.classList.add('is-visible')
}
