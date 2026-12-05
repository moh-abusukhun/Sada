// Native-only services are replaced in tests; their behaviour is covered on the device.
jest.mock('./src/services/beep', () => ({ beep: jest.fn() }));
jest.mock('./src/services/keepAwake', () => ({ useKeepAwakeWhile: jest.fn() }));
jest.mock('@react-native-community/slider', () => {
  const { View } = require('react-native');
  return function Slider(props) {
    return require('react').createElement(View, { ...props, testID: props.testID ?? 'slider' });
  };
});
