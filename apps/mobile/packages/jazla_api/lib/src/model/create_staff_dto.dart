//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_staff_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateStaffDto {
  /// Returns a new [CreateStaffDto] instance.
  CreateStaffDto({

    required  this.phone,

    required  this.name,

    required  this.roleId,
  });

      /// Their Saudi mobile, any common form; stored E.164. Already staff: STAFF_ALREADY_EXISTS.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;



      /// Their name, 2 to 80 characters; trimmed.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// The role to give them (UUID); unknown: NOT_FOUND.
  @JsonKey(
    
    name: r'roleId',
    required: true,
    includeIfNull: false,
  )


  final String roleId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateStaffDto &&
      other.phone == phone &&
      other.name == name &&
      other.roleId == roleId;

    @override
    int get hashCode =>
        phone.hashCode +
        name.hashCode +
        roleId.hashCode;

  factory CreateStaffDto.fromJson(Map<String, dynamic> json) => _$CreateStaffDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateStaffDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

