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

    required  this.feedBanned,

    required  this.isSeller,

    required  this.application,

    required  this.listingCounts,

    required  this.maxActiveListings,
  });

      /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
  @JsonKey(
    
    name: r'sellerStatus',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedMeResponseDtoSellerStatusEnum.unknownDefaultOpenApi,
  )


  final FeedMeResponseDtoSellerStatusEnum sellerStatus;



      /// Moderation banned the caller from the feed: they can browse and read chats, but posting, responding and sending answer 403 FEED_BANNED.
  @JsonKey(
    
    name: r'feedBanned',
    required: true,
    includeIfNull: false,
  )


  final bool feedBanned;



      /// An approved seller, banned or not. With `feedBanned` the app keeps «إعلاناتي» and «طلباتي» readable (list, detail, the removal reason, pause, delete, close) without the post and respond buttons; `sellerStatus` alone says `banned` for a seller and a non-seller alike.
  @JsonKey(
    
    name: r'isSeller',
    required: true,
    includeIfNull: false,
  )


  final bool isSeller;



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
      other.feedBanned == feedBanned &&
      other.isSeller == isSeller &&
      other.application == application &&
      other.listingCounts == listingCounts &&
      other.maxActiveListings == maxActiveListings;

    @override
    int get hashCode =>
        sellerStatus.hashCode +
        feedBanned.hashCode +
        isSeller.hashCode +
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

/// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
enum FeedMeResponseDtoSellerStatusEnum {
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
@JsonValue(r'none')
none(r'none'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
@JsonValue(r'pending')
pending(r'pending'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
@JsonValue(r'approved')
approved(r'approved'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
@JsonValue(r'banned')
banned(r'banned'),
    /// `none`: the «طلب التسجيل كبائع» form; `pending`: «قيد المراجعة»; `rejected`: «مرفوض» with the reason and «قدّم مرة أخرى»; `approved`: the seller tools; `banned`: «طلب التسجيل كبائع · محظور», no post or respond buttons (wins over the others).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedMeResponseDtoSellerStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


