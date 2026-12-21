//
//  RadarBeacon.h
//  RadarSDK
//
//  Copyright © 2020 Radar Labs, Inc. All rights reserved.
//

#import <CoreLocation/CoreLocation.h>

@class RadarCoordinate;

NS_ASSUME_NONNULL_BEGIN

/**
 Represents a Bluetooth beacon.

 @see https://radar.com/documentation/beacons
 */
NS_SWIFT_SENDABLE
@interface RadarBeacon : NSObject

/**
 The Radar ID of the beacon.
 */
@property (nullable, copy, nonatomic, readonly) NSString *_id;

/**
 The description of the beacon. Not to be confused with the `NSObject` `description` property.
 */
@property (nullable, copy, nonatomic, readonly) NSString *__description;

/**
 The tag of the beacon.
 */
@property (nullable, copy, nonatomic, readonly) NSString *tag;

/**
 The external ID of the beacon.
 */
@property (nullable, copy, nonatomic, readonly) NSString *externalId;

/**
 The UUID of the beacon.
 */
@property (nonnull, copy, nonatomic, readonly) NSString *uuid;

/**
 The major ID of the beacon.
 */
@property (nonnull, copy, nonatomic, readonly) NSString *major;

/**
 The minor ID of the beacon.
 */
@property (nonnull, copy, nonatomic, readonly) NSString *minor;

/**
 The optional set of custom key-value pairs for the beacon.
 */
@property (nullable, copy, nonatomic, readonly) NSDictionary *metadata;

/**
 The location of the beacon.
 */
@property (nullable, strong, nonatomic, readonly) RadarCoordinate *geometry;

/**
 The RSSI of the beacon, or 0 if not available.
 */
@property (nonatomic, readonly) NSInteger rssi;

+ (NSArray<NSDictionary *> *_Nullable)arrayForBeacons:(NSArray<RadarBeacon *> *_Nullable)beacons;
- (NSDictionary *_Nonnull)dictionaryValue;
- (instancetype _Nullable)initWithId:(NSString *_Nonnull)_id
                         description:(NSString *_Nullable)description
                                 tag:(NSString *_Nonnull)tag
                          externalId:(NSString *_Nonnull)externalId
                                uuid:(NSString *_Nonnull)uuid
                               major:(NSString *_Nullable)major
                               minor:(NSString *_Nullable)minor
                            metadata:(NSDictionary *_Nullable)metadata
                            geometry:(RadarCoordinate *_Nonnull)geometry;


@end

NS_ASSUME_NONNULL_END
