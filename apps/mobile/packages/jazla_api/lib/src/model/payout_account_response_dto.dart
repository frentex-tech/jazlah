//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'payout_account_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PayoutAccountResponseDto {
  /// Returns a new [PayoutAccountResponseDto] instance.
  PayoutAccountResponseDto({

    required  this.accountName,

    required  this.ibanLast4,
  });

      /// The name on the account.
  @JsonKey(
    
    name: r'accountName',
    required: true,
    includeIfNull: false,
  )


  final String accountName;



      /// The IBAN’s last four digits; the IBAN is never sent.
  @JsonKey(
    
    name: r'ibanLast4',
    required: true,
    includeIfNull: false,
  )


  final String ibanLast4;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PayoutAccountResponseDto &&
      other.accountName == accountName &&
      other.ibanLast4 == ibanLast4;

    @override
    int get hashCode =>
        accountName.hashCode +
        ibanLast4.hashCode;

  factory PayoutAccountResponseDto.fromJson(Map<String, dynamic> json) => _$PayoutAccountResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PayoutAccountResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

