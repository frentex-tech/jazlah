//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cook_option_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'replace_product_cooking_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReplaceProductCookingDto {
  /// Returns a new [ReplaceProductCookingDto] instance.
  ReplaceProductCookingDto({

    required  this.cookOptions,
  });

      /// Every cook option the product offers, at most 30, each dish once (VALIDATION_FAILED `isNotRepeated` on `cookOptions.<i>.dishId`); empty: none.
  @JsonKey(
    
    name: r'cookOptions',
    required: true,
    includeIfNull: false,
  )


  final List<CookOptionDto> cookOptions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReplaceProductCookingDto &&
      other.cookOptions == cookOptions;

    @override
    int get hashCode =>
        cookOptions.hashCode;

  factory ReplaceProductCookingDto.fromJson(Map<String, dynamic> json) => _$ReplaceProductCookingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReplaceProductCookingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

