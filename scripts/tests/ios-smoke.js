import { registerRootComponent } from 'expo';
import { File, Paths } from 'expo-file-system';
import { useEffect } from 'react';

async function run() {
  let result;
  try {
    const Radar = require('react-native-radar').default;
    result = { nativeSdkVersion: await Radar.nativeSdkVersion() };
  } catch (error) {
    result = { error: String(error) };
  }

  // Publish only the complete result to the runner polling the app container.
  const file = new File(Paths.document, 'radar-smoke.tmp');
  file.write(JSON.stringify(result));
  file.move(new File(Paths.document, 'radar-smoke.json'));
}

function SmokeTest() {
  useEffect(() => { void run(); }, []);
  return null;
}

registerRootComponent(SmokeTest);
