/**
 * @format
 */

test('repro package is screens-only by default', () => {
  const pkg = require('../package.json');
  expect(pkg.dependencies['react-native-screens']).toBeDefined();
});
