jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter', () => {
    return {
        default: jest.fn().mockImplementation(() => ({
            addListener: jest.fn(),
            removeListeners: jest.fn(),
            removeAllListeners: jest.fn(),
        })),
    }
    // return jest.fn().mockImplementation((nativeModule) => {
    //   return {
    //     addListener: jest.fn(),
    //     removeListener: jest.fn(),
    //     removeAllListeners: jest.fn(),
    //   };
    // });
  });

  // react-native's index reads NativeModules via `require(...).default`, so the
  // RNRadar mock must be nested under `default`.
  jest.mock('react-native/Libraries/BatchedBridge/NativeModules', () => ({
    __esModule: true,
    default: {
      RNRadar: {
        initialize: jest.fn(),
        initializeWithAuthToken: jest.fn(),
        setLogLevel: jest.fn(),
        setUserId: jest.fn(),
        setDescription: jest.fn(),
        setMetadata: jest.fn(),
        getPermissionsStatus: jest.fn(),
        requestPermissions: jest.fn(),
        getLocation: jest.fn(),
        trackOnce: jest.fn(),
        trackVerified: jest.fn(),
        getVerifiedLocationToken: jest.fn(),
        revealRisk: jest.fn(),
        startTracking: jest.fn(),
        startTrackingEfficient: jest.fn(),
        startTrackingResponsive: jest.fn(),
        startTrackingContinuous: jest.fn(),
        startTrackingCustom: jest.fn(),
        mockTracking: jest.fn(),
        stopTracking: jest.fn(),
        acceptEvent: jest.fn(),
        rejectEvent: jest.fn(),
        startTrip: jest.fn(),
        completeTrip: jest.fn(),
        cancelTrip: jest.fn(),
        updateTrip: jest.fn(),
        updateTripLeg: jest.fn(),
        reorderTripLegs: jest.fn(),
        getContext: jest.fn(),
        searchPlaces: jest.fn(),
        searchGeofences: jest.fn(),
        autocomplete: jest.fn(),
        createAutocompleteSessionToken: jest.fn(),
        selectAutocompleteAddress: jest.fn(),
        geocode: jest.fn(),
        reverseGeocode: jest.fn(),
        ipGeocode: jest.fn(),
        getDistance: jest.fn(),
        getMatrix: jest.fn(),
        sendEvent: jest.fn(),
        getUserId: jest.fn(),
        getDescription: jest.fn(),
        getMetadata: jest.fn(),
        setUserLanguage: jest.fn(),
        getUserLanguage: jest.fn(),
        isSharing: jest.fn(),
        clearSharing: jest.fn(),
        setExpectedAddress: jest.fn(),
        startRangingBeacons: jest.fn(),
        stopRangingBeacons: jest.fn(),
        setAnonymousTrackingEnabled: jest.fn(),
        isTracking: jest.fn(),
        getTrackingOptions: jest.fn(),
        getTripOptions: jest.fn(),
        logConversion: jest.fn(),
        getLocationPermissionStatus: jest.fn(),
        openAppSettings: jest.fn(),
      },
    },
  }));

  // The new architecture resolves the native module via TurboModuleRegistry
  // (see src/NativeRadar.ts). Return the same mock object used for the legacy
  // NativeModules.RNRadar so assertions on either resolve to the same jest.fns.
  jest.mock('react-native/Libraries/TurboModule/TurboModuleRegistry', () => {
    const { RNRadar } = require('react-native/Libraries/BatchedBridge/NativeModules').default;
    return {
      get: () => RNRadar,
      getEnforcing: () => RNRadar,
    };
  });
