// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_export_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderExportResponseDto _$OrderExportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OrderExportResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['fileName', 'content']);
  final val = OrderExportResponseDto(
    fileName: $checkedConvert('fileName', (v) => v as String),
    content: $checkedConvert('content', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$OrderExportResponseDtoToJson(
  OrderExportResponseDto instance,
) => <String, dynamic>{
  'fileName': instance.fileName,
  'content': instance.content,
};
