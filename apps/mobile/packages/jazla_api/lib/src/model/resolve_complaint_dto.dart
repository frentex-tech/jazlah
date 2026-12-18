//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'resolve_complaint_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ResolveComplaintDto {
  /// Returns a new [ResolveComplaintDto] instance.
  ResolveComplaintDto({

    required  this.refundHalalas,

     this.destination,

    required  this.replyToCustomer,

     this.note,
  });

      /// The refund, in halalas, 0 (none) to the order’s `refundableHalalas`; more: REFUND_EXCEEDS_PAID.
          // minimum: 0
          // maximum: 100000000
  @JsonKey(
    
    name: r'refundHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundHalalas;



      /// Where the refund goes: `card` (the card that paid; otherwise the wallet) or `wallet`. Required when `refundHalalas` is above 0.
  @JsonKey(
    
    name: r'destination',
    required: false,
    includeIfNull: false,
  unknownEnumValue: ResolveComplaintDtoDestinationEnum.unknownDefaultOpenApi,
  )


  final ResolveComplaintDtoDestinationEnum? destination;



      /// The answer the customer sees (and is notified of), 3 to 1000 characters; trimmed.
  @JsonKey(
    
    name: r'replyToCustomer',
    required: true,
    includeIfNull: false,
  )


  final String replyToCustomer;



      /// An internal note, 1 to 1000 characters; trimmed.
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ResolveComplaintDto &&
      other.refundHalalas == refundHalalas &&
      other.destination == destination &&
      other.replyToCustomer == replyToCustomer &&
      other.note == note;

    @override
    int get hashCode =>
        refundHalalas.hashCode +
        destination.hashCode +
        replyToCustomer.hashCode +
        note.hashCode;

  factory ResolveComplaintDto.fromJson(Map<String, dynamic> json) => _$ResolveComplaintDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ResolveComplaintDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where the refund goes: `card` (the card that paid; otherwise the wallet) or `wallet`. Required when `refundHalalas` is above 0.
enum ResolveComplaintDtoDestinationEnum {
    /// Where the refund goes: `card` (the card that paid; otherwise the wallet) or `wallet`. Required when `refundHalalas` is above 0.
@JsonValue(r'card')
card(r'card'),
    /// Where the refund goes: `card` (the card that paid; otherwise the wallet) or `wallet`. Required when `refundHalalas` is above 0.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the refund goes: `card` (the card that paid; otherwise the wallet) or `wallet`. Required when `refundHalalas` is above 0.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ResolveComplaintDtoDestinationEnum(this.value);

final String value;

@override
String toString() => value;
}


