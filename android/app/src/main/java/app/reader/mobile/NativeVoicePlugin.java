package app.reader.mobile;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.k2fsa.sherpa.onnx.GeneratedAudio;
import com.k2fsa.sherpa.onnx.OfflineTts;
import com.k2fsa.sherpa.onnx.OfflineTtsConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsKokoroModelConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig;

import org.apache.commons.compress.archivers.tar.TarArchiveEntry;
import org.apache.commons.compress.archivers.tar.TarArchiveInputStream;
import org.apache.commons.compress.compressors.bzip2.BZip2CompressorInputStream;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Natural on-device voice (Kokoro, via sherpa-onnx). No account, no key.
 * The model (~350 MB download, ~400 MB unpacked) is downloaded on first use, unpacked as it arrives
 * into the app's private storage, and kept.
 * Full-size (not int8) on purpose: the int8 version has an audible hiss and was slower in tests.
 * Methods (from JS): status() -> {installed}; install(); speak({text, sid}) -> {path, duration, ms}.
 * Events: "progress" {phase: "download", loaded, total}.
 */
@CapacitorPlugin(name = "NativeVoice")
public class NativeVoicePlugin extends Plugin {
    private static final String MODEL = "kokoro-multi-lang-v1_0";
    private static final String OLD_MODEL = "kokoro-int8-en-v0_19"; // used by 0.1.2-0.1.3; deleted to free space
    private static final String URL_ = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/" + MODEL + ".tar.bz2";

    // One background thread: downloads and speech generation run in order, never on the UI thread.
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private OfflineTts tts;
    private int ring = 0;

    private File modelDir() { return new File(getContext().getFilesDir(), MODEL); }
    private File doneMarker() { return new File(modelDir(), ".complete"); }
    private boolean installed() { return doneMarker().exists(); }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("installed", installed());
        call.resolve(r);
    }

    @PluginMethod
    public void install(PluginCall call) {
        worker.execute(() -> {
            try { ensureInstalled(); call.resolve(); }
            catch (Exception e) { call.reject("Couldn't download the voice: " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        int sid = call.getInt("sid", 1);
        worker.execute(() -> {
            try {
                ensureInstalled();
                if (tts == null) tts = createTts();
                long t0 = System.currentTimeMillis();
                GeneratedAudio audio = tts.generate(text, sid, 1.0f);
                long ms = System.currentTimeMillis() - t0;
                // The engine returns empty audio (rate 0) instead of an error when it can't pronounce the text.
                if (audio.getSamples().length == 0) throw new IOException("the voice engine made no sound for this text");
                // A small ring of files: JS reads each one straight away, so old ones can be overwritten.
                File wav = new File(getContext().getCacheDir(), "voice-" + (ring++ % 6) + ".wav");
                if (!audio.save(wav.getAbsolutePath())) throw new IOException("couldn't save audio");
                JSObject r = new JSObject();
                r.put("path", wav.getAbsolutePath());
                r.put("duration", audio.getSamples().length / (double) audio.getSampleRate());
                r.put("ms", ms);
                call.resolve(r);
            } catch (Exception e) {
                call.reject(e.getMessage() == null ? e.toString() : e.getMessage());
            }
        });
    }

    private OfflineTts createTts() {
        String dir = modelDir().getAbsolutePath();
        OfflineTtsKokoroModelConfig kokoro = new OfflineTtsKokoroModelConfig();
        kokoro.setModel(dir + "/model.onnx");
        kokoro.setVoices(dir + "/voices.bin");
        kokoro.setTokens(dir + "/tokens.txt");
        kokoro.setLexicon(dir + "/lexicon-us-en.txt");
        kokoro.setDataDir(dir + "/espeak-ng-data");
        kokoro.setLang("en-us");
        kokoro.setLengthScale(1.0f);
        OfflineTtsModelConfig model = new OfflineTtsModelConfig();
        model.setKokoro(kokoro);
        model.setNumThreads(Math.max(1, Math.min(4, Runtime.getRuntime().availableProcessors() - 1)));
        model.setProvider("cpu");
        OfflineTtsConfig config = new OfflineTtsConfig();
        config.setModel(model);
        return new OfflineTts(null, config); // null asset manager: files are on disk, not in the APK
    }

    private void progress(String phase, long loaded, long total) {
        JSObject p = new JSObject();
        p.put("phase", phase);
        p.put("loaded", loaded);
        p.put("total", total);
        notifyListeners("progress", p);
    }

    private void ensureInstalled() throws IOException {
        if (installed()) return;
        File base = getContext().getFilesDir();
        deleteTree(new File(base, OLD_MODEL));

        HttpURLConnection c = (HttpURLConnection) new URL(URL_).openConnection();
        c.setInstanceFollowRedirects(true); // GitHub answers with a redirect to its file host
        c.setConnectTimeout(20000);
        c.setReadTimeout(30000);
        if (c.getResponseCode() != 200) throw new IOException("server said " + c.getResponseCode());
        final long total = c.getContentLengthLong();
        final long[] loaded = {0, 0}; // bytes received, bytes at the last progress event
        // Unpack while downloading: no 350 MB archive file, so it needs half the free space.
        InputStream counted = new FilterInputStream(c.getInputStream()) {
            @Override public int read(byte[] b, int off, int len) throws IOException {
                int n = super.read(b, off, len);
                if (n > 0 && (loaded[0] += n) - loaded[1] > total / 100) { progress("download", loaded[0], total); loaded[1] = loaded[0]; }
                return n;
            }
        };
        String basePath = base.getCanonicalPath() + File.separator;
        try (TarArchiveInputStream tar = new TarArchiveInputStream(
                new BZip2CompressorInputStream(new BufferedInputStream(counted, 1 << 16)))) {
            TarArchiveEntry e;
            byte[] buf = new byte[1 << 16];
            while ((e = tar.getNextEntry()) != null) {
                File f = new File(base, e.getName());
                if (!f.getCanonicalPath().startsWith(basePath)) throw new IOException("unsafe path in download");
                if (e.isDirectory()) { f.mkdirs(); continue; }
                f.getParentFile().mkdirs();
                try (OutputStream out = new FileOutputStream(f)) {
                    for (int n; (n = tar.read(buf)) > 0; ) out.write(buf, 0, n);
                }
            }
        } finally {
            c.disconnect();
        }
        if (total > 0 && loaded[0] != total) throw new IOException("download was cut short");
        if (!new File(modelDir(), "model.onnx").exists()) throw new IOException("download was incomplete");
        doneMarker().createNewFile();
    }

    private static void deleteTree(File f) {
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }
}
