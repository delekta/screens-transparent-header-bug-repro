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
 * Props 2.0 (enablePropsUpdateReconciliationAndroid). false = control,
 * transparent header works. true = the bug. Not default on RN 0.87.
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
    loadReactNative(this)
    ReactNativeFeatureFlags.dangerouslyForceOverride(
      object : ReactNativeNewArchitectureFeatureFlagsDefaults() {
        override fun enablePropsUpdateReconciliationAndroid(): Boolean = ENABLE_PROPS_2_0
      }
    )
    android.util.Log.i(
      "TransparentHeaderRepro",
      "enablePropsUpdateReconciliationAndroid=" +
        ReactNativeFeatureFlags.enablePropsUpdateReconciliationAndroid(),
    )
  }
}
