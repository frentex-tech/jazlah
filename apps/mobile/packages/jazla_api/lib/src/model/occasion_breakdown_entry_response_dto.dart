//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/occasion_breakdown_kind.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_breakdown_entry_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionBreakdownEntryResponseDto {
  /// Returns a new [OccasionBreakdownEntryResponseDto] instance.
  OccasionBreakdownEntryResponseDto({

    required  this.kind,

    required  this.label,

    required  this.amountHalalas,
  });

      /// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionBreakdownKind.unknownDefaultOpenApi,
  )


  final OccasionBreakdownKind kind;



      /// What the row shows, e.g. «2 × خروف نعيمي» or «التوصيل».
  @JsonKey(
    
    name: r'label',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto label;



      /// Its amount, halalas, VAT included.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionBreakdownEntryResponseDto &&
      other.kind == kind &&
      other.label == label &&
      other.amountHalalas == amountHalalas;

    @override
    int get hashCode =>
        kind.hashCode +
        label.hashCode +
        amountHalalas.hashCode;

  factory OccasionBreakdownEntryResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionBreakdownEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionBreakdownEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

