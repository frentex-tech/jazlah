//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/staff_role_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'staff_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StaffResponseDto {
  /// Returns a new [StaffResponseDto] instance.
  StaffResponseDto({

    required  this.id,

    required  this.name,

    required  this.phone,

    required  this.role,

    required  this.isActive,

    required  this.lastSignInAt,

    required  this.createdAt,
  });

      /// The user (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// Their mobile, E.164; they sign in with it (OTP).
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;



      /// The role they hold.
  @JsonKey(
    
    name: r'role',
    required: true,
    includeIfNull: false,
  )


  final StaffRoleResponseDto role;



      /// False: signing in is refused and their sessions end.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;



      /// Their last sign-in (UTC); null if never.
  @JsonKey(
    
    name: r'lastSignInAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? lastSignInAt;



      /// When they were added (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StaffResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.role == role &&
      other.isActive == isActive &&
      other.lastSignInAt == lastSignInAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        phone.hashCode +
        role.hashCode +
        isActive.hashCode +
        (lastSignInAt == null ? 0 : lastSignInAt.hashCode) +
        createdAt.hashCode;

  factory StaffResponseDto.fromJson(Map<String, dynamic> json) => _$StaffResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StaffResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

