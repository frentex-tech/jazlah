// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ledger_entry_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LedgerEntryPageResponseDto _$LedgerEntryPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LedgerEntryPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = LedgerEntryPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => LedgerEntryResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$LedgerEntryPageResponseDtoToJson(
  LedgerEntryPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
