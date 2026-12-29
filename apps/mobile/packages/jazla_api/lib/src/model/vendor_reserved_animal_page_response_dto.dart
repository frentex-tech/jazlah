//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/vendor_reserved_animal_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_reserved_animal_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorReservedAnimalPageResponseDto {
  /// Returns a new [VendorReservedAnimalPageResponseDto] instance.
  VendorReservedAnimalPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The animals on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<VendorReservedAnimalResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorReservedAnimalPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory VendorReservedAnimalPageResponseDto.fromJson(Map<String, dynamic> json) => _$VendorReservedAnimalPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorReservedAnimalPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

