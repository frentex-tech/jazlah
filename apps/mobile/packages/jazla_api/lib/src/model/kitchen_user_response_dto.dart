//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_user_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenUserResponseDto {
  /// Returns a new [KitchenUserResponseDto] instance.
  KitchenUserResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,

    required  this.isActive,

    required  this.lastSignInAt,

    required  this.invitedAt,
  });

      /// The user (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their name, as the admin gave it.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// Their mobile, masked.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;



      /// False: signing in is refused and their sessions have ended.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;



      /// Their last sign-in to the kitchen panel (UTC); null if never.
  @JsonKey(
    
    name: r'lastSignInAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? lastSignInAt;



      /// When they were first invited (UTC).
  @JsonKey(
    
    name: r'invitedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime invitedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenUserResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.isActive == isActive &&
      other.lastSignInAt == lastSignInAt &&
      other.invitedAt == invitedAt;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        phone.hashCode +
        isActive.hashCode +
        (lastSignInAt == null ? 0 : lastSignInAt.hashCode) +
        invitedAt.hashCode;

  factory KitchenUserResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenUserResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenUserResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

