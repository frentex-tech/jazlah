//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_line_size_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionLineSizeResponseDto {
  /// Returns a new [OccasionLineSizeResponseDto] instance.
  OccasionLineSizeResponseDto({

    required  this.id,

    required  this.approxWeightGrams,

    required  this.tag,
  });

      /// The size (`sizes[].id` of the product).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its approximate weight in grams.
  @JsonKey(
    
    name: r'approxWeightGrams',
    required: true,
    includeIfNull: false,
  )


  final int approxWeightGrams;



      /// Its tag, e.g. «وسط»; null when it has none.
  @JsonKey(
    
    name: r'tag',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? tag;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionLineSizeResponseDto &&
      other.id == id &&
      other.approxWeightGrams == approxWeightGrams &&
      other.tag == tag;

    @override
    int get hashCode =>
        id.hashCode +
        approxWeightGrams.hashCode +
        (tag == null ? 0 : tag.hashCode);

  factory OccasionLineSizeResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionLineSizeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionLineSizeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

