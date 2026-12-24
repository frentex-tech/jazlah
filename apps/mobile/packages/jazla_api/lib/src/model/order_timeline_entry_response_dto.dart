//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/order_timeline_kind.dart';
import 'package:jazla_api/src/model/payment_occasion_part.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_timeline_entry_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderTimelineEntryResponseDto {
  /// Returns a new [OrderTimelineEntryResponseDto] instance.
  OrderTimelineEntryResponseDto({

    required  this.at,

    required  this.kind,

    required  this.labelAr,

    required  this.labelEn,

    required  this.amountHalalas,

    required  this.actorName,

     this.occasionPart,
  });

      /// When it happened (UTC).
  @JsonKey(
    
    name: r'at',
    required: true,
    includeIfNull: false,
  )


  final DateTime at;



      /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OrderTimelineKind.unknownDefaultOpenApi,
  )


  final OrderTimelineKind kind;



      /// What to show, in Arabic.
  @JsonKey(
    
    name: r'labelAr',
    required: true,
    includeIfNull: false,
  )


  final String labelAr;



      /// What to show, in English.
  @JsonKey(
    
    name: r'labelEn',
    required: true,
    includeIfNull: false,
  )


  final String labelEn;



      /// Payments, wallet moves and refunds: the amount in halalas; null for the other kinds.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? amountHalalas;



      /// Who did it, when known: a staff member’s name (or phone, for an admin without a staff profile), the customer, or the store; the admin who made a refund; null for the system, payments and wallet moves.
  @JsonKey(
    
    name: r'actorName',
    required: true,
    includeIfNull: true,
  )


  final String? actorName;



      /// A payment line of an occasion order: the part it paid (`deposit`, `balance`, `full`; each captured payment is its own line). Null for every other line.
  @JsonKey(
    
    name: r'occasionPart',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PaymentOccasionPart.unknownDefaultOpenApi,
  )


  final PaymentOccasionPart? occasionPart;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderTimelineEntryResponseDto &&
      other.at == at &&
      other.kind == kind &&
      other.labelAr == labelAr &&
      other.labelEn == labelEn &&
      other.amountHalalas == amountHalalas &&
      other.actorName == actorName &&
      other.occasionPart == occasionPart;

    @override
    int get hashCode =>
        at.hashCode +
        kind.hashCode +
        labelAr.hashCode +
        labelEn.hashCode +
        (amountHalalas == null ? 0 : amountHalalas.hashCode) +
        (actorName == null ? 0 : actorName.hashCode) +
        (occasionPart == null ? 0 : occasionPart.hashCode);

  factory OrderTimelineEntryResponseDto.fromJson(Map<String, dynamic> json) => _$OrderTimelineEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderTimelineEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

