// Native-only services are replaced in tests; their behaviour is covered on the device.
jest.mock('./src/services/beep', () => ({ beep: jest.fn() }));
jest.mock('./src/services/keepAwake', () => ({ useKeepAwakeWhile: jest.fn() }));
jest.mock('@react-native-community/slider', () => {
  const { View } = require('react-native');
  return function Slider(props) {
    return require('react').createElement(View, { ...props, testID: props.testID ?? 'slider' });
  };
});

// Local notifications: a shared fake that records what was scheduled.
jest.mock('expo-notifications', () => {
  const scheduled = new Map();
  return {
    __scheduled: scheduled,
    getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
    scheduleNotificationAsync: jest.fn(async (req) => {
      scheduled.set(req.identifier, req);
      return req.identifier;
    }),
    cancelScheduledNotificationAsync: jest.fn(async (id) => {
      scheduled.delete(id);
    }),
    cancelAllScheduledNotificationsAsync: jest.fn(async () => scheduled.clear()),
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getLastNotificationResponse: jest.fn(() => null),
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
    SchedulableTriggerInputTypes: { WEEKLY: 'weekly', DAILY: 'daily', DATE: 'date' },
    AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  };
});
jest.mock('expo-local-authentication', () => ({
  getEnrolledLevelAsync: jest.fn(async () => 3),
  authenticateAsync: jest.fn(async () => ({ success: true })),
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
}));
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = require('react-native');
  const Picker = (props) => require('react').createElement(View, props);
  return { __esModule: true, default: Picker, DateTimePickerAndroid: { open: jest.fn() } };
});
beforeEach(() => {
  require('expo-notifications').__scheduled.clear();
});
jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    __store: store,
    getItemAsync: jest.fn(async (k) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k, v) => void store.set(k, v)),
    deleteItemAsync: jest.fn(async (k) => void store.delete(k)),
  };
});
// Session sound (Phase 5): records every loop started, its volume and whether it stopped.
jest.mock('./src/services/soundPlayer', () => {
  const loops = [];
  return {
    __loops: loops,
    startLoop: jest.fn((name, volume) => {
      const h = { name, volume, stopped: false };
      h.setVolume = jest.fn((v) => {
        h.volume = v;
      });
      h.stop = jest.fn(() => {
        h.stopped = true;
      });
      loops.push(h);
      return h;
    }),
  };
});
beforeEach(() => {
  require('./src/services/soundPlayer').__loops.length = 0;
});
// Voice clips (Phase 6): an in-memory "disk", and a player whose clips last one second.
jest.mock('./src/services/clipFiles', () => {
  const files = new Map();
  return {
    __files: files,
    clipKey: jest.fn(async (tag, text) => `${tag}:${text}`),
    clipUri: jest.fn((path) => (files.has(path) ? path : null)),
    writeClip: jest.fn(async (key, bytes) => {
      const uri = `file:///audio-cache/${encodeURIComponent(key)}.mp3`;
      files.set(uri, bytes);
      return uri;
    }),
    clearClips: jest.fn(() => files.clear()),
  };
});
jest.mock('./src/services/clipPlayer', () => {
  const played = [];
  return {
    __played: played,
    playClip: jest.fn((uri, volume = 1) => {
      const h = { uri, volume, stopped: false };
      played.push(h);
      let finish;
      h.done = new Promise((res) => {
        finish = res;
      });
      const t = setTimeout(() => finish(), 1000);
      h.stop = jest.fn(() => {
        h.stopped = true;
        clearTimeout(t);
        finish();
      });
      return h;
    }),
  };
});
beforeEach(() => {
  require('./src/services/clipFiles').__files.clear();
  require('./src/services/clipPlayer').__played.length = 0;
});
// Recording and picking voice recordings (Phase 6): native only.
jest.mock('./src/services/recordings', () => ({
  pickRecordings: jest.fn(async () => []),
  recordingSize: jest.fn(() => 1000),
  recordingBlob: jest.fn((r) => ({ name: r.name })),
  discardRecording: jest.fn(),
  useVoiceRecorder: () => ({ recording: false, durationMs: 0, start: jest.fn(async () => true), stop: jest.fn() }),
}));
