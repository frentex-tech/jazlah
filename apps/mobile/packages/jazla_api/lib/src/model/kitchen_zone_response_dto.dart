//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_zone_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenZoneResponseDto {
  /// Returns a new [KitchenZoneResponseDto] instance.
  KitchenZoneResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The coverage zone (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The zone name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenZoneResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory KitchenZoneResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenZoneResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenZoneResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

