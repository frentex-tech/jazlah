//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedSettingsResponseDto {
  /// Returns a new [FeedSettingsResponseDto] instance.
  FeedSettingsResponseDto({

    required  this.listingDays,

    required  this.expiringSoonHours,

    required  this.buyRequestDays,

    required  this.maxActiveListings,
  });

      /// Life of a new or renewed listing, in days.
  @JsonKey(
    
    name: r'listingDays',
    required: true,
    includeIfNull: false,
  )


  final int listingDays;



      /// The expiring-soon push goes this many hours before a listing ends.
  @JsonKey(
    
    name: r'expiringSoonHours',
    required: true,
    includeIfNull: false,
  )


  final int expiringSoonHours;



      /// The longest life of a buy request, in days.
  @JsonKey(
    
    name: r'buyRequestDays',
    required: true,
    includeIfNull: false,
  )


  final int buyRequestDays;



      /// Active plus paused listings a seller may have.
  @JsonKey(
    
    name: r'maxActiveListings',
    required: true,
    includeIfNull: false,
  )


  final int maxActiveListings;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedSettingsResponseDto &&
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

  factory FeedSettingsResponseDto.fromJson(Map<String, dynamic> json) => _$FeedSettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedSettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

