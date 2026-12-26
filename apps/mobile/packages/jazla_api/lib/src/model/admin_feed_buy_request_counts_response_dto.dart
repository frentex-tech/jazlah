//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_buy_request_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedBuyRequestCountsResponseDto {
  /// Returns a new [AdminFeedBuyRequestCountsResponseDto] instance.
  AdminFeedBuyRequestCountsResponseDto({

    required  this.reported,

    required  this.open,

    required  this.closed,

    required  this.expired,

    required  this.removed,
  });

      /// Buy requests with an open or in-review report.
  @JsonKey(
    
    name: r'reported',
    required: true,
    includeIfNull: false,
  )


  final int reported;



      /// Open requests.
  @JsonKey(
    
    name: r'open',
    required: true,
    includeIfNull: false,
  )


  final int open;



      /// Closed requests.
  @JsonKey(
    
    name: r'closed',
    required: true,
    includeIfNull: false,
  )


  final int closed;



      /// Expired requests.
  @JsonKey(
    
    name: r'expired',
    required: true,
    includeIfNull: false,
  )


  final int expired;



      /// Removed requests.
  @JsonKey(
    
    name: r'removed',
    required: true,
    includeIfNull: false,
  )


  final int removed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedBuyRequestCountsResponseDto &&
      other.reported == reported &&
      other.open == open &&
      other.closed == closed &&
      other.expired == expired &&
      other.removed == removed;

    @override
    int get hashCode =>
        reported.hashCode +
        open.hashCode +
        closed.hashCode +
        expired.hashCode +
        removed.hashCode;

  factory AdminFeedBuyRequestCountsResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedBuyRequestCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedBuyRequestCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

