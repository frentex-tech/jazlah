//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_name_dto.dart';
import 'package:jazla_api/src/model/admin_area.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_role_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateRoleDto {
  /// Returns a new [CreateRoleDto] instance.
  CreateRoleDto({

    required  this.name,

    required  this.permissions,
  });

      /// Its name in both languages.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedNameDto name;



      /// The areas it allows, no repeats; empty allows nothing (the dashboard fills it in afterwards).
  @JsonKey(
    
    name: r'permissions',
    required: true,
    includeIfNull: false,
  )


  final List<AdminArea> permissions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateRoleDto &&
      other.name == name &&
      other.permissions == permissions;

    @override
    int get hashCode =>
        name.hashCode +
        permissions.hashCode;

  factory CreateRoleDto.fromJson(Map<String, dynamic> json) => _$CreateRoleDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateRoleDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

