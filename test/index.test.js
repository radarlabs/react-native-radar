// import { NativeEventEmitter, NativeModules } from 'react-native';

// import Radar from '../src/index.native.ts';

const NativeEventEmitter = require('react-native').NativeEventEmitter;

const NativeModules = require('react-native').NativeModules;

import Radar from '../src/index.native.ts';

const mockModule = NativeModules.RNRadar;
const mockEmitter = NativeEventEmitter.mock.results[0].value;

describe('calls native implementation', () => {
  test('setLogLevel', () => {
    const level = 'debug';
    Radar.setLogLevel(level);

    expect(mockModule.setLogLevel).toHaveBeenCalledTimes(1);
    expect(mockModule.setLogLevel).toBeCalledWith(level);
  });

  test('setUserId', () => {
    const userId = 'userId';
    Radar.setUserId(userId);

    expect(mockModule.setUserId).toHaveBeenCalledTimes(1);
    expect(mockModule.setUserId).toBeCalledWith(userId);
  });

  test('setDescription', () => {
    const description = 'some user description';
    Radar.setDescription(description);

    expect(mockModule.setDescription).toHaveBeenCalledTimes(1);
    expect(mockModule.setDescription).toBeCalledWith(description);
  });

  test('setMetadata', () => {
    const metadata = {
      foo: 'bar',
      baz: true,
      qux: 1,
    };
    Radar.setMetadata(metadata);

    expect(mockModule.setMetadata).toHaveBeenCalledTimes(1);
    expect(mockModule.setMetadata).toBeCalledWith(metadata);
  });

  test('getPermissionsStatus', () => {
    Radar.getPermissionsStatus();

    expect(mockModule.getPermissionsStatus).toHaveBeenCalledTimes(1);
  });

  test('requestPermissions', () => {
    const background = true;
    Radar.requestPermissions(background);

    expect(mockModule.requestPermissions).toHaveBeenCalledTimes(1);
    expect(mockModule.requestPermissions).toBeCalledWith(background);
  });

  test('getLocation', () => {
    const desiredAccuracy = 'medium';
    Radar.getLocation(desiredAccuracy);

    expect(mockModule.getLocation).toHaveBeenCalledTimes(1);
    expect(mockModule.getLocation).toBeCalledWith(desiredAccuracy);
  });

  test('trackOnce', () => {
    Radar.trackOnce();

    expect(mockModule.trackOnce).toHaveBeenCalledTimes(1);
  });

  test('updateLocation', () => {
    const location = {
      location: {
        latitude: 40.783826,
        longitude: -73.975363,
        accuracy: 65,
      }
    };
    Radar.trackOnce(location);

    expect(mockModule.trackOnce).toHaveBeenCalledTimes(1);
    expect(mockModule.trackOnce).toBeCalledWith(location);
  });

  test('trackVerified', () => {
    Radar.trackVerified();

    expect(mockModule.trackVerified).toHaveBeenCalledTimes(1);
    expect(mockModule.trackVerified).toBeCalledWith(null);
  });

  test('trackVerified with verificationLevel', () => {
    const options = {
      beacons: true,
      desiredAccuracy: 'high',
      reason: 'test',
      transactionId: '123',
      verificationLevel: 'ip',
    };
    Radar.trackVerified(options);

    expect(mockModule.trackVerified).toHaveBeenCalledTimes(1);
    expect(mockModule.trackVerified).toBeCalledWith(options);
  });


  test('startTrackingEfficient', () => {
    Radar.startTrackingEfficient();

    expect(mockModule.startTrackingEfficient).toHaveBeenCalledTimes(1);
  });

  test('startTrackingResponsive', () => {
    Radar.startTrackingResponsive();

    expect(mockModule.startTrackingResponsive).toHaveBeenCalledTimes(1);
  });

  test('startTrackingContinuous', () => {
    Radar.startTrackingContinuous();

    expect(mockModule.startTrackingContinuous).toHaveBeenCalledTimes(1);
  });

  test('startTrackingCustom', () => {
    const options = {
      desiredStoppedUpdateInterval: 0,
      desiredMovingUpdateInterval: 150,
      desiredSyncInterval: 140,
      desiredAccuracy: 'medium',
      stopDuration: 140,
      stopDistance: 70,
      sync: 'stopsAndExits',
      replay: 'stops',
      showBlueBar: false,
      useStoppedGeofence: true,
      stoppedGeofenceRadius: 200,
      useMovingGeofence: false,
      movingGeofenceRadius: 0,
      useVisits: true,
      useSignificantLocationChanges: true,
    };
    Radar.startTrackingCustom(options);

    expect(mockModule.startTrackingCustom).toHaveBeenCalledTimes(1);
    expect(mockModule.startTrackingCustom).toBeCalledWith(options);
  });

  test('mockTracking', () => {
    const options = {
      origin: {
        latitude: 40.78382,
        longitude: -73.97536,
      },
      destination: {
        latitude: 40.70390,
        longitude: -73.98670,
      },
      mode: 'car',
      steps: 10,
      interval: 1,
    };
    Radar.mockTracking(options);

    expect(mockModule.mockTracking).toHaveBeenCalledTimes(1);
    expect(mockModule.mockTracking).toBeCalledWith(options);
  });

  test('stopTracking', () => {
    Radar.stopTracking();

    expect(mockModule.stopTracking).toHaveBeenCalledTimes(1);
  });

  test('acceptEvent', () => {
    const eventId = 'eventId';
    const verifiedPlaceId = 'verifiedPlaceId';
    Radar.acceptEvent(eventId, verifiedPlaceId);

    expect(mockModule.acceptEvent).toHaveBeenCalledTimes(1);
    expect(mockModule.acceptEvent).toBeCalledWith(eventId, verifiedPlaceId);
  });

  test('rejectEvent', () => {
    const eventId = 'eventId';
    Radar.rejectEvent(eventId);

    expect(mockModule.rejectEvent).toHaveBeenCalledTimes(1);
    expect(mockModule.rejectEvent).toBeCalledWith(eventId);
  });

  test('startTrip legacy', () => {
    const options = {
      externalId: '299',
      destinationGeofenceTag: 'store',
      destinationGeofenceExternalId: '123',
      mode: 'car',
      scheduledArrivalAt: new Date('2022-10-10T12:20:30Z').getTime()
    };
    Radar.startTrip(options);

    expect(mockModule.startTrip).toHaveBeenCalledTimes(1);
    expect(mockModule.startTrip).toBeCalledWith(options);
  });

  test('startTrip with tripOptions', () => {
    const options = {
      tripOptions: {
        externalId: '299',
        destinationGeofenceTag: 'store',
        destinationGeofenceExternalId: '123',
        mode: 'car',
        scheduledArrivalAt: new Date('2022-10-10T12:20:30Z').getTime()
      }
    };
    Radar.startTrip(options);

    expect(mockModule.startTrip).toHaveBeenCalledTimes(1);
    expect(mockModule.startTrip).toBeCalledWith(options);
  });

  test('startTrip with trackingOptions', () => {
    const options = {
      tripOptions: {
        externalId: '299',
        destinationGeofenceTag: 'store',
        destinationGeofenceExternalId: '123',
        mode: 'car',
        scheduledArrivalAt: new Date('2022-10-10T12:20:30Z').getTime()
      },
      trackingOptions: {
        desiredStoppedUpdateInterval: 30,
        fastestStoppedUpdateInterval: 30,
        desiredMovingUpdateInterval: 30,
        fastestMovingUpdateInterval: 30,
        desiredSyncInterval: 20,
        desiredAccuracy: "high",
        stopDuration: 0,
        stopDistance: 0,
        replay: "none",
        sync: "all",
        showBlueBar: true,
        useStoppedGeofence: false,
        stoppedGeofenceRadius: 0,
        useMovingGeofence: false,
        movingGeofenceRadius: 0,
        syncGeofences: false,
        syncGeofencesLimit: 0,
        beacons: false,
        foregroundServiceEnabled: false
      }
    };
    Radar.startTrip(options);

    expect(mockModule.startTrip).toHaveBeenCalledTimes(1);
    expect(mockModule.startTrip).toBeCalledWith(options);
  });

  test('completeTrip', () => {
    Radar.completeTrip();

    expect(mockModule.completeTrip).toHaveBeenCalledTimes(1);
  });

  test('cancelTrip', () => {
    Radar.cancelTrip();

    expect(mockModule.cancelTrip).toHaveBeenCalledTimes(1);
  });

  test('getContext', () => {
    const location = {
      latitude: 40.783826,
      longitude: -73.975363,
      accuracy: 65,
    };
    Radar.getContext(location);

    expect(mockModule.getContext).toHaveBeenCalledTimes(1);
    expect(mockModule.getContext).toBeCalledWith(location);
  });

  test('searchPlaces', () => {
    const options = {
      near: {
        latitude: 40.783826,
        longitude: -73.975363,
      },
      radius: 1000,
      chains: ['mcdonalds'],
      chainMetadata: {
        "customFlag": "true"
      },
      limit: 10,
    };
    Radar.searchPlaces(options);

    expect(mockModule.searchPlaces).toHaveBeenCalledTimes(1);
    expect(mockModule.searchPlaces).toBeCalledWith(options);
  });

  test('searchGeofences', () => {
    const options = {
      near: {
        latitude: 40.783826,
        longitude: -73.975363,
      },
      radius: 1000,
      tags: ['store'],
      limit: 10,
    };
    Radar.searchGeofences(options);

    expect(mockModule.searchGeofences).toHaveBeenCalledTimes(1);
    expect(mockModule.searchGeofences).toBeCalledWith(options);
  });

  test('autocomplete', () => {
    const options = {
      query: 'brooklyn roasting',
      layers: ['address'],
      near: {
        latitude: 40.783826,
        longitude: -73.975363,
      },
      limit: 10,
      countryCode: "US",
      mailable: true
    };
    Radar.autocomplete(options);

    expect(mockModule.autocomplete).toHaveBeenCalledTimes(1);
    expect(mockModule.autocomplete).toBeCalledWith(options);
  });

  test('geocode', () => {
    const query = {
      address: '20 jay st brooklyn'
    };
    Radar.geocode(query);

    expect(mockModule.geocode).toHaveBeenCalledTimes(1);
    expect(mockModule.geocode).toBeCalledWith(query);
  });

  test('reverseGeocode', () => {
    const query = {
      location: {
        latitude: 40.783826,
        longitude: -73.975363,
      }
    };
    Radar.reverseGeocode(query);

    expect(mockModule.reverseGeocode).toHaveBeenCalledTimes(1);
    expect(mockModule.reverseGeocode).toBeCalledWith(query);
  });

  test('ipGeocode', () => {
    Radar.ipGeocode();

    expect(mockModule.ipGeocode).toHaveBeenCalledTimes(1);
  });

  test('getDistance', () => {
    const options = {
      origin: {
        latitude: 40.78382,
        longitude: -73.97536,
      },
      destination: {
        latitude: 40.70390,
        longitude: -73.98670,
      },
      modes: [
        'foot',
        'car',
      ],
      units: 'imperial',
    };
    Radar.getDistance(options);

    expect(mockModule.getDistance).toHaveBeenCalledTimes(1);
    expect(mockModule.getDistance).toBeCalledWith(options);
  });

  test('getMatrix', () => {
    const options = {
      origins: [
        {
          latitude: 40.78382,
          longitude: -73.97536,
        },
        {
          latitude: 40.70390,
          longitude: -73.98670,
        },
      ],
      destinations: [
        {
          latitude: 40.64189,
          longitude: -73.78779,
        },
        {
          latitude: 35.99801,
          longitude: -78.94294,
        },
      ],
      mode: 'car',
      units: 'imperial',
    };
    Radar.getMatrix(options);

    expect(mockModule.getMatrix).toHaveBeenCalledTimes(1);
    expect(mockModule.getMatrix).toBeCalledWith(options);
  });

  test('getUserId', () => {
    Radar.getUserId();

    expect(mockModule.getUserId).toHaveBeenCalledTimes(1);
  });

  test('getDescription', () => {
    Radar.getDescription();

    expect(mockModule.getDescription).toHaveBeenCalledTimes(1);
  });

  test('getMetadata', () => {
    Radar.getMetadata();

    expect(mockModule.getMetadata).toHaveBeenCalledTimes(1);
  });

  test('setAnonymousTrackingEnabled', () => {
    const enabled = true;
    Radar.setAnonymousTrackingEnabled(enabled);

    expect(mockModule.setAnonymousTrackingEnabled).toHaveBeenCalledTimes(1);
    expect(mockModule.setAnonymousTrackingEnabled).toBeCalledWith(enabled);
  });

  test('isTracking', () => {
    Radar.isTracking();

    expect(mockModule.isTracking).toHaveBeenCalledTimes(1);
  });

  test('setUserLanguage', () => {
    const language = 'es-PR';
    Radar.setUserLanguage(language);

    expect(mockModule.setUserLanguage).toHaveBeenCalledTimes(1);
    expect(mockModule.setUserLanguage).toBeCalledWith(language);
  });

  test('getUserLanguage', () => {
    Radar.getUserLanguage();

    expect(mockModule.getUserLanguage).toHaveBeenCalledTimes(1);
  });

  test('isSharing', () => {
    Radar.isSharing();

    expect(mockModule.isSharing).toHaveBeenCalledTimes(1);
  });

  test('clearSharing', () => {
    Radar.clearSharing();

    expect(mockModule.clearSharing).toHaveBeenCalledTimes(1);
  });

  test('setExpectedAddress', () => {
    const address = '841 Broadway, New York, NY 10003';
    Radar.setExpectedAddress(address);

    expect(mockModule.setExpectedAddress).toHaveBeenCalledTimes(1);
    expect(mockModule.setExpectedAddress).toBeCalledWith(address);
  });

  test('setExpectedAddress clears with null', () => {
    Radar.setExpectedAddress(null);

    expect(mockModule.setExpectedAddress).toHaveBeenCalledTimes(1);
    expect(mockModule.setExpectedAddress).toBeCalledWith(null);
  });

  test('startRangingBeacons', () => {
    Radar.startRangingBeacons();

    expect(mockModule.startRangingBeacons).toHaveBeenCalledTimes(1);
  });

  test('stopRangingBeacons', () => {
    Radar.stopRangingBeacons();

    expect(mockModule.stopRangingBeacons).toHaveBeenCalledTimes(1);
  });

  test('getTrackingOptions', () => {
    Radar.getTrackingOptions();

    expect(mockModule.getTrackingOptions).toHaveBeenCalledTimes(1);
  });

  test('getTripOptions', () => {
    Radar.getTripOptions();

    expect(mockModule.getTripOptions).toHaveBeenCalledTimes(1);
  });

  test('logConversions', () => {
    const options = { name: 'name' };
    Radar.logConversion(options);

    expect(mockModule.logConversion).toHaveBeenCalledTimes(1);
  });

  test('initializeWithAuthToken', () => {
    const authToken = 'test-auth-token';
    Radar.initializeWithAuthToken(authToken, true, { silentPush: true });

    expect(mockModule.initializeWithAuthToken).toHaveBeenCalledTimes(1);
    expect(mockModule.initializeWithAuthToken).toBeCalledWith(authToken, true, { silentPush: true });
  });

  test('initializeWithAuthToken defaults', () => {
    const authToken = 'test-auth-token';
    Radar.initializeWithAuthToken(authToken);

    expect(mockModule.initializeWithAuthToken).toHaveBeenCalledTimes(1);
    expect(mockModule.initializeWithAuthToken).toBeCalledWith(authToken, false, null);
  });

  test('updateTripLeg', () => {
    const options = {
      legId: 'leg_123',
      status: 'approaching',
    };
    Radar.updateTripLeg(options);

    expect(mockModule.updateTripLeg).toHaveBeenCalledTimes(1);
    expect(mockModule.updateTripLeg).toBeCalledWith(options);
  });

  test('updateTripLeg with tripId', () => {
    const options = {
      tripId: 'trip_456',
      legId: 'leg_123',
      status: 'completed',
    };
    Radar.updateTripLeg(options);

    expect(mockModule.updateTripLeg).toHaveBeenCalledTimes(1);
    expect(mockModule.updateTripLeg).toBeCalledWith(options);
  });

  test('reorderTripLegs', () => {
    const options = {
      legIds: ['leg_1', 'leg_3', 'leg_2'],
    };
    Radar.reorderTripLegs(options);

    expect(mockModule.reorderTripLegs).toHaveBeenCalledTimes(1);
    expect(mockModule.reorderTripLegs).toBeCalledWith(options);
  });

  test('reorderTripLegs with tripId', () => {
    const options = {
      tripId: 'trip_456',
      legIds: ['leg_1', 'leg_3', 'leg_2'],
    };
    Radar.reorderTripLegs(options);

    expect(mockModule.reorderTripLegs).toHaveBeenCalledTimes(1);
    expect(mockModule.reorderTripLegs).toBeCalledWith(options);
  });
});
