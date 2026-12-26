//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'user_block_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UserBlockResponseDto {
  /// Returns a new [UserBlockResponseDto] instance.
  UserBlockResponseDto({

    required  this.userId,

    required  this.name,

    required  this.blocked,

    required  this.blockedAt,
  });

      /// The other user.
  @JsonKey(
    
    name: r'userId',
    required: true,
    includeIfNull: false,
  )


  final String userId;



      /// Their profile name; null: «مستخدم جزلة».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// Whether the caller blocks them now.
  @JsonKey(
    
    name: r'blocked',
    required: true,
    includeIfNull: false,
  )


  final bool blocked;



      /// The first block’s time; null when not blocked.
  @JsonKey(
    
    name: r'blockedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? blockedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UserBlockResponseDto &&
      other.userId == userId &&
      other.name == name &&
      other.blocked == blocked &&
      other.blockedAt == blockedAt;

    @override
    int get hashCode =>
        userId.hashCode +
        (name == null ? 0 : name.hashCode) +
        blocked.hashCode +
        (blockedAt == null ? 0 : blockedAt.hashCode);

  factory UserBlockResponseDto.fromJson(Map<String, dynamic> json) => _$UserBlockResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UserBlockResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

