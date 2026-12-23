//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_refund_to.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cancel_occasion_request_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CancelOccasionRequestDto {
  /// Returns a new [CancelOccasionRequestDto] instance.
  CancelOccasionRequestDto({

     this.reason,

     this.refundTo,
  });

      /// Why, 1 to 500 characters; trimmed; optional.
  @JsonKey(
    
    name: r'reason',
    required: false,
    includeIfNull: false,
  )


  final String? reason;



      /// Where a refund goes once something is paid (#122): `card` (default; any rest to the wallet) or `wallet`. Nothing is refunded before a payment.
  @JsonKey(
    
    name: r'refundTo',
    required: false,
    includeIfNull: false,
  unknownEnumValue: OccasionRefundTo.unknownDefaultOpenApi,
  )


  final OccasionRefundTo? refundTo;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CancelOccasionRequestDto &&
      other.reason == reason &&
      other.refundTo == refundTo;

    @override
    int get hashCode =>
        reason.hashCode +
        refundTo.hashCode;

  factory CancelOccasionRequestDto.fromJson(Map<String, dynamic> json) => _$CancelOccasionRequestDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CancelOccasionRequestDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

