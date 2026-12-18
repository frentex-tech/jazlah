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

    required  this.lastSignInAt,

    required  this.isActive,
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



      /// Their mobile, masked.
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



      /// Their last sign-in to the admin dashboard (UTC); null if never.
  @JsonKey(
    
    name: r'lastSignInAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? lastSignInAt;



      /// False: signing in is refused and their sessions have ended.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StaffResponseDto &&
      other.id == id &&
      other.name == name &&
      other.phone == phone &&
      other.role == role &&
      other.lastSignInAt == lastSignInAt &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        phone.hashCode +
        role.hashCode +
        (lastSignInAt == null ? 0 : lastSignInAt.hashCode) +
        isActive.hashCode;

  factory StaffResponseDto.fromJson(Map<String, dynamic> json) => _$StaffResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StaffResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

