// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mark_payout_paid_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MarkPayoutPaidDto _$MarkPayoutPaidDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MarkPayoutPaidDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['transferRef', 'paidAt']);
      final val = MarkPayoutPaidDto(
        transferRef: $checkedConvert('transferRef', (v) => v as String),
        paidAt: $checkedConvert('paidAt', (v) => DateTime.parse(v as String)),
      );
      return val;
    });

Map<String, dynamic> _$MarkPayoutPaidDtoToJson(MarkPayoutPaidDto instance) =>
    <String, dynamic>{
      'transferRef': instance.transferRef,
      'paidAt': instance.paidAt.toIso8601String(),
    };
