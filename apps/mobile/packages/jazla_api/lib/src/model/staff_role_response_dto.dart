//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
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





    @override
    bool operator ==(Object other) => identical(this, other) || other is StaffRoleResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory StaffRoleResponseDto.fromJson(Map<String, dynamic> json) => _$StaffRoleResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StaffRoleResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

