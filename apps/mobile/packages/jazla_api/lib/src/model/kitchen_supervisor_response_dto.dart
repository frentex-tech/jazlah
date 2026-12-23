//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_supervisor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenSupervisorResponseDto {
  /// Returns a new [KitchenSupervisorResponseDto] instance.
  KitchenSupervisorResponseDto({

    required  this.name,
  });

      /// Their name, as the admin gave it.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenSupervisorResponseDto &&
      other.name == name;

    @override
    int get hashCode =>
        name.hashCode;

  factory KitchenSupervisorResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenSupervisorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenSupervisorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

