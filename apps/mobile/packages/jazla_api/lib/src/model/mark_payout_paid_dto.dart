//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'mark_payout_paid_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MarkPayoutPaidDto {
  /// Returns a new [MarkPayoutPaidDto] instance.
  MarkPayoutPaidDto({

    required  this.transferRef,

    required  this.paidAt,
  });

      /// The bank’s transfer reference, 3 to 100 characters; trimmed.
  @JsonKey(
    
    name: r'transferRef',
    required: true,
    includeIfNull: false,
  )


  final String transferRef;



      /// When the transfer was made (UTC); not in the future.
  @JsonKey(
    
    name: r'paidAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime paidAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is MarkPayoutPaidDto &&
      other.transferRef == transferRef &&
      other.paidAt == paidAt;

    @override
    int get hashCode =>
        transferRef.hashCode +
        paidAt.hashCode;

  factory MarkPayoutPaidDto.fromJson(Map<String, dynamic> json) => _$MarkPayoutPaidDtoFromJson(json);

  Map<String, dynamic> toJson() => _$MarkPayoutPaidDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

