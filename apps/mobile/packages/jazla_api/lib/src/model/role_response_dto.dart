//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_area.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'role_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RoleResponseDto {
  /// Returns a new [RoleResponseDto] instance.
  RoleResponseDto({

    required  this.id,

    required  this.name,

    required  this.isOwner,

    required  this.permissions,

    required  this.staffCount,
  });

      /// The role (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its name in both languages.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The owner role: every area; cannot be changed (ROLE_LOCKED).
  @JsonKey(
    
    name: r'isOwner',
    required: true,
    includeIfNull: false,
  )


  final bool isOwner;



      /// The areas it allows.
  @JsonKey(
    
    name: r'permissions',
    required: true,
    includeIfNull: false,
  )


  final List<AdminArea> permissions;



      /// How many staff hold it.
  @JsonKey(
    
    name: r'staffCount',
    required: true,
    includeIfNull: false,
  )


  final int staffCount;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RoleResponseDto &&
      other.id == id &&
      other.name == name &&
      other.isOwner == isOwner &&
      other.permissions == permissions &&
      other.staffCount == staffCount;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        isOwner.hashCode +
        permissions.hashCode +
        staffCount.hashCode;

  factory RoleResponseDto.fromJson(Map<String, dynamic> json) => _$RoleResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RoleResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

