# Transparent header dropped on Android (Props 2.0)

On Android Fabric, `ScreenStackHeaderConfig` `backgroundColor="transparent"` never reaches native when Props 2.0 is on. JS still has the color (`processColor` is `0`). Native never calls `setBackgroundColor`, so the toolbar stays Material `colorPrimary`.

iOS is fine. This app is **screens-only** (no React Navigation).

| | Version |
| --- | --- |
| react-native | 0.87.0 |
| react-native-screens | 4.27.0 |

## Run the bug

Keep `ENABLE_PROPS_2_0 = true` in `MainApplication.kt` (already set). The patch is **not** applied on `npm install`.

```sh
npm install
npm start
npm run android
```

**Rule:** header fill should match the page.

1. Tap **1. Red** — both red. If not, stop.
2. Tap **2. transparent** — page turns lime. Header should also look lime.
3. **FAIL** = lime page + leftover dark/purple bar.

## Chips

Each chip remounts the stack so 2–4 are a **CREATE** (diff vs C++ default). Updating red → transparent would send `0` and hide the bug.

| | Color | Unpatched |
| --- | --- | --- |
| 1 | `#FF0000` | works |
| 2 | `transparent` | **fails** |
| 3 / 4 | `#00000000` / `rgba(0,0,0,0)` | fails (also `0`) |
| 5 | `#FFFFFF00` | often works (alpha 0, RGB ≠ 0) |
| 6 | dark, then update to transparent | often works (diff vs previous color) |

`translucent` only lays content under the bar. It does not clear the fill. Unset color = theme bar, not clear.

## Control

Set `ENABLE_PROPS_2_0` to `false` in `MainApplication.kt`, rebuild. Chip 2 should look correct. The flag is `enablePropsUpdateReconciliationAndroid` (off by default on 0.87). That is the only flag this repro needs.

## Test the screens patch (optional)

Not applied on install. No `postinstall`. File: `patches/react-native-screens+4.27.0-generateOptionalProperties.patch`.

It sets `generateOptionalProperties: true` so unset is `nullopt` and transparent is `optional(0)`. It also fixes `title.empty()` in `RNSScreenShadowNode.cpp` (the flag wraps optional strings too; Android will not compile without that).

```sh
npm run patch:screens
npm run screens:codegen-clean
npm run android
```

Chip 2 should **PASS** (lime through the bar). Chip 1 stays red.

```sh
npm run patch:screens:revert
npm run screens:codegen-clean
npm run android
```

Chip 2 should **FAIL** again.

`patch:screens` is `patch -p1 -d node_modules/react-native-screens < patches/…`. `-d` = screens package root. `-p1` = drop git `a/` / `b/` prefixes.

Do **not** turn the RN flag off as the library fix.

## Why (short)

Android mount serializes shadow-node props with `getDiffProps`. It does **not** change the shadow node. On CREATE it diffs against C++ defaults. `SharedColor` default is `0`, and so is `transparent`, so the key is omitted.

Fix: `std::optional<SharedColor>` — omitted vs `optional(0)`.

| Layer | File |
| --- | --- |
| Flag | `MainApplication.kt` |
| Pick `getDiffProps` | `FabricMountingManager.cpp` → `getProps` |
| Skip `0` | generated `RNSScreenStackHeaderConfigProps::getDiffProps` |
| Spec | `ScreenStackHeaderConfigNativeComponent.ts` |

Same bug via native-stack: in `index.js` import `./App.native-stack` instead of `./App`.
