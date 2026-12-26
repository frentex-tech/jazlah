// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_action_entry_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportActionEntryResponseDto _$ReportActionEntryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReportActionEntryResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['action', 'note', 'at', 'by']);
  final val = ReportActionEntryResponseDto(
    action: $checkedConvert(
      'action',
      (v) => $enumDecode(
        _$FeedReportActionEntryEnumMap,
        v,
        unknownValue: FeedReportActionEntry.unknownDefaultOpenApi,
      ),
    ),
    note: $checkedConvert('note', (v) => v as String?),
    at: $checkedConvert('at', (v) => DateTime.parse(v as String)),
    by: $checkedConvert(
      'by',
      (v) => v == null
          ? null
          : ModerationUserResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReportActionEntryResponseDtoToJson(
  ReportActionEntryResponseDto instance,
) => <String, dynamic>{
  'action': _$FeedReportActionEntryEnumMap[instance.action]!,
  'note': instance.note,
  'at': instance.at.toIso8601String(),
  'by': instance.by?.toJson(),
};

const _$FeedReportActionEntryEnumMap = {
  FeedReportActionEntry.removeContent: 'remove_content',
  FeedReportActionEntry.warn: 'warn',
  FeedReportActionEntry.ban: 'ban',
  FeedReportActionEntry.close: 'close',
  FeedReportActionEntry.dismiss: 'dismiss',
  FeedReportActionEntry.closedByCascade: 'closed_by_cascade',
  FeedReportActionEntry.unknownDefaultOpenApi: 'unknown_default_open_api',
};
