//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cod_report_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CodReportResponseDto {
  /// Returns a new [CodReportResponseDto] instance.
  CodReportResponseDto({

    required  this.shipments,

    required  this.collectedHalalas,

    required  this.settledHalalas,

    required  this.pendingHalalas,
  });

      /// Cash-on-delivery shipments collected in the range.
  @JsonKey(
    
    name: r'shipments',
    required: true,
    includeIfNull: false,
  )


  final int shipments;



      /// Cash collected by couriers in the range.
  @JsonKey(
    
    name: r'collectedHalalas',
    required: true,
    includeIfNull: false,
  )


  final int collectedHalalas;



      /// The part of it in a settled COD settlement.
  @JsonKey(
    
    name: r'settledHalalas',
    required: true,
    includeIfNull: false,
  )


  final int settledHalalas;



      /// The part not settled yet (collected minus settled).
  @JsonKey(
    
    name: r'pendingHalalas',
    required: true,
    includeIfNull: false,
  )


  final int pendingHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CodReportResponseDto &&
      other.shipments == shipments &&
      other.collectedHalalas == collectedHalalas &&
      other.settledHalalas == settledHalalas &&
      other.pendingHalalas == pendingHalalas;

    @override
    int get hashCode =>
        shipments.hashCode +
        collectedHalalas.hashCode +
        settledHalalas.hashCode +
        pendingHalalas.hashCode;

  factory CodReportResponseDto.fromJson(Map<String, dynamic> json) => _$CodReportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CodReportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

