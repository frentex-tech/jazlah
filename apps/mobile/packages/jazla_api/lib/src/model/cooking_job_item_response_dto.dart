//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cooking_named_ref_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cooking_job_item_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobItemResponseDto {
  /// Returns a new [CookingJobItemResponseDto] instance.
  CookingJobItemResponseDto({

    required  this.dish,

    required  this.quantity,

    required  this.servings,

    required  this.notes,
  });

      /// The dish to cook, its name as ordered.
  @JsonKey(
    
    name: r'dish',
    required: true,
    includeIfNull: false,
  )


  final CookingNamedRefResponseDto dish;



      /// How many of the dish.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// How many people it serves: the dish’s servings × quantity.
  @JsonKey(
    
    name: r'servings',
    required: true,
    includeIfNull: false,
  )


  final int servings;



      /// The customer’s note on the line; null for none.
  @JsonKey(
    
    name: r'notes',
    required: true,
    includeIfNull: true,
  )


  final String? notes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobItemResponseDto &&
      other.dish == dish &&
      other.quantity == quantity &&
      other.servings == servings &&
      other.notes == notes;

    @override
    int get hashCode =>
        dish.hashCode +
        quantity.hashCode +
        servings.hashCode +
        (notes == null ? 0 : notes.hashCode);

  factory CookingJobItemResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobItemResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobItemResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

