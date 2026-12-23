# Keep JNI bridge methods called from Rust libhanbit_ffi.so
-keep class app.hanbit.chess.core.HanbitNative { *; }
-keep class app.hanbit.chess.core.** { *; }

# Keep AndroidSVG reflection / CSS parser classes under R8 release minify
-keep class com.caverock.androidsvg.** { *; }
-dontwarn com.caverock.androidsvg.**
