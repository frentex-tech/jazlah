// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'payout_account_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayoutAccountResponseDto _$PayoutAccountResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PayoutAccountResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['accountName', 'ibanLast4']);
  final val = PayoutAccountResponseDto(
    accountName: $checkedConvert('accountName', (v) => v as String),
    ibanLast4: $checkedConvert('ibanLast4', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$PayoutAccountResponseDtoToJson(
  PayoutAccountResponseDto instance,
) => <String, dynamic>{
  'accountName': instance.accountName,
  'ibanLast4': instance.ibanLast4,
};
