//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'store_product_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoreProductCountsResponseDto {
  /// Returns a new [StoreProductCountsResponseDto] instance.
  StoreProductCountsResponseDto({

    required  this.total,

    required  this.published,
  });

      /// All products, including drafts.
  @JsonKey(
    
    name: r'total',
    required: true,
    includeIfNull: false,
  )


  final num total;



      /// Published products visible on the public product page.
  @JsonKey(
    
    name: r'published',
    required: true,
    includeIfNull: false,
  )


  final num published;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoreProductCountsResponseDto &&
      other.total == total &&
      other.published == published;

    @override
    int get hashCode =>
        total.hashCode +
        published.hashCode;

  factory StoreProductCountsResponseDto.fromJson(Map<String, dynamic> json) => _$StoreProductCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoreProductCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

