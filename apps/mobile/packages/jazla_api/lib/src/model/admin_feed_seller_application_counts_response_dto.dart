//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_seller_application_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedSellerApplicationCountsResponseDto {
  /// Returns a new [AdminFeedSellerApplicationCountsResponseDto] instance.
  AdminFeedSellerApplicationCountsResponseDto({

    required  this.pending,

    required  this.approved,

    required  this.rejected,
  });

      /// Pending applications.
  @JsonKey(
    
    name: r'pending',
    required: true,
    includeIfNull: false,
  )


  final int pending;



      /// Approved applications.
  @JsonKey(
    
    name: r'approved',
    required: true,
    includeIfNull: false,
  )


  final int approved;



      /// Rejected applications.
  @JsonKey(
    
    name: r'rejected',
    required: true,
    includeIfNull: false,
  )


  final int rejected;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedSellerApplicationCountsResponseDto &&
      other.pending == pending &&
      other.approved == approved &&
      other.rejected == rejected;

    @override
    int get hashCode =>
        pending.hashCode +
        approved.hashCode +
        rejected.hashCode;

  factory AdminFeedSellerApplicationCountsResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedSellerApplicationCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedSellerApplicationCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

