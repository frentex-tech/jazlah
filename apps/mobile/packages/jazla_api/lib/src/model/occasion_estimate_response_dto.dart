//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_breakdown_entry_response_dto.dart';
import 'package:jazla_api/src/model/occasion_estimate_review_reason.dart';
import 'package:jazla_api/src/model/occasion_line_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_estimate_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionEstimateResponseDto {
  /// Returns a new [OccasionEstimateResponseDto] instance.
  OccasionEstimateResponseDto({

    required  this.lines,

    required  this.breakdown,

    required  this.totalHalalas,

    required  this.vatHalalas,

    required  this.depositPct,

    required  this.depositHalalas,

    required  this.balanceHalalas,

    required  this.needsQuote,

    required  this.reviewReason,
  });

      /// The lines priced, each with `id` null, the defaults filled in.
  @JsonKey(
    
    name: r'lines',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionLineResponseDto> lines;



      /// The price breakdown («ملخص السعر»).
  @JsonKey(
    
    name: r'breakdown',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionBreakdownEntryResponseDto> breakdown;



      /// The estimate, halalas, VAT included: the lines + delivery.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// The VAT inside it (15/115, half up); informational.
  @JsonKey(
    
    name: r'vatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int vatHalalas;



      /// The deposit’s share now, percent.
  @JsonKey(
    
    name: r'depositPct',
    required: true,
    includeIfNull: false,
  )


  final int depositPct;



      /// The deposit at this estimate, halalas.
  @JsonKey(
    
    name: r'depositHalalas',
    required: true,
    includeIfNull: false,
  )


  final int depositHalalas;



      /// The balance at this estimate, halalas.
  @JsonKey(
    
    name: r'balanceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int balanceHalalas;



      /// Whether sending it waits for an admin quote («سيتم مراجعة طلبك وتسعيره») instead of being quoted at once.
  @JsonKey(
    
    name: r'needsQuote',
    required: true,
    includeIfNull: false,
  )


  final bool needsQuote;



      /// Why it would wait: `carcasses` or `amount` (notes are not part of an estimate); null when it would not.
  @JsonKey(
    
    name: r'reviewReason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionEstimateReviewReason.unknownDefaultOpenApi,
  )


  final OccasionEstimateReviewReason? reviewReason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionEstimateResponseDto &&
      other.lines == lines &&
      other.breakdown == breakdown &&
      other.totalHalalas == totalHalalas &&
      other.vatHalalas == vatHalalas &&
      other.depositPct == depositPct &&
      other.depositHalalas == depositHalalas &&
      other.balanceHalalas == balanceHalalas &&
      other.needsQuote == needsQuote &&
      other.reviewReason == reviewReason;

    @override
    int get hashCode =>
        lines.hashCode +
        breakdown.hashCode +
        totalHalalas.hashCode +
        vatHalalas.hashCode +
        depositPct.hashCode +
        depositHalalas.hashCode +
        balanceHalalas.hashCode +
        needsQuote.hashCode +
        (reviewReason == null ? 0 : reviewReason.hashCode);

  factory OccasionEstimateResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionEstimateResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionEstimateResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

