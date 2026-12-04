//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/shipment_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'shipment_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ShipmentPageResponseDto {
  /// Returns a new [ShipmentPageResponseDto] instance.
  ShipmentPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// One page of shipments.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<ShipmentResponseDto> items;



      /// Next opaque cursor; null at the end.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ShipmentPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory ShipmentPageResponseDto.fromJson(Map<String, dynamic> json) => _$ShipmentPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ShipmentPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

