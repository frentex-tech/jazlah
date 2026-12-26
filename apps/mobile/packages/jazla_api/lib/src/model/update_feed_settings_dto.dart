//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_feed_settings_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateFeedSettingsDto {
  /// Returns a new [UpdateFeedSettingsDto] instance.
  UpdateFeedSettingsDto({

    required  this.listingDays,

    required  this.expiringSoonHours,

    required  this.buyRequestDays,

    required  this.maxActiveListings,
  });

      /// Life of a new or renewed listing, 7 to 90 days. Existing listings keep their end.
          // minimum: 7
          // maximum: 90
  @JsonKey(
    
    name: r'listingDays',
    required: true,
    includeIfNull: false,
  )


  final int listingDays;



      /// Hours before a listing ends that the expiring-soon push goes, 6 to 168, and under `listingDays × 24` (VALIDATION_FAILED `lessThanListingHours` otherwise).
          // minimum: 6
          // maximum: 168
  @JsonKey(
    
    name: r'expiringSoonHours',
    required: true,
    includeIfNull: false,
  )


  final int expiringSoonHours;



      /// The longest life of a buy request, 1 to 60 days.
          // minimum: 1
          // maximum: 60
  @JsonKey(
    
    name: r'buyRequestDays',
    required: true,
    includeIfNull: false,
  )


  final int buyRequestDays;



      /// Active plus paused listings per seller, 1 to 200.
          // minimum: 1
          // maximum: 200
  @JsonKey(
    
    name: r'maxActiveListings',
    required: true,
    includeIfNull: false,
  )


  final int maxActiveListings;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateFeedSettingsDto &&
      other.listingDays == listingDays &&
      other.expiringSoonHours == expiringSoonHours &&
      other.buyRequestDays == buyRequestDays &&
      other.maxActiveListings == maxActiveListings;

    @override
    int get hashCode =>
        listingDays.hashCode +
        expiringSoonHours.hashCode +
        buyRequestDays.hashCode +
        maxActiveListings.hashCode;

  factory UpdateFeedSettingsDto.fromJson(Map<String, dynamic> json) => _$UpdateFeedSettingsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateFeedSettingsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

