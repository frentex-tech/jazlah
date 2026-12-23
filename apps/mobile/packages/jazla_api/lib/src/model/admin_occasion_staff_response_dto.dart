//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_occasion_staff_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOccasionStaffResponseDto {
  /// Returns a new [AdminOccasionStaffResponseDto] instance.
  AdminOccasionStaffResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The admin (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their staff name, else their mobile; null when neither is known.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminOccasionStaffResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode);

  factory AdminOccasionStaffResponseDto.fromJson(Map<String, dynamic> json) => _$AdminOccasionStaffResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOccasionStaffResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

