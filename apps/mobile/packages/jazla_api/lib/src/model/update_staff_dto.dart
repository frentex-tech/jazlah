//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_staff_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateStaffDto {
  /// Returns a new [UpdateStaffDto] instance.
  UpdateStaffDto({

     this.name,

     this.roleId,

     this.isActive,
  });

      /// Their name, 2 to 80 characters; trimmed.
  @JsonKey(
    
    name: r'name',
    required: false,
    includeIfNull: false,
  )


  final String? name;



      /// A new role (UUID).
  @JsonKey(
    
    name: r'roleId',
    required: false,
    includeIfNull: false,
  )


  final String? roleId;



      /// False: refuse sign-in and end their sessions now.
  @JsonKey(
    
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )


  final bool? isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateStaffDto &&
      other.name == name &&
      other.roleId == roleId &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        name.hashCode +
        roleId.hashCode +
        isActive.hashCode;

  factory UpdateStaffDto.fromJson(Map<String, dynamic> json) => _$UpdateStaffDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateStaffDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

