export const WIDTH = 1920
export const HEIGHT = 1080
export const FPS = 30
export const DURATION = 30.0
export const TOTAL_FRAMES = 900
export const STATIC_HOLD_START = 27.5
export const SAFE_AREA = [48, 32, 1872, 1048]
export const REPO_URL = 'github.com/Shirolin/dsh-theme-splat-ui'
export const INSTALL_CMD = 'dsh plugin add dsh-theme-splat-ui'

export const S1_PALETTE = {
  ink: '#14161F',
  inkDeep: '#0D0F18',
  paper: '#F6F3E8',
  paperWarm: '#EDE7D4',
  paperCard: '#FFFDF7',
  cream: '#FFFBE7',
  orange: '#FF8414',
  orangeBright: '#FF9D3B',
  orangeDeep: '#D65A00',
  orangeWash: '#FDE4C8',
  blue: '#2558FF',
  cobalt: '#2B5EFF',
  blueBright: '#5C85FF',
  blueDeep: '#1534B0',
  blueWash: '#DCE5FF',
  yellow: '#FFE119',
  yellowDeep: '#D9B500',
  nightBg: '#151722',
  nightSurface: '#1D2133',
  nightBody: '#121520',
  nightGrid: '#283052',
  nightBorder: '#3C4775',
}

export const S1_ASSET_KEYS = [
  's1-hero-orange-light',
  's1-hero-orange-dark',
  's1-workspace-orange-light',
  's1-workspace-blue-light',
  's1-workspace-blue-dark',
  's1-input-menu-blue-light',
  's1-composer-blue-light',
  's1-appearance-s1-orange',
  's1-appearance-s1-blue',
  's1-diff-dark',
  's1-model-settings-blue-dark',
  's1-mobile-orange-light',
  's1-mobile-orange-dark',
]

export const S1_TRANSITION_WINDOWS = [
  {
    id: '00-01',
    start: 0.0,
    end: 0.45,
    cutAt: 0.28,
    type: 'clapper-snap',
    fromShot: 1,
    toShot: 1,
    primaryColor: S1_PALETTE.yellow,
    secondaryColor: S1_PALETTE.orange,
    tertiaryColor: S1_PALETTE.blue,
    hasFullCover: true,
    hasClipReveal: false,
    cardAreaOnly: false,
    angleDeg: -8,
  },
  {
    id: '01-02',
    start: 2.3,
    end: 2.85,
    cutAt: 2.6,
    type: 'slosher-arc',
    fromShot: 1,
    toShot: 2,
    primaryColor: S1_PALETTE.orange,
    secondaryColor: S1_PALETTE.yellow,
    tertiaryColor: S1_PALETTE.blue,
    hasFullCover: false,
    hasClipReveal: true,
    cardAreaOnly: false,
    angleDeg: -16,
  },
  {
    id: '02-03',
    start: 5.85,
    end: 6.55,
    cutAt: 6.2,
    aimAt: 5.95,
    type: 'charger-beam',
    fromShot: 2,
    toShot: 3,
    primaryColor: S1_PALETTE.orange,
    secondaryColor: S1_PALETTE.yellow,
    tertiaryColor: S1_PALETTE.blue,
    hasFullCover: false,
    hasClipReveal: true,
    cardAreaOnly: false,
    angleDeg: -12,
  },
  {
    id: '03-04',
    start: 9.8,
    end: 10.6,
    cutAt: 10.2,
    lockAt: 9.9,
    type: 'super-jump-drop',
    fromShot: 3,
    toShot: 4,
    primaryColor: S1_PALETTE.blue,
    secondaryColor: S1_PALETTE.yellow,
    tertiaryColor: S1_PALETTE.orange,
    hasFullCover: false,
    hasClipReveal: true,
    cardAreaOnly: false,
    angleDeg: 0,
  },
  {
    id: '04-05',
    start: 13.35,
    end: 14.3,
    cutAt: 13.8,
    buildupAt: 13.45,
    type: 'kraken-spiral',
    fromShot: 4,
    toShot: 5,
    primaryColor: S1_PALETTE.orange,
    secondaryColor: S1_PALETTE.cobalt,
    tertiaryColor: S1_PALETTE.yellow,
    hasFullCover: true,
    hasClipReveal: false,
    cardAreaOnly: false,
    angleDeg: 0,
  },
  {
    id: '05-06',
    start: 15.7,
    end: 16.3,
    cutAt: 16.0,
    aimAt: 15.78,
    type: 'charger-beam',
    fromShot: 5,
    toShot: 6,
    primaryColor: S1_PALETTE.cobalt,
    secondaryColor: S1_PALETTE.yellow,
    tertiaryColor: S1_PALETTE.orange,
    hasFullCover: false,
    hasClipReveal: true,
    cardAreaOnly: false,
    angleDeg: 14,
  },
  {
    id: '06-07',
    start: 19.25,
    end: 19.95,
    cutAt: 19.6,
    type: 'slosher-arc',
    fromShot: 6,
    toShot: 7,
    primaryColor: S1_PALETTE.orange,
    secondaryColor: S1_PALETTE.cobalt,
    tertiaryColor: S1_PALETTE.yellow,
    hasFullCover: false,
    hasClipReveal: true,
    cardAreaOnly: false,
    angleDeg: 16,
  },
  {
    id: '07-swap',
    start: 21.45,
    end: 21.95,
    cutAt: 21.7,
    lockAt: 21.52,
    type: 'super-jump-drop',
    fromShot: 7,
    toShot: 7,
    primaryColor: S1_PALETTE.cobalt,
    secondaryColor: S1_PALETTE.yellow,
    tertiaryColor: S1_PALETTE.orange,
    hasFullCover: false,
    hasClipReveal: false,
    cardAreaOnly: true,
    angleDeg: 0,
  },
  {
    id: '07-08',
    start: 23.4,
    end: 24.2,
    cutAt: 23.8,
    type: 'zapfish-flash',
    fromShot: 7,
    toShot: 8,
    primaryColor: S1_PALETTE.orange,
    secondaryColor: S1_PALETTE.cobalt,
    tertiaryColor: S1_PALETTE.yellow,
    hasFullCover: true,
    hasClipReveal: false,
    cardAreaOnly: false,
    angleDeg: 14,
  },
]

const TX = Object.fromEntries(S1_TRANSITION_WINDOWS.map((w) => [w.id, w]))

export const S1_SHOTS = [
  {
    id: 1,
    code: '01',
    start: 0.0,
    end: 2.6,
    cutStart: 0.0,
    cutEnd: TX['01-02'].cutAt,
    mode: 'light',
    team: 'orange',
    layoutPreset: 'clapper-open',
    headline: '尚兴广场，开涂！',
    headlineLines: ['尚兴广场，开涂！'],
    arcadeTag: 'INKOPOLIS TV // LIVE 01',
    subCopy: '2015 尚兴广场 · 大鲶鱼海螺塔 01 实况',
    goStickerAt: 0.95,
    transitionIn: TX['00-01'],
    transitionOut: TX['01-02'],
  },
  {
    id: 2,
    code: '02',
    start: 2.6,
    end: 6.2,
    cutStart: TX['01-02'].cutAt,
    cutEnd: TX['02-03'].cutAt,
    mode: 'light',
    team: 'orange',
    layoutPreset: 'plaza-pan',
    headline: '暖纸街头，2015 满涂。',
    headlineLines: ['暖纸街头，', '2015 满涂。'],
    arcadeTag: 'STAGE 01 // 尚兴白昼',
    subCopy: '暖纸海报质感 × 45° 丝网斜纹 × 干刷双墨',
    zoomAt: 4.1,
    specs: [
      { code: '01', label: '暖纸画布', value: '#F6F3E8 海报纸底' },
      { code: '02', label: '45° 丝网', value: '复古杂志印刷斜纹' },
      { code: '03', label: '干刷双墨', value: '活力橙 × 电光钴蓝' },
    ],
    transitionIn: TX['01-02'],
    transitionOut: TX['02-03'],
  },
  {
    id: 3,
    code: '03',
    start: 6.2,
    end: 10.2,
    cutStart: TX['02-03'].cutAt,
    cutEnd: TX['03-04'].cutAt,
    mode: 'light',
    team: 'versus',
    layoutPreset: 'faction-split',
    headline: '橙方还是蓝方？主场你来选。',
    headlineLines: ['橙方还是蓝方？主场你来选。'],
    arcadeTag: 'TEAM SWAP // 橙 × 钴蓝',
    subCopy: 'S1 独有双阵营实时互换 · 一键切换整套主墨色',
    swapAt: 8.1,
    transitionIn: TX['02-03'],
    transitionOut: TX['03-04'],
  },
  {
    id: 4,
    code: '04',
    start: 10.2,
    end: 13.8,
    cutStart: TX['03-04'].cutAt,
    cutEnd: TX['04-05'].cutAt,
    mode: 'light',
    team: 'blue',
    layoutPreset: 'manga-triptych',
    headline: '斜杠、输入、设置，一格不漏。',
    headlineLines: ['斜杠、输入、设置，一格不漏。'],
    arcadeTag: 'GAMEPAD UI // 交互细节',
    subCopy: '3px 粗黑框漫画分格 · 迷你 GamePad 战术雷达',
    panel1At: 10.75,
    panel2At: 11.45,
    transitionIn: TX['03-04'],
    transitionOut: TX['04-05'],
  },
  {
    id: 5,
    code: '05',
    start: 13.8,
    end: 16.0,
    cutStart: TX['04-05'].cutAt,
    cutEnd: TX['05-06'].cutAt,
    mode: 'dark',
    team: 'fest',
    layoutPreset: 'fest-beacon',
    headline: '祭典点灯！尚兴入夜！',
    headlineLines: ['祭典点灯！尚兴入夜！'],
    arcadeTag: 'SPLATFEST // 橙 VS 蓝',
    beaconTitle: 'SPLATFEST // 午夜尚兴',
    subCopy: '#151722 深靛网格夜空 · 霓虹海螺塔 01 点亮',
    transitionIn: TX['04-05'],
    transitionOut: TX['05-06'],
  },
  {
    id: 6,
    code: '06',
    start: 16.0,
    end: 19.6,
    cutStart: TX['05-06'].cutAt,
    cutEnd: TX['06-07'].cutAt,
    mode: 'dark',
    team: 'blue',
    layoutPreset: 'cobalt-night',
    headline: '深靛夜空，电光钴蓝全开。',
    headlineLines: ['深靛夜空，', '电光钴蓝全开。'],
    arcadeTag: 'NIGHT ARENA // 零反相调校',
    subCopy: '深靛夜幕独立校色，电光钴蓝与暖白字阶清晰并存。',
    captionLines: ['深靛底色零反相独立校色，', '电光钴蓝与暖白字阶锐利清晰。'],
    swatchesAt: 17.4,
    swatches: [
      { hex: '#151722', name: '祭典深靛', tag: 'NIGHT INDIGO', fg: '#FFFBE7' },
      { hex: '#2B5EFF', name: '电光钴蓝', tag: 'ELECTRIC COBALT', fg: '#FFFBE7' },
      { hex: '#FF8414', name: '祭典热橙', tag: 'SPLAT ORANGE', fg: '#141412' },
    ],
    transitionIn: TX['05-06'],
    transitionOut: TX['06-07'],
  },
  {
    id: 7,
    code: '07',
    start: 19.6,
    end: 23.8,
    cutStart: TX['06-07'].cutAt,
    cutEnd: TX['07-08'].cutAt,
    mode: 'dark',
    team: 'versus',
    layoutPreset: 'radar-focus',
    headline: '代码、Diff、窄屏，夜战一样清。',
    headlineLines: ['代码、Diff、窄屏，', '夜战一样清。'],
    arcadeTag: 'PRO LOG // 全组件深靛统一',
    subCopy: '#1D2133 标题栏 · #121520 正文 · 390px 窄屏响应',
    swapAt: TX['07-swap'].cutAt,
    internalTransition: TX['07-swap'],
    transitionIn: TX['06-07'],
    transitionOut: TX['07-08'],
  },
  {
    id: 8,
    code: '08',
    start: 23.8,
    end: 30.0,
    cutStart: TX['07-08'].cutAt,
    cutEnd: DURATION,
    mode: 'split',
    team: 'versus',
    layoutPreset: 'plaza-finale',
    headline: '尚兴广场 01 · 一键开涂！',
    headlineLines: ['尚兴广场 01 · 一键开涂！'],
    arcadeTag: 'GAME! // S1 & S2 双世代支持',
    brandTitle: 'SPLAT-STREET · 01',
    dualGenBadge: 'S1 & S2 双世代支持',
    turfFightStart: 24.1,
    turfLockAt: 26.8,
    transitionIn: TX['07-08'],
    transitionOut: null,
  },
]

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const mix = (a, b, u) => a + (b - a) * u
const smoothstep = (u) => {
  const x = clamp01(u)
  return x * x * (3 - 2 * x)
}

function buildShotSnapshot(shot, index, time) {
  const duration = shot.cutEnd - shot.cutStart
  const localTime = Math.max(0, Math.min(duration, time - shot.cutStart))
  const progress = duration > 0 ? clamp01(localTime / duration) : 0
  return {
    ...shot,
    index,
    localTime,
    duration,
    progress,
    afterSwap: shot.swapAt != null ? time >= shot.swapAt : false,
  }
}

export function getS1ShotAt(t) {
  const time = Number.isFinite(t) ? Math.max(0, Math.min(DURATION, t)) : 0
  let index = S1_SHOTS.findIndex((shot) => time >= shot.cutStart && time < shot.cutEnd)
  if (index === -1) index = S1_SHOTS.length - 1
  return buildShotSnapshot(S1_SHOTS[index], index, time)
}

export function getS1ShotById(id, t) {
  const index = S1_SHOTS.findIndex((shot) => shot.id === Number(id))
  if (index === -1) return null
  const time = Number.isFinite(t) ? Math.max(0, Math.min(DURATION, t)) : S1_SHOTS[index].cutStart
  return buildShotSnapshot(S1_SHOTS[index], index, time)
}

export function getS1ActiveTransition(t) {
  if (!Number.isFinite(t)) return null
  const win = S1_TRANSITION_WINDOWS.find((item) => t >= item.start && t < item.end)
  if (!win) return null
  const duration = win.end - win.start
  const progress = duration > 0 ? clamp01((t - win.start) / duration) : 0
  const cutProgress = duration > 0 ? clamp01((win.cutAt - win.start) / duration) : 0.5
  return {
    ...win,
    progress,
    cutProgress,
    afterCut: t >= win.cutAt,
  }
}

/**
 * Deterministic live Turf War orange share (in [0.18, 0.82]) for the top scoreboard
 * and finale result bar. Locks at exact 50.0% from 26.80s onward (100% static in [27.5, 30.0]).
 */
export function getS1TurfOrangeShare(t) {
  const time = Number.isFinite(t) ? Math.max(0, Math.min(DURATION, t)) : 0
  if (time >= 26.8) return 0.5
  if (time < 2.6) {
    return mix(0.56, 0.62, smoothstep(time / 2.6))
  }
  if (time < 6.2) {
    return 0.62 + Math.sin((time - 2.6) * 2.1) * 0.03
  }
  if (time < 8.1) {
    return mix(0.61, 0.52, smoothstep((time - 6.2) / 1.9))
  }
  if (time < 10.2) {
    return mix(0.52, 0.27, smoothstep((time - 8.1) / 0.55))
  }
  if (time < 13.8) {
    return 0.34 + Math.sin((time - 10.2) * 2.4) * 0.04
  }
  if (time < 16.0) {
    return mix(0.36, 0.55, smoothstep((time - 13.8) / 1.1))
  }
  if (time < 19.6) {
    return mix(0.55, 0.33, smoothstep((time - 16.0) / 1.2))
  }
  if (time < 23.8) {
    return mix(0.33, 0.48, smoothstep((time - 19.6) / 3.6)) + Math.sin((time - 19.6) * 2.8) * 0.03
  }
  // 23.8 - 26.8: dramatic Turf War result tug-of-war converging cleanly to 50.0%
  const u = clamp01((time - 24.1) / 2.7)
  const decay = (1 - u) ** 1.35
  const osc = Math.sin(u * Math.PI * 6.5) * 0.16 * decay + Math.cos(u * Math.PI * 11) * 0.04 * decay
  return Math.max(0.24, Math.min(0.76, 0.5 + osc))
}
