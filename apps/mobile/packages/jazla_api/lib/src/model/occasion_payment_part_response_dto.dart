//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_payment_part_kind.dart';
import 'package:jazla_api/src/model/occasion_payment_method.dart';
import 'package:jazla_api/src/model/occasion_payment_part_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_payment_part_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionPaymentPartResponseDto {
  /// Returns a new [OccasionPaymentPartResponseDto] instance.
  OccasionPaymentPartResponseDto({

    required  this.part_,

    required  this.status,

    required  this.amountHalalas,

    required  this.refundedHalalas,

    required  this.method,

    required  this.paidAt,

    required  this.opensAt,
  });

      /// `deposit` and `balance`, or `full` once paid in one go.
  @JsonKey(
    
    name: r'part',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionPaymentPartKind.unknownDefaultOpenApi,
  )


  final OccasionPaymentPartKind part_;



      /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionPaymentPartStatus.unknownDefaultOpenApi,
  )


  final OccasionPaymentPartStatus status;



      /// Its amount, halalas, VAT included.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// How much of it was refunded, halalas (a partial refund).
  @JsonKey(
    
    name: r'refundedHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundedHalalas;



      /// How it was paid, or `cod`; null until then.
  @JsonKey(
    
    name: r'method',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionPaymentMethod.unknownDefaultOpenApi,
  )


  final OccasionPaymentMethod? method;



      /// When it was paid (UTC); null until then.
  @JsonKey(
    
    name: r'paidAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? paidAt;



      /// When the balance can first be paid (UTC); null for the deposit and before it is paid.
  @JsonKey(
    
    name: r'opensAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? opensAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionPaymentPartResponseDto &&
      other.part_ == part_ &&
      other.status == status &&
      other.amountHalalas == amountHalalas &&
      other.refundedHalalas == refundedHalalas &&
      other.method == method &&
      other.paidAt == paidAt &&
      other.opensAt == opensAt;

    @override
    int get hashCode =>
        part_.hashCode +
        status.hashCode +
        amountHalalas.hashCode +
        refundedHalalas.hashCode +
        (method == null ? 0 : method.hashCode) +
        (paidAt == null ? 0 : paidAt.hashCode) +
        (opensAt == null ? 0 : opensAt.hashCode);

  factory OccasionPaymentPartResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionPaymentPartResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionPaymentPartResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

