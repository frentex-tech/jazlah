//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_buy_request_owner_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedBuyRequestOwnerResponseDto {
  /// Returns a new [AdminFeedBuyRequestOwnerResponseDto] instance.
  AdminFeedBuyRequestOwnerResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,

    required  this.feedBanned,
  });

      /// The customer (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their full name; null when they have none.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Their mobile number, E.164. Null when the account has none (deleted).
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;



      /// Whether they are banned from the feed now.
  @JsonKey(
    
    name: r'feedBanned',
    required: true,
    includeIfNull: false,
  )


  final bool feedBanned;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedBuyRequestOwnerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.feedBanned == feedBanned;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        (phone == null ? 0 : phone.hashCode) +
        feedBanned.hashCode;

  factory AdminFeedBuyRequestOwnerResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedBuyRequestOwnerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedBuyRequestOwnerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

