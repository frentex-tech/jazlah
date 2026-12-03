//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cod_settlement_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CodSettlementResponseDto {
  /// Returns a new [CodSettlementResponseDto] instance.
  CodSettlementResponseDto({

    required  this.id,

    required  this.provider,

    required  this.reference,

    required  this.period,

    required  this.totalHalalas,

    required  this.status,

    required  this.settledAt,

    required  this.createdAt,

    required  this.shipmentIds,
  });

      /// Settlement ID.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Recorded delivery provider.
  @JsonKey(
    
    name: r'provider',
    required: true,
    includeIfNull: false,
  )


  final String provider;



      /// Provider settlement reference.
  @JsonKey(
    
    name: r'reference',
    required: true,
    includeIfNull: false,
  )


  final String reference;



      /// Period label.
  @JsonKey(
    
    name: r'period',
    required: true,
    includeIfNull: false,
  )


  final String period;



      /// Server-computed batch total in halalas.
          // minimum: 0
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// Pending reserves shipments; settled confirms receipt of cash.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CodSettlementResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final CodSettlementResponseDtoStatusEnum status;



      /// When cash receipt was confirmed.
  @JsonKey(
    
    name: r'settledAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? settledAt;



      /// Batch creation time.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// Shipments in this batch.
  @JsonKey(
    
    name: r'shipmentIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> shipmentIds;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CodSettlementResponseDto &&
      other.id == id &&
      other.provider == provider &&
      other.reference == reference &&
      other.period == period &&
      other.totalHalalas == totalHalalas &&
      other.status == status &&
      other.settledAt == settledAt &&
      other.createdAt == createdAt &&
      other.shipmentIds == shipmentIds;

    @override
    int get hashCode =>
        id.hashCode +
        provider.hashCode +
        reference.hashCode +
        period.hashCode +
        totalHalalas.hashCode +
        status.hashCode +
        (settledAt == null ? 0 : settledAt.hashCode) +
        createdAt.hashCode +
        shipmentIds.hashCode;

  factory CodSettlementResponseDto.fromJson(Map<String, dynamic> json) => _$CodSettlementResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CodSettlementResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Pending reserves shipments; settled confirms receipt of cash.
enum CodSettlementResponseDtoStatusEnum {
    /// Pending reserves shipments; settled confirms receipt of cash.
@JsonValue(r'pending')
pending(r'pending'),
    /// Pending reserves shipments; settled confirms receipt of cash.
@JsonValue(r'settled')
settled(r'settled'),
    /// Pending reserves shipments; settled confirms receipt of cash.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CodSettlementResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


