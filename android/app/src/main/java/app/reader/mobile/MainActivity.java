package app.reader.mobile;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeVoicePlugin.class); // the app's own plugin (natural on-device voice)
        super.onCreate(savedInstanceState);
    }
}
