//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_cod_settlement_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateCodSettlementDto {
  /// Returns a new [CreateCodSettlementDto] instance.
  CreateCodSettlementDto({

    required  this.provider,

    required  this.reference,

    required  this.period,

    required  this.shipmentIds,
  });

      /// One recorded delivery provider for this batch.
  @JsonKey(
    
    name: r'provider',
    required: true,
    includeIfNull: false,
  )


  final String provider;



      /// Unique provider settlement reference.
  @JsonKey(
    
    name: r'reference',
    required: true,
    includeIfNull: false,
  )


  final String reference;



      /// Provider period label (free text, e.g. 2026-12).
  @JsonKey(
    
    name: r'period',
    required: true,
    includeIfNull: false,
  )


  final String period;



      /// Delivered COD shipments not reserved by another batch. Totals are computed by the server.
  @JsonKey(
    
    name: r'shipmentIds',
    required: true,
    includeIfNull: false,
  )


  final Set<String> shipmentIds;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateCodSettlementDto &&
      other.provider == provider &&
      other.reference == reference &&
      other.period == period &&
      other.shipmentIds == shipmentIds;

    @override
    int get hashCode =>
        provider.hashCode +
        reference.hashCode +
        period.hashCode +
        shipmentIds.hashCode;

  factory CreateCodSettlementDto.fromJson(Map<String, dynamic> json) => _$CreateCodSettlementDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateCodSettlementDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

