//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_vendor_response_dto.dart';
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

    required  this.authorName,

    required  this.caption,

    required  this.vendor,

    required  this.createdAt,

    required  this.status,

    required  this.orderId,

    required  this.orderNumber,

    required  this.rejectionReason,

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



      /// The first name of the customer who posted it.
  @JsonKey(
    
    name: r'authorName',
    required: true,
    includeIfNull: false,
  )


  final String authorName;



      /// The customer’s caption; null for none.
  @JsonKey(
    
    name: r'caption',
    required: true,
    includeIfNull: true,
  )


  final String? caption;



      /// The store the order came from; null only if the store no longer exists.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: true,
  )


  final StoryVendorResponseDto? vendor;



      /// When the customer posted it (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// `pending` until an admin reviews it; `approved` shows in the public feed; `rejected` never does.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final StoryResponseDtoStatusEnum status;



      /// The order it was posted for; null only for a demo story of the development seed.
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



      /// Why an admin rejected it, for the customer; null unless rejected.
  @JsonKey(
    
    name: r'rejectionReason',
    required: true,
    includeIfNull: true,
  )


  final String? rejectionReason;



      /// When it was approved or rejected (UTC); null while pending.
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
      other.authorName == authorName &&
      other.caption == caption &&
      other.vendor == vendor &&
      other.createdAt == createdAt &&
      other.status == status &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.rejectionReason == rejectionReason &&
      other.reviewedAt == reviewedAt;

    @override
    int get hashCode =>
        id.hashCode +
        mediaKind.hashCode +
        (mediaUrl == null ? 0 : mediaUrl.hashCode) +
        authorName.hashCode +
        (caption == null ? 0 : caption.hashCode) +
        (vendor == null ? 0 : vendor.hashCode) +
        createdAt.hashCode +
        status.hashCode +
        (orderId == null ? 0 : orderId.hashCode) +
        (orderNumber == null ? 0 : orderNumber.hashCode) +
        (rejectionReason == null ? 0 : rejectionReason.hashCode) +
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


/// `pending` until an admin reviews it; `approved` shows in the public feed; `rejected` never does.
enum StoryResponseDtoStatusEnum {
    /// `pending` until an admin reviews it; `approved` shows in the public feed; `rejected` never does.
@JsonValue(r'pending')
pending(r'pending'),
    /// `pending` until an admin reviews it; `approved` shows in the public feed; `rejected` never does.
@JsonValue(r'approved')
approved(r'approved'),
    /// `pending` until an admin reviews it; `approved` shows in the public feed; `rejected` never does.
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// `pending` until an admin reviews it; `approved` shows in the public feed; `rejected` never does.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const StoryResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


