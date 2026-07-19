const NetInfo = {
  fetch: jest.fn().mockResolvedValue({ isConnected: true, isInternetReachable: true }),
  addEventListener: jest.fn(() => jest.fn()),
  useNetInfo: jest.fn(() => ({ isConnected: true, isInternetReachable: true })),
  configure: jest.fn(),
};

module.exports = { default: NetInfo, ...NetInfo };
