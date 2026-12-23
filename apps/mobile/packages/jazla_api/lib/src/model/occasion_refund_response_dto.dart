//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_refund_destination.dart';
import 'package:jazla_api/src/model/occasion_refund_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_refund_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionRefundResponseDto {
  /// Returns a new [OccasionRefundResponseDto] instance.
  OccasionRefundResponseDto({

    required  this.id,

    required  this.amountHalalas,

    required  this.destination,

    required  this.status,

    required  this.createdAt,
  });

      /// The refund (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// How much, halalas.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// `original`: back to the card; `wallet`: to the Jazlah wallet.
  @JsonKey(
    
    name: r'destination',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionRefundDestination.unknownDefaultOpenApi,
  )


  final OccasionRefundDestination destination;



      /// Where it is.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionRefundStatus.unknownDefaultOpenApi,
  )


  final OccasionRefundStatus status;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionRefundResponseDto &&
      other.id == id &&
      other.amountHalalas == amountHalalas &&
      other.destination == destination &&
      other.status == status &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        amountHalalas.hashCode +
        destination.hashCode +
        status.hashCode +
        createdAt.hashCode;

  factory OccasionRefundResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionRefundResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionRefundResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

