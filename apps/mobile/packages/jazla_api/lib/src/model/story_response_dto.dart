//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_vendor_response_dto.dart';
import 'package:jazla_api/src/model/story_author_type.dart';
import 'package:jazla_api/src/model/story_link_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryResponseDto {
  /// Returns a new [StoryResponseDto] instance.
  StoryResponseDto({

    required  this.id,

    required  this.mediaKind,

    required  this.mediaUrl,

    required  this.durationMs,

    required  this.authorType,

    required  this.authorName,

    required  this.caption,

    required  this.link,

    required  this.vendor,

    required  this.createdAt,

    required  this.publishedAt,

    required  this.expiresAt,

    required  this.status,

    required  this.isExpired,

    required  this.orderId,

    required  this.orderNumber,

    required  this.rejectionReason,

    required  this.viewCount,

    required  this.reviewedAt,
  });

      /// The story’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// `photo` or `video` (MP4): how to show `mediaUrl`.
  @JsonKey(
    
    name: r'mediaKind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryResponseDtoMediaKindEnum.unknownDefaultOpenApi,
  )


  final StoryResponseDtoMediaKindEnum mediaKind;



      /// The photo or video, at a stable URL; null only if the file is gone (skip the story).
  @JsonKey(
    
    name: r'mediaUrl',
    required: true,
    includeIfNull: true,
  )


  final String? mediaUrl;



      /// A video’s length in milliseconds (at most 30,000); null for a photo.
  @JsonKey(
    
    name: r'durationMs',
    required: true,
    includeIfNull: true,
  )


  final int? durationMs;



      /// `customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).
  @JsonKey(
    
    name: r'authorType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryAuthorType.unknownDefaultOpenApi,
  )


  final StoryAuthorType authorType;



      /// Who posted it: the customer’s first name, or the store’s name (Jazlah’s for `platform`).
  @JsonKey(
    
    name: r'authorName',
    required: true,
    includeIfNull: false,
  )


  final String authorName;



      /// The caption; null for none.
  @JsonKey(
    
    name: r'caption',
    required: true,
    includeIfNull: true,
  )


  final String? caption;



      /// Where tapping the story leads; null for nowhere.
  @JsonKey(
    
    name: r'link',
    required: true,
    includeIfNull: true,
  )


  final StoryLinkResponseDto? link;



      /// The store: the order’s for a customer’s story, the poster’s for a vendor’s, Jazlah’s for `platform`. Null only if the store no longer exists.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: true,
  )


  final StoryVendorResponseDto? vendor;



      /// When it was posted (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it was published (UTC); null until approved.
  @JsonKey(
    
    name: r'publishedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? publishedAt;



      /// When it leaves the feed (UTC): published + the visibility hours. Null exactly when `publishedAt` is.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiresAt;



      /// `pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final StoryResponseDtoStatusEnum status;



      /// True for an `approved` story past its `expiresAt`: it no longer shows in the feed (show it as expired).
  @JsonKey(
    
    name: r'isExpired',
    required: true,
    includeIfNull: false,
  )


  final bool isExpired;



      /// The order it was posted for; null for a vendor’s or Jazlah’s story, and for a demo story of the development seed.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: true,
  )


  final String? orderId;



      /// That order’s number; null exactly when `orderId` is.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: true,
  )


  final String? orderNumber;



      /// Why an admin rejected or hid it, for its author; null unless `rejected` or `hidden`.
  @JsonKey(
    
    name: r'rejectionReason',
    required: true,
    includeIfNull: true,
  )


  final String? rejectionReason;



      /// How often the feed opened it.
          // minimum: 0
  @JsonKey(
    
    name: r'viewCount',
    required: true,
    includeIfNull: false,
  )


  final int viewCount;



      /// When an admin last approved, rejected or hid it (UTC); null while pending, and for a story published at once without an admin.
  @JsonKey(
    
    name: r'reviewedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? reviewedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryResponseDto &&
      other.id == id &&
      other.mediaKind == mediaKind &&
      other.mediaUrl == mediaUrl &&
      other.durationMs == durationMs &&
      other.authorType == authorType &&
      other.authorName == authorName &&
      other.caption == caption &&
      other.link == link &&
      other.vendor == vendor &&
      other.createdAt == createdAt &&
      other.publishedAt == publishedAt &&
      other.expiresAt == expiresAt &&
      other.status == status &&
      other.isExpired == isExpired &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.rejectionReason == rejectionReason &&
      other.viewCount == viewCount &&
      other.reviewedAt == reviewedAt;

    @override
    int get hashCode =>
        id.hashCode +
        mediaKind.hashCode +
        (mediaUrl == null ? 0 : mediaUrl.hashCode) +
        (durationMs == null ? 0 : durationMs.hashCode) +
        authorType.hashCode +
        authorName.hashCode +
        (caption == null ? 0 : caption.hashCode) +
        (link == null ? 0 : link.hashCode) +
        (vendor == null ? 0 : vendor.hashCode) +
        createdAt.hashCode +
        (publishedAt == null ? 0 : publishedAt.hashCode) +
        (expiresAt == null ? 0 : expiresAt.hashCode) +
        status.hashCode +
        isExpired.hashCode +
        (orderId == null ? 0 : orderId.hashCode) +
        (orderNumber == null ? 0 : orderNumber.hashCode) +
        (rejectionReason == null ? 0 : rejectionReason.hashCode) +
        viewCount.hashCode +
        (reviewedAt == null ? 0 : reviewedAt.hashCode);

  factory StoryResponseDto.fromJson(Map<String, dynamic> json) => _$StoryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `photo` or `video` (MP4): how to show `mediaUrl`.
enum StoryResponseDtoMediaKindEnum {
    /// `photo` or `video` (MP4): how to show `mediaUrl`.
@JsonValue(r'photo')
photo(r'photo'),
    /// `photo` or `video` (MP4): how to show `mediaUrl`.
@JsonValue(r'video')
video(r'video'),
    /// `photo` or `video` (MP4): how to show `mediaUrl`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const StoryResponseDtoMediaKindEnum(this.value);

final String value;

@override
String toString() => value;
}


/// `pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.
enum StoryResponseDtoStatusEnum {
    /// `pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.
@JsonValue(r'pending')
pending(r'pending'),
    /// `pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.
@JsonValue(r'approved')
approved(r'approved'),
    /// `pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// `pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.
@JsonValue(r'hidden')
hidden(r'hidden'),
    /// `pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const StoryResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


