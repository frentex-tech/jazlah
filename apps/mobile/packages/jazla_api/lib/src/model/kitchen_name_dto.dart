//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_name_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenNameDto {
  /// Returns a new [KitchenNameDto] instance.
  KitchenNameDto({

    required  this.ar,

    required  this.en,
  });

      /// The name in Arabic, 2 to 80 characters; trimmed. Taken by another kitchen: KITCHEN_NAME_TAKEN with `details.field` `ar`.
  @JsonKey(
    
    name: r'ar',
    required: true,
    includeIfNull: false,
  )


  final String ar;



      /// The name in English, 2 to 80 characters; trimmed. Taken by another kitchen, in any case: KITCHEN_NAME_TAKEN with `details.field` `en`.
  @JsonKey(
    
    name: r'en',
    required: true,
    includeIfNull: false,
  )


  final String en;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenNameDto &&
      other.ar == ar &&
      other.en == en;

    @override
    int get hashCode =>
        ar.hashCode +
        en.hashCode;

  factory KitchenNameDto.fromJson(Map<String, dynamic> json) => _$KitchenNameDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenNameDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

