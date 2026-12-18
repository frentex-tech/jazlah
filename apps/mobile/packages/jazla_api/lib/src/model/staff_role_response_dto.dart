//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'staff_role_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StaffRoleResponseDto {
  /// Returns a new [StaffRoleResponseDto] instance.
  StaffRoleResponseDto({

    required  this.id,

    required  this.name,

    required  this.isOwner,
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



      /// The owner role.
  @JsonKey(
    
    name: r'isOwner',
    required: true,
    includeIfNull: false,
  )


  final bool isOwner;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StaffRoleResponseDto &&
      other.id == id &&
      other.name == name &&
      other.isOwner == isOwner;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        isOwner.hashCode;

  factory StaffRoleResponseDto.fromJson(Map<String, dynamic> json) => _$StaffRoleResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StaffRoleResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

