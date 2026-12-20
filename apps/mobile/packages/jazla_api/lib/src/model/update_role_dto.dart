//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_name_dto.dart';
import 'package:jazla_api/src/model/admin_area.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_role_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateRoleDto {
  /// Returns a new [UpdateRoleDto] instance.
  UpdateRoleDto({

     this.name,

     this.permissions,
  });

      /// Its name in both languages.
  @JsonKey(
    
    name: r'name',
    required: false,
    includeIfNull: false,
  )


  final LocalizedNameDto? name;



      /// The areas it allows, no repeats; empty allows nothing (the dashboard fills it in afterwards).
  @JsonKey(
    
    name: r'permissions',
    required: false,
    includeIfNull: false,
  )


  final List<AdminArea>? permissions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateRoleDto &&
      other.name == name &&
      other.permissions == permissions;

    @override
    int get hashCode =>
        name.hashCode +
        permissions.hashCode;

  factory UpdateRoleDto.fromJson(Map<String, dynamic> json) => _$UpdateRoleDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateRoleDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

