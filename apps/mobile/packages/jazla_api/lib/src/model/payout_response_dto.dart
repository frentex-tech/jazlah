//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/payout_actor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'payout_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PayoutResponseDto {
  /// Returns a new [PayoutResponseDto] instance.
  PayoutResponseDto({

    required  this.id,

    required  this.number,

    required  this.vendorId,

    required  this.vendorName,

    required  this.ibanLast4,

    required  this.amountHalalas,

    required  this.status,

    required  this.periodStart,

    required  this.periodEnd,

    required  this.scheduledFor,

    required  this.transferRef,

    required  this.paidAt,

    required  this.paidBy,

    required  this.createdAt,
  });

      /// The payout.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its number, as shown.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// The store.
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// The store’s name.
  @JsonKey(
    
    name: r'vendorName',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto vendorName;



      /// The last four digits of the IBAN it goes to; null when the store has none.
  @JsonKey(
    
    name: r'ibanLast4',
    required: true,
    includeIfNull: true,
  )


  final String? ibanLast4;



      /// The amount in halalas.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// `scheduled`: to transfer; `paid`: transferred; `on_hold`: the store is suspended.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PayoutResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final PayoutResponseDtoStatusEnum status;



      /// The first Riyadh day of the week it settles.
  @JsonKey(
    
    name: r'periodStart',
    required: true,
    includeIfNull: false,
  )


  final DateTime periodStart;



      /// The last Riyadh day of that week, included.
  @JsonKey(
    
    name: r'periodEnd',
    required: true,
    includeIfNull: false,
  )


  final DateTime periodEnd;



      /// The Riyadh day it is due (the payout day).
  @JsonKey(
    
    name: r'scheduledFor',
    required: true,
    includeIfNull: false,
  )


  final DateTime scheduledFor;



      /// The bank transfer reference; null until paid.
  @JsonKey(
    
    name: r'transferRef',
    required: true,
    includeIfNull: true,
  )


  final String? transferRef;



      /// When it was transferred (UTC); null until paid.
  @JsonKey(
    
    name: r'paidAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? paidAt;



      /// Who marked it paid; null until paid.
  @JsonKey(
    
    name: r'paidBy',
    required: true,
    includeIfNull: true,
  )


  final PayoutActorResponseDto? paidBy;



      /// When it was created (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PayoutResponseDto &&
      other.id == id &&
      other.number == number &&
      other.vendorId == vendorId &&
      other.vendorName == vendorName &&
      other.ibanLast4 == ibanLast4 &&
      other.amountHalalas == amountHalalas &&
      other.status == status &&
      other.periodStart == periodStart &&
      other.periodEnd == periodEnd &&
      other.scheduledFor == scheduledFor &&
      other.transferRef == transferRef &&
      other.paidAt == paidAt &&
      other.paidBy == paidBy &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        vendorId.hashCode +
        vendorName.hashCode +
        (ibanLast4 == null ? 0 : ibanLast4.hashCode) +
        amountHalalas.hashCode +
        status.hashCode +
        periodStart.hashCode +
        periodEnd.hashCode +
        scheduledFor.hashCode +
        (transferRef == null ? 0 : transferRef.hashCode) +
        (paidAt == null ? 0 : paidAt.hashCode) +
        (paidBy == null ? 0 : paidBy.hashCode) +
        createdAt.hashCode;

  factory PayoutResponseDto.fromJson(Map<String, dynamic> json) => _$PayoutResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PayoutResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `scheduled`: to transfer; `paid`: transferred; `on_hold`: the store is suspended.
enum PayoutResponseDtoStatusEnum {
    /// `scheduled`: to transfer; `paid`: transferred; `on_hold`: the store is suspended.
@JsonValue(r'scheduled')
scheduled(r'scheduled'),
    /// `scheduled`: to transfer; `paid`: transferred; `on_hold`: the store is suspended.
@JsonValue(r'paid')
paid(r'paid'),
    /// `scheduled`: to transfer; `paid`: transferred; `on_hold`: the store is suspended.
@JsonValue(r'on_hold')
onHold(r'on_hold'),
    /// `scheduled`: to transfer; `paid`: transferred; `on_hold`: the store is suspended.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PayoutResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


