// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_seller_application_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedSellerApplicationResponseDto _$FeedSellerApplicationResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedSellerApplicationResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'businessName',
      'crNumber',
      'city',
      'types',
      'documentMediaId',
      'notes',
      'status',
      'rejectionReasonCode',
      'rejectionNote',
      'createdAt',
      'decidedAt',
    ],
  );
  final val = FeedSellerApplicationResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    businessName: $checkedConvert('businessName', (v) => v as String),
    crNumber: $checkedConvert('crNumber', (v) => v as String?),
    city: $checkedConvert('city', (v) => v as String),
    types: $checkedConvert(
      'types',
      (v) => (v as List<dynamic>)
          .map(
            (e) => FeedTypeRefResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    documentMediaId: $checkedConvert('documentMediaId', (v) => v as String?),
    notes: $checkedConvert('notes', (v) => v as String?),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$FeedSellerApplicationResponseDtoStatusEnumEnumMap,
        v,
        unknownValue:
            FeedSellerApplicationResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    rejectionReasonCode: $checkedConvert(
      'rejectionReasonCode',
      (v) => $enumDecodeNullable(
        _$FeedSellerApplicationResponseDtoRejectionReasonCodeEnumEnumMap,
        v,
        unknownValue: FeedSellerApplicationResponseDtoRejectionReasonCodeEnum
            .unknownDefaultOpenApi,
      ),
    ),
    rejectionNote: $checkedConvert('rejectionNote', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    decidedAt: $checkedConvert(
      'decidedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$FeedSellerApplicationResponseDtoToJson(
  FeedSellerApplicationResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'businessName': instance.businessName,
  'crNumber': instance.crNumber,
  'city': instance.city,
  'types': instance.types.map((e) => e.toJson()).toList(),
  'documentMediaId': instance.documentMediaId,
  'notes': instance.notes,
  'status':
      _$FeedSellerApplicationResponseDtoStatusEnumEnumMap[instance.status]!,
  'rejectionReasonCode':
      _$FeedSellerApplicationResponseDtoRejectionReasonCodeEnumEnumMap[instance
          .rejectionReasonCode],
  'rejectionNote': instance.rejectionNote,
  'createdAt': instance.createdAt.toIso8601String(),
  'decidedAt': instance.decidedAt?.toIso8601String(),
};

const _$FeedSellerApplicationResponseDtoStatusEnumEnumMap = {
  FeedSellerApplicationResponseDtoStatusEnum.pending: 'pending',
  FeedSellerApplicationResponseDtoStatusEnum.approved: 'approved',
  FeedSellerApplicationResponseDtoStatusEnum.rejected: 'rejected',
  FeedSellerApplicationResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedSellerApplicationResponseDtoRejectionReasonCodeEnumEnumMap = {
  FeedSellerApplicationResponseDtoRejectionReasonCodeEnum.incompleteInfo:
      'incomplete_info',
  FeedSellerApplicationResponseDtoRejectionReasonCodeEnum.invalidRegistration:
      'invalid_registration',
  FeedSellerApplicationResponseDtoRejectionReasonCodeEnum.notFeedBusiness:
      'not_feed_business',
  FeedSellerApplicationResponseDtoRejectionReasonCodeEnum.other: 'other',
  FeedSellerApplicationResponseDtoRejectionReasonCodeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
