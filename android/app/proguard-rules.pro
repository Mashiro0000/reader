# sherpa-onnx's native code reads its Kotlin config classes by field name (JNI), so they must not be renamed.
-keep class com.k2fsa.sherpa.onnx.** { *; }
# Capacitor finds plugins and their @PluginMethod methods by reflection.
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { @com.getcapacitor.PluginMethod public *; }
-keep class app.reader.mobile.** { *; }
# commons-compress mentions optional libraries we don't use.
-dontwarn org.apache.commons.compress.**
-dontwarn org.brotli.**
-dontwarn com.github.luben.zstd.**
-dontwarn org.tukaani.xz.**
-dontwarn org.objectweb.asm.**
