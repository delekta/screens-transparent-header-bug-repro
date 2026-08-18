# Transparent header dropped on Android Fabric Props 2.0

Repro for `react-native-screens`: `ScreenStackHeaderConfig` `backgroundColor="transparent"` never reaches native on Android when Props 2.0 (`enablePropsUpdateReconciliationAndroid`) is on.

Default app is **screens-only** (no React Navigation). That is enough to prove native never gets `setBackgroundColor`.

| Package | Version |
| --- | --- |
| react-native | 0.87.0 |
| react-native-screens | 4.27.0 |
| @react-navigation/native | 7.3.16 |
| @react-navigation/native-stack | 7.18.8 |
| react-native-safe-area-context | 5.8.0 |

Platform: **Android**, New Architecture (default on 0.87). iOS is fine.

## Required flag (not default on 0.87)

`enablePropsUpdateReconciliationAndroid` is still `false` by default. The bug only shows when that Props 2.0 path is on.

Override is in `MainApplication.kt`. On RN 0.87 you cannot call `FeatureFlags.override()` before `loadReactNative` (`SoLoader.init()` has not run) and you cannot call it after either (`load()` already overrode New Arch defaults). Use `dangerouslyForceOverride` after `loadReactNative`:

```kotlin
loadReactNative(this)
ReactNativeFeatureFlags.dangerouslyForceOverride(
  object : ReactNativeNewArchitectureFeatureFlagsDefaults() {
    override fun enablePropsUpdateReconciliationAndroid(): Boolean = true
    override fun enableAccumulatedUpdatesInRawPropsAndroid(): Boolean = true
  }
)
```

Set `ENABLE_PROPS_2_0` to `false` in that file to confirm the control: without the override the header looks correct.

## Run

```sh
npm start
npm run android
```

## Expected vs actual

**Expected:** toolbar is fully transparent; yellow content is visible behind title/status bar.

**Actual:** title/status-bar icons update, but the native toolbar keeps the default Material color.

JS does resolve `backgroundColor="transparent"` on `ScreenStackHeaderConfig`. Native never gets `setBackgroundColor`.

## Controls

Chips on the yellow screen remount the header with each case:

| backgroundColor | Result |
| --- | --- |
| `'#FF0000'` | works (opaque red header) |
| `'transparent'` | fails |
| `'#00000000'` / `'rgba(0,0,0,0)'` | fails (same as transparent: numeric 0) |
| `'#FFFFFF00'` | often works (zero alpha, non-zero RGB) |
| first mount `'#242429'`, then update to `'transparent'` | often works, because it is no longer equal to the C++ default |

If red works and transparent does not, this is not “headers ignore color”. It is the zero/undefined collision.

## Why

Android `HostPlatformColor::UndefinedColor = 0` (RN#51379). Related: RN#53343.

`processColor('transparent')` is also `0x00000000`.

Legacy spec still has `backgroundColor?: ColorValue` without `generateOptionalProperties`, so codegen emits `SharedColor backgroundColor{}` whose default is also `0`.

Props 2.0 `getDiffProps()` only emits values that differ from the default. Transparent compares equal, so `setBackgroundColor` is omitted. `hideShadow` / `translucent` still arrive. Native toolbar keeps the Material default.

## Optional: same bug via native-stack

In `index.js`, swap `import App from './App'` for `import App from './App.native-stack'`.

## Suggested screens fix (not this repo)

On `RNSScreenStackHeaderConfig` (legacy spec, still what native-stack uses):

```js
codegenNativeComponent('RNSScreenStackHeaderConfig', {
  interfaceOnly: true,
  generateOptionalProperties: true, // RN codegen >= 0.84
});
```

That makes the prop `std::optional<SharedColor>`, so omitted is `nullopt` and transparent is `optional(0)`, and the diff emits `0`.

Do **not** disable `enablePropsUpdateReconciliationAndroid` as the fix. That only hides it until the flag becomes default.
