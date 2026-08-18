package com.transparentheaderrepro

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlags
import com.facebook.react.internal.featureflags.ReactNativeNewArchitectureFeatureFlagsDefaults

/**
 * Set to false to confirm the control: without Props 2.0, a transparent
 * header paints correctly. The bug only appears when this is true.
 */
private const val ENABLE_PROPS_2_0 = true

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    // RN 0.87's loadReactNative() already calls FeatureFlags.override() for
    // New Arch defaults. A second override() crashes, and override() before
    // SoLoader.init() also crashes. Force-replace after load so Props 2.0 is
    // on before any screen mounts.
    loadReactNative(this)
    ReactNativeFeatureFlags.dangerouslyForceOverride(
      object : ReactNativeNewArchitectureFeatureFlagsDefaults() {
        override fun enablePropsUpdateReconciliationAndroid(): Boolean = ENABLE_PROPS_2_0

        override fun enableAccumulatedUpdatesInRawPropsAndroid(): Boolean = ENABLE_PROPS_2_0
      }
    )
    android.util.Log.i(
      "TransparentHeaderRepro",
      "Props 2.0=" +
        ReactNativeFeatureFlags.enablePropsUpdateReconciliationAndroid() +
        " accumulated=" +
        ReactNativeFeatureFlags.enableAccumulatedUpdatesInRawPropsAndroid(),
    )
  }
}
