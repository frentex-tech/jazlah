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

     this.roleId,

     this.isActive,
  });

      /// A new role (UUID); unknown: NOT_FOUND.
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
      other.roleId == roleId &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        roleId.hashCode +
        isActive.hashCode;

  factory UpdateStaffDto.fromJson(Map<String, dynamic> json) => _$UpdateStaffDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateStaffDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

