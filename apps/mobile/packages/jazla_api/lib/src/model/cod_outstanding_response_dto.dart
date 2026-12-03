//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cod_outstanding_item_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cod_outstanding_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CodOutstandingResponseDto {
  /// Returns a new [CodOutstandingResponseDto] instance.
  CodOutstandingResponseDto({

    required  this.totalHalalas,

    required  this.items,
  });

      /// All delivered COD cash not yet settled, including pending batches; integer halalas.
          // minimum: 0
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// Reconciliation report rows from the same snapshot as the total.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<CodOutstandingItemResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CodOutstandingResponseDto &&
      other.totalHalalas == totalHalalas &&
      other.items == items;

    @override
    int get hashCode =>
        totalHalalas.hashCode +
        items.hashCode;

  factory CodOutstandingResponseDto.fromJson(Map<String, dynamic> json) => _$CodOutstandingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CodOutstandingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

