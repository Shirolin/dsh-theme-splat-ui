# Splatoon 1 Promo Audio Sources & Licenses

All sound effects in `.tmp/promo-s1-audio/sfx/` are curated under a single cohesive sonic palette — **2015 Arcade Mechanical + Bright Impact** (`uisfx` `arcade` / `mechanical` + `sfx-kit` + `soundcn` Kenney + `earshot`) — and normalized via `audio_craft.py normalize-sfx` to strict 44-byte RIFF/WAVE 48 kHz stereo 16-bit PCM (`-3.0 dBFS` peak).

## BGM

| File | Source | License | Usage |
| :--- | :--- | :--- | :--- |
| `bgm.wav` | Google Flow Music — **Tokyo Arcade Sparkle** (`https://www.flowmusic.app/song/93373c90-3dd6-489c-b3fb-5401469003c9`, session `52ecb3c6-bbce-4e6d-9ba1-3dcd3144ddfe`) — 146 BPM Shibuya-kei Japanese funk-rock instrumental (cleaned via `audio_craft.py clean-bgm`, `bgm_start: 26.70s`, window `26.70–56.70s`) | Google Flow Music generated instrumental | Full 30.0 s soundtrack bed |

## SFX Assets

| File | Source | License | Usage (Cue) |
| :--- | :--- | :--- | :--- |
| `mechanical_mechanical-shutter-heavy.wav` | Wyzowl SFX Kit `mechanical/mechanical-shutter-heavy` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/mechanical/mechanical-shutter-heavy.wav`) | CC0-1.0 | `CueClapperSnap` (`0.28s`, `sync_offset=0.01s`) |
| `pops_pop-large-in.wav` | Wyzowl SFX Kit `pops/pop-large-in` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/pops/pop-large-in.wav`) | CC0-1.0 | `CueGoSticker` (`0.95s`, `sync_offset=0.011s`) |
| `whooshes_whoosh-medium-hard.wav` | Wyzowl SFX Kit `whooshes/whoosh-medium-hard` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/whooshes/whoosh-medium-hard.wav`) | CC0-1.0 | `CueSlosher01` (`2.60s`, `sync_offset=0.201s`) |
| `kenney_interface-sounds_switch_002.wav` | soundcn (Kenney) `kenney_interface-sounds/switch_002` (`https://raw.githubusercontent.com/kapishdima/soundcn/main/assets/kenney_interface-sounds/switch_002.ogg`) | CC0 / MIT | `CuePlazaZoom` (`4.10s`, `sync_offset=0.0s`) |
| `reverse-whooshes_reverse-whoosh-short-strong.wav` | Wyzowl SFX Kit `reverse-whooshes/reverse-whoosh-short-strong` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/reverse-whooshes/reverse-whoosh-short-strong.wav`) | CC0-1.0 | `CueChargerAim` (`6.18s`, `sync_offset=0.34s`) |
| `appear-and-vanish_appear-burst.wav` | Wyzowl SFX Kit `appear-and-vanish/appear-burst` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/appear-and-vanish/appear-burst.wav`) | CC0-1.0 | `CueChargerFire` (`6.20s`, `sync_offset=0.01s`) |
| `mechanical_toggle-on.wav` | UI SFX `mechanical/toggle-on` (`https://raw.githubusercontent.com/romainsimon/uisfx/main/packages/uisfx/sounds/mechanical/toggle-on.mp3`) | CC0 / MIT | `CueFactionSwap` (`8.10s`, `sync_offset=0.0s`) |
| `arcade_lock.wav` | UI SFX `arcade/lock` (`https://raw.githubusercontent.com/romainsimon/uisfx/main/packages/uisfx/sounds/arcade/lock.mp3`) | CC0 / MIT | `CueJumpLock` (`9.90s`, `sync_offset=0.0s`) |
| `kenney_impact-sounds_impactPunch_heavy_000.wav` | soundcn (Kenney) `kenney_impact-sounds/impactPunch_heavy_000` (`https://raw.githubusercontent.com/kapishdima/soundcn/main/assets/kenney_impact-sounds/impactPunch_heavy_000.ogg`) | CC0 / MIT | `CueJumpLand` (`10.20s`, `sync_offset=0.024s`) |
| `mechanical_press.wav` | UI SFX `mechanical/press` (`https://raw.githubusercontent.com/romainsimon/uisfx/main/packages/uisfx/sounds/mechanical/press.mp3`) | CC0 / MIT | `CueMangaPop1` (`10.75s`, `sync_offset=0.0s`) |
| `arcade_select.wav` | UI SFX `arcade/select` (`https://raw.githubusercontent.com/romainsimon/uisfx/main/packages/uisfx/sounds/arcade/select.mp3`) | CC0 / MIT | `CueMangaPop2` (`11.45s`, `sync_offset=0.0s`) |
| `risers-and-fallers_riser-1s-strong.wav` | Wyzowl SFX Kit `risers-and-fallers/riser-1s-strong` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/risers-and-fallers/riser-1s-strong.wav`) | CC0-1.0 | `CueKrakenRiser` (`13.78s`, `sync_offset=0.984s`) |
| `crash_bright.wav` | Earshot `crash/bright` (`https://github.com/earshot-sfx/earshot`) | MIT / Public Domain | `CueSplatfestHit` (`13.80s`, `sync_offset=0.0s`) |
| `whooshes_whoosh-fast-hard.wav` | Wyzowl SFX Kit `whooshes/whoosh-fast-hard` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/whooshes/whoosh-fast-hard.wav`) | CC0-1.0 | `CueChargerNight` (`16.00s`, `sync_offset=0.092s`) |
| `mechanical_progress-step.wav` | UI SFX `mechanical/progress-step` (`https://raw.githubusercontent.com/romainsimon/uisfx/main/packages/uisfx/sounds/mechanical/progress-step.mp3`) | CC0 / MIT | `CueSwatchCascade` (`17.40s`, `sync_offset=0.0s`) |
| `whooshes_whoosh-medium-medium.wav` | Wyzowl SFX Kit `whooshes/whoosh-medium-medium` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/whooshes/whoosh-medium-medium.wav`) | CC0-1.0 | `CueSlosherNight` (`19.60s`, `sync_offset=0.209s`) |
| `arcade_swipe.wav` | UI SFX `arcade/swipe` (`https://raw.githubusercontent.com/romainsimon/uisfx/main/packages/uisfx/sounds/arcade/swipe.mp3`) | CC0 / MIT | `CueRadarSwap` (`21.70s`, `sync_offset=0.0s`) |
| `hit_crit.wav` | Earshot `hit/crit` (`https://github.com/earshot-sfx/earshot`) | MIT / Public Domain | `CueZapfishClash` (`23.80s`, `sync_offset=0.0s`) |
| `celebration_celebration-popper.wav` | Wyzowl SFX Kit `celebration/celebration-popper` (`https://raw.githubusercontent.com/wyzowl/sfx-kit/main/sounds/celebration/celebration-popper.wav`) | CC0-1.0 | `CueTurfLock` (`26.80s`, `sync_offset=0.01s`) |
