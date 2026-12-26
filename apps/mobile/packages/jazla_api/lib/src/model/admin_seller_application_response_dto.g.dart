// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_seller_application_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminSellerApplicationResponseDto _$AdminSellerApplicationResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminSellerApplicationResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'status',
      'applicant',
      'businessName',
      'crNumber',
      'city',
      'types',
      'notes',
      'document',
      'createdAt',
      'decidedAt',
      'decidedBy',
      'rejectionReasonCode',
      'rejectionNote',
      'allowedActions',
    ],
  );
  final val = AdminSellerApplicationResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$FeedSellerApplicationStatusEnumMap,
        v,
        unknownValue: FeedSellerApplicationStatus.unknownDefaultOpenApi,
      ),
    ),
    applicant: $checkedConvert(
      'applicant',
      (v) => SellerApplicantResponseDto.fromJson(v as Map<String, dynamic>),
    ),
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
    notes: $checkedConvert('notes', (v) => v as String?),
    document: $checkedConvert(
      'document',
      (v) => v == null
          ? null
          : SignedFileResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    decidedAt: $checkedConvert(
      'decidedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    decidedBy: $checkedConvert(
      'decidedBy',
      (v) => v == null
          ? null
          : ModerationUserResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    rejectionReasonCode: $checkedConvert(
      'rejectionReasonCode',
      (v) => $enumDecodeNullable(
        _$AdminSellerApplicationResponseDtoRejectionReasonCodeEnumEnumMap,
        v,
        unknownValue: AdminSellerApplicationResponseDtoRejectionReasonCodeEnum
            .unknownDefaultOpenApi,
      ),
    ),
    rejectionNote: $checkedConvert('rejectionNote', (v) => v as String?),
    allowedActions: $checkedConvert(
      'allowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$FeedSellerApplicationActionEnumMap, e))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminSellerApplicationResponseDtoToJson(
  AdminSellerApplicationResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'status': _$FeedSellerApplicationStatusEnumMap[instance.status]!,
  'applicant': instance.applicant.toJson(),
  'businessName': instance.businessName,
  'crNumber': instance.crNumber,
  'city': instance.city,
  'types': instance.types.map((e) => e.toJson()).toList(),
  'notes': instance.notes,
  'document': instance.document?.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
  'decidedAt': instance.decidedAt?.toIso8601String(),
  'decidedBy': instance.decidedBy?.toJson(),
  'rejectionReasonCode':
      _$AdminSellerApplicationResponseDtoRejectionReasonCodeEnumEnumMap[instance
          .rejectionReasonCode],
  'rejectionNote': instance.rejectionNote,
  'allowedActions': instance.allowedActions
      .map((e) => _$FeedSellerApplicationActionEnumMap[e]!)
      .toList(),
};

const _$FeedSellerApplicationStatusEnumMap = {
  FeedSellerApplicationStatus.pending: 'pending',
  FeedSellerApplicationStatus.approved: 'approved',
  FeedSellerApplicationStatus.rejected: 'rejected',
  FeedSellerApplicationStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$AdminSellerApplicationResponseDtoRejectionReasonCodeEnumEnumMap = {
  AdminSellerApplicationResponseDtoRejectionReasonCodeEnum.incompleteInfo:
      'incomplete_info',
  AdminSellerApplicationResponseDtoRejectionReasonCodeEnum.invalidRegistration:
      'invalid_registration',
  AdminSellerApplicationResponseDtoRejectionReasonCodeEnum.notFeedBusiness:
      'not_feed_business',
  AdminSellerApplicationResponseDtoRejectionReasonCodeEnum.other: 'other',
  AdminSellerApplicationResponseDtoRejectionReasonCodeEnum
          .unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedSellerApplicationActionEnumMap = {
  FeedSellerApplicationAction.approve: 'approve',
  FeedSellerApplicationAction.reject: 'reject',
  FeedSellerApplicationAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
