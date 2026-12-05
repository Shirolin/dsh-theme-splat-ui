import type { InkGreen, Palette, Splatoon1Side, ThemeEdition } from './types.ts'

/**
 * Splatoon-inspired ink palette translated to DSH semantic surfaces.
 *
 * The light presentation is the canonical "Turf War" look: a neon lime plaza,
 * white ink-stamped paper and heavy black outlines. Dark is the "night battle"
 * derivative — the same lime and magenta ink on a charcoal plaza, not an
 * inversion of the light palette.
 */
export const SPLAT_UI_LIGHT: Palette = {
  bg: '#fbfbf4',
  surface: '#ffffff',
  surfaceAlt: '#e6f7e4',
  surfaceDeep: '#d0eec9',
  overlay: '#ffffff',
  fg: '#121212',
  body: '#242420',
  muted: '#5c5c54',
  caption: '#6a6a61',
  faint: '#9d9d92',
  border: '#161616',
  accent: '#1edc00',
  accentText: '#ad006c',
  accentHover: '#47ee2b',
  primaryButton: '#1edc00',
  primaryButtonHover: '#47ee2b',
  info: '#006c88',
  error: '#d8143c',
  success: '#1b7a0c',
  warn: '#8a5d00',
  sidebar: '#242424',
  sidebarHover: '#2a2a2a',
  sidebarActive: '#1edc00',
  bubble: '#e4fde1',
  code: {
    bg: '#101010',
    fg: '#f4f4ec',
    comment: '#8b8b83',
    keyword: '#ff4fa3',
    string: '#1edc00',
    constant: '#ffd23f',
    function: '#66e3ff',
    parameter: '#ff9d5c',
    punctuation: '#c9c9c0',
    link: '#66e3ff',
  },
}

export const SPLAT_UI_DARK: Palette = {
  bg: '#1b1b19',
  surface: '#232321',
  surfaceAlt: '#292927',
  surfaceDeep: '#141413',
  overlay: '#292927',
  fg: '#f8f8ef',
  body: '#e7e7de',
  muted: '#b6b6ab',
  caption: '#9e9e93',
  faint: '#72736b',
  border: '#dcdcd2',
  accent: '#44f028',
  accentText: '#44f028',
  accentHover: '#6ef757',
  primaryButton: '#1edc00',
  primaryButtonHover: '#47ee2b',
  info: '#6be6ff',
  error: '#ff5f7d',
  success: '#5ce046',
  warn: '#ffd23f',
  sidebar: '#0d0e0d',
  sidebarHover: '#181a18',
  sidebarActive: '#1edc00',
  bubble: '#123310',
  code: {
    bg: '#0a0a09',
    fg: '#f5f5ed',
    comment: '#7f7f78',
    keyword: '#ff6bb0',
    string: '#44f028',
    constant: '#ffd84f',
    function: '#7ae9ff',
    parameter: '#ffab72',
    punctuation: '#d3d3c9',
    link: '#7ae9ff',
  },
}

export const SPLAT_UI_PALETTES = {
  light: SPLAT_UI_LIGHT,
  dark: SPLAT_UI_DARK,
} as const

interface GreenVariantSpec {
  readonly lightAccent: string
  readonly lightHover: string
  readonly lightSurfaceAlt: string
  readonly lightSurfaceDeep: string
  readonly lightBubble: string
  readonly lightSuccess: string
  readonly darkAccent: string
  readonly darkHover: string
  readonly darkBubble: string
  readonly darkSuccess: string
}

function createGreenPalettePair(spec: GreenVariantSpec): { readonly light: Palette; readonly dark: Palette } {
  return {
    light: {
      ...SPLAT_UI_LIGHT,
      surfaceAlt: spec.lightSurfaceAlt,
      surfaceDeep: spec.lightSurfaceDeep,
      accent: spec.lightAccent,
      accentHover: spec.lightHover,
      primaryButton: spec.lightAccent,
      primaryButtonHover: spec.lightHover,
      success: spec.lightSuccess,
      sidebarActive: spec.lightAccent,
      bubble: spec.lightBubble,
      code: { ...SPLAT_UI_LIGHT.code, string: spec.lightAccent },
    },
    dark: {
      ...SPLAT_UI_DARK,
      accent: spec.darkAccent,
      accentText: spec.darkAccent,
      accentHover: spec.darkHover,
      primaryButton: spec.lightAccent,
      primaryButtonHover: spec.lightHover,
      success: spec.darkSuccess,
      sidebarActive: spec.lightAccent,
      bubble: spec.darkBubble,
      code: { ...SPLAT_UI_DARK.code, string: spec.darkAccent },
    },
  }
}

export const INK_GREEN_ORDER: readonly InkGreen[] = ['joycon', 'neon', 'lime']

export const SPLAT_UI_GREEN_PALETTES: Record<InkGreen, { readonly light: Palette; readonly dark: Palette }> = {
  joycon: SPLAT_UI_PALETTES,
  neon: createGreenPalettePair({
    lightAccent: '#9ae528',
    lightHover: '#b1f24b',
    lightSurfaceAlt: '#eef7e2',
    lightSurfaceDeep: '#ddefc7',
    lightBubble: '#ecffd4',
    lightSuccess: '#3b7d0c',
    darkAccent: '#a8f03a',
    darkHover: '#bef763',
    darkBubble: '#1f3410',
    darkSuccess: '#8ee04a',
  }),
  lime: createGreenPalettePair({
    lightAccent: '#d3f510',
    lightHover: '#e2ff3d',
    lightSurfaceAlt: '#f4f7e2',
    lightSurfaceDeep: '#e8eecd',
    lightBubble: '#f6ffd2',
    lightSuccess: '#4d7f0c',
    darkAccent: '#d7ff3a',
    darkHover: '#e8ff72',
    darkBubble: '#2b3410',
    darkSuccess: '#a8e05a',
  }),
}

/** Return the light/dark palette pair for a given ink green preset. */
export function getSplatPalettes(green: InkGreen = 'joycon'): { readonly light: Palette; readonly dark: Palette } {
  return SPLAT_UI_GREEN_PALETTES[green]
}

export const THEME_EDITION_ORDER: readonly ThemeEdition[] = ['splatoon2', 'splatoon1']
export const SPLATOON1_SIDE_ORDER: readonly Splatoon1Side[] = ['orange', 'blue']

/**
 * Splatoon 1 (Inkopolis Plaza) palette: warm poster paper paired with vibrant
 * orange ink and cobalt blue accents, plus a Splatfest deep-indigo night theme.
 */
export const SPLAT_1_LIGHT: Palette = {
  bg: '#f6f3e8',
  surface: '#ffffff',
  surfaceAlt: '#fff0df',
  surfaceDeep: '#ffe0be',
  overlay: '#ffffff',
  fg: '#141412',
  body: '#262520',
  muted: '#5e5a50',
  caption: '#6d685c',
  faint: '#9e9788',
  border: '#161614',
  accent: '#ff8414',
  accentText: '#1638d8',
  accentHover: '#ff9b3d',
  primaryButton: '#ff8414',
  primaryButtonHover: '#ff9b3d',
  info: '#1638d8',
  error: '#d62038',
  success: '#1c7c32',
  warn: '#9a5800',
  sidebar: '#1c1f29',
  sidebarHover: '#272b38',
  sidebarActive: '#ff8414',
  bubble: '#ffedd9',
  code: {
    bg: '#0e111a',
    fg: '#f3f4fa',
    comment: '#858ca3',
    keyword: '#ff8a2b',
    string: '#58b4ff',
    constant: '#ffe14d',
    function: '#3de8c5',
    parameter: '#ff6ea8',
    punctuation: '#c7cde0',
    link: '#58b4ff',
  },
}

export const SPLAT_1_DARK: Palette = {
  bg: '#151722',
  surface: '#1d202e',
  surfaceAlt: '#25293b',
  surfaceDeep: '#0f111a',
  overlay: '#25293b',
  fg: '#f5f4ec',
  body: '#e3e4ed',
  muted: '#a9adc2',
  caption: '#8f94ab',
  faint: '#676c82',
  border: '#d6d9e8',
  accent: '#ff9a38',
  accentText: '#6da4ff',
  accentHover: '#ffb15e',
  primaryButton: '#ff8414',
  primaryButtonHover: '#ff9b3d',
  info: '#6da4ff',
  error: '#ff6378',
  success: '#4cd97b',
  warn: '#ffd447',
  sidebar: '#0d0f17',
  sidebarHover: '#181c29',
  sidebarActive: '#ff8414',
  bubble: '#2c2016',
  code: {
    bg: '#090b12',
    fg: '#f5f6fc',
    comment: '#7a8199',
    keyword: '#ff9b47',
    string: '#6bc0ff',
    constant: '#ffe666',
    function: '#52f0d0',
    parameter: '#ff85b7',
    punctuation: '#cfd5e8',
    link: '#6bc0ff',
  },
}

export const SPLAT_1_PALETTES = {
  light: SPLAT_1_LIGHT,
  dark: SPLAT_1_DARK,
} as const

export const SPLAT_1_SIDE_PALETTES: Record<Splatoon1Side, { readonly light: Palette; readonly dark: Palette }> = {
  orange: SPLAT_1_PALETTES,
  blue: {
    light: {
      ...SPLAT_1_LIGHT,
      surfaceAlt: '#e8efff',
      surfaceDeep: '#d4e2ff',
      accent: '#2558ff',
      accentText: '#b84b00',
      accentHover: '#4470ff',
      primaryButton: '#2558ff',
      primaryButtonHover: '#4470ff',
      sidebarActive: '#2558ff',
      bubble: '#e3ecff',
    },
    dark: {
      ...SPLAT_1_DARK,
      accent: '#5c8aff',
      accentText: '#ff9a38',
      accentHover: '#7da2ff',
      primaryButton: '#2558ff',
      primaryButtonHover: '#4470ff',
      sidebarActive: '#2558ff',
      bubble: '#17223d',
    },
  },
}

/** Return the light/dark palette pair for a given theme edition and variant. */
export function getEditionPalettes(
  edition: ThemeEdition = 'splatoon2',
  options?: { green?: InkGreen; s1Side?: Splatoon1Side },
): { readonly light: Palette; readonly dark: Palette } {
  if (edition === 'splatoon1') {
    return SPLAT_1_SIDE_PALETTES[options?.s1Side ?? 'orange']
  }
  return getSplatPalettes(options?.green ?? 'joycon')
}

export type { InkGreen, Splatoon1Side, ThemeEdition }
