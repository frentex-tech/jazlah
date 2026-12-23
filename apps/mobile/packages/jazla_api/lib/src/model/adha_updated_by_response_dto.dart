//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adha_updated_by_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaUpdatedByResponseDto {
  /// Returns a new [AdhaUpdatedByResponseDto] instance.
  AdhaUpdatedByResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The admin’s user id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their staff name, else their phone number.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaUpdatedByResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory AdhaUpdatedByResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaUpdatedByResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaUpdatedByResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

