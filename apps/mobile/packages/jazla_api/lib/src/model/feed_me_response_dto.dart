//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_seller_application_response_dto.dart';
import 'package:jazla_api/src/model/feed_listing_counts_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_me_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedMeResponseDto {
  /// Returns a new [FeedMeResponseDto] instance.
  FeedMeResponseDto({

    required  this.sellerStatus,

    required  this.application,

    required  this.listingCounts,

    required  this.maxActiveListings,
  });

      /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.
  @JsonKey(
    
    name: r'sellerStatus',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedMeResponseDtoSellerStatusEnum.unknownDefaultOpenApi,
  )


  final FeedMeResponseDtoSellerStatusEnum sellerStatus;



      /// The latest application; null when none.
  @JsonKey(
    
    name: r'application',
    required: true,
    includeIfNull: true,
  )


  final FeedSellerApplicationResponseDto? application;



      /// The «إعلاناتي» tab counts; all zeros for a user who isn’t a seller.
  @JsonKey(
    
    name: r'listingCounts',
    required: true,
    includeIfNull: false,
  )


  final FeedListingCountsResponseDto listingCounts;



      /// How many listings may be active or paused at once.
  @JsonKey(
    
    name: r'maxActiveListings',
    required: true,
    includeIfNull: false,
  )


  final int maxActiveListings;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedMeResponseDto &&
      other.sellerStatus == sellerStatus &&
      other.application == application &&
      other.listingCounts == listingCounts &&
      other.maxActiveListings == maxActiveListings;

    @override
    int get hashCode =>
        sellerStatus.hashCode +
        (application == null ? 0 : application.hashCode) +
        listingCounts.hashCode +
        maxActiveListings.hashCode;

  factory FeedMeResponseDto.fromJson(Map<String, dynamic> json) => _$FeedMeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedMeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.
enum FeedMeResponseDtoSellerStatusEnum {
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.
@JsonValue(r'none')
none(r'none'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.
@JsonValue(r'pending')
pending(r'pending'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.
@JsonValue(r'approved')
approved(r'approved'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedMeResponseDtoSellerStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


