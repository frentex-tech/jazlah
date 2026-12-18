//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_permission.dart';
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

    required  this.permissions,

    required  this.isOwner,

    required  this.staffCount,

    required  this.createdAt,
  });

      /// The role (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// What it allows.
  @JsonKey(
    
    name: r'permissions',
    required: true,
    includeIfNull: false,
  )


  final List<AdminPermission> permissions;



      /// The owner role: every permission, cannot be changed or deleted (ROLE_LOCKED).
  @JsonKey(
    
    name: r'isOwner',
    required: true,
    includeIfNull: false,
  )


  final bool isOwner;



      /// How many staff hold it.
  @JsonKey(
    
    name: r'staffCount',
    required: true,
    includeIfNull: false,
  )


  final int staffCount;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RoleResponseDto &&
      other.id == id &&
      other.name == name &&
      other.permissions == permissions &&
      other.isOwner == isOwner &&
      other.staffCount == staffCount &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        permissions.hashCode +
        isOwner.hashCode +
        staffCount.hashCode +
        createdAt.hashCode;

  factory RoleResponseDto.fromJson(Map<String, dynamic> json) => _$RoleResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RoleResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

