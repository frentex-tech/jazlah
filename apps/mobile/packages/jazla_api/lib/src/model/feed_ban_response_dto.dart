//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_ban_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedBanResponseDto {
  /// Returns a new [FeedBanResponseDto] instance.
  FeedBanResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,

    required  this.isFeedSeller,

    required  this.feedBanned,

    required  this.feedBannedAt,

    required  this.feedBanReason,

    required  this.bannedBy,

    required  this.reportId,
  });

      /// The customer (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their name; null when they have none.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Their mobile number, E.164.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;



      /// Whether they are an approved feed seller.
  @JsonKey(
    
    name: r'isFeedSeller',
    required: true,
    includeIfNull: false,
  )


  final bool isFeedSeller;



      /// Whether they are banned now.
  @JsonKey(
    
    name: r'feedBanned',
    required: true,
    includeIfNull: false,
  )


  final bool feedBanned;



      /// When they were banned (UTC); null while not banned.
  @JsonKey(
    
    name: r'feedBannedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? feedBannedAt;



      /// The reason they were told; null while not banned.
  @JsonKey(
    
    name: r'feedBanReason',
    required: true,
    includeIfNull: true,
  )


  final String? feedBanReason;



      /// The staff member who banned them; null while not banned.
  @JsonKey(
    
    name: r'bannedBy',
    required: true,
    includeIfNull: true,
  )


  final ModerationUserResponseDto? bannedBy;



      /// The report the ban came from; null for a ban without a report or while not banned.
  @JsonKey(
    
    name: r'reportId',
    required: true,
    includeIfNull: true,
  )


  final String? reportId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedBanResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.isFeedSeller == isFeedSeller &&
      other.feedBanned == feedBanned &&
      other.feedBannedAt == feedBannedAt &&
      other.feedBanReason == feedBanReason &&
      other.bannedBy == bannedBy &&
      other.reportId == reportId;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        phone.hashCode +
        isFeedSeller.hashCode +
        feedBanned.hashCode +
        (feedBannedAt == null ? 0 : feedBannedAt.hashCode) +
        (feedBanReason == null ? 0 : feedBanReason.hashCode) +
        (bannedBy == null ? 0 : bannedBy.hashCode) +
        (reportId == null ? 0 : reportId.hashCode);

  factory FeedBanResponseDto.fromJson(Map<String, dynamic> json) => _$FeedBanResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedBanResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

