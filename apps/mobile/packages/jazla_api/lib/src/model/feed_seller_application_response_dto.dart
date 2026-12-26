//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_type_ref_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_seller_application_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedSellerApplicationResponseDto {
  /// Returns a new [FeedSellerApplicationResponseDto] instance.
  FeedSellerApplicationResponseDto({

    required  this.id,

    required  this.businessName,

    required  this.crNumber,

    required  this.city,

    required  this.types,

    required  this.documentMediaId,

    required  this.notes,

    required  this.status,

    required  this.rejectionReasonCode,

    required  this.rejectionNote,

    required  this.createdAt,

    required  this.decidedAt,
  });

      /// The application (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The business name.
  @JsonKey(
    
    name: r'businessName',
    required: true,
    includeIfNull: false,
  )


  final String businessName;



      /// The CR number; null when not given.
  @JsonKey(
    
    name: r'crNumber',
    required: true,
    includeIfNull: true,
  )


  final String? crNumber;



      /// The seller’s city.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// The feed types sold, by display order.
  @JsonKey(
    
    name: r'types',
    required: true,
    includeIfNull: false,
  )


  final List<FeedTypeRefResponseDto> types;



      /// The CR document (a `feed.seller-document` file); null when none.
  @JsonKey(
    
    name: r'documentMediaId',
    required: true,
    includeIfNull: true,
  )


  final String? documentMediaId;



      /// The applicant’s note; null when none.
  @JsonKey(
    
    name: r'notes',
    required: true,
    includeIfNull: true,
  )


  final String? notes;



      /// «قيد المراجعة» / «بائع معتمد» / «مرفوض».
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedSellerApplicationResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final FeedSellerApplicationResponseDtoStatusEnum status;



      /// Why it was rejected (moderation.md §3.5); null unless `rejected`.
  @JsonKey(
    
    name: r'rejectionReasonCode',
    required: true,
    includeIfNull: true,
  unknownEnumValue: FeedSellerApplicationResponseDtoRejectionReasonCodeEnum.unknownDefaultOpenApi,
  )


  final FeedSellerApplicationResponseDtoRejectionReasonCodeEnum? rejectionReasonCode;



      /// The admin’s note to the applicant; null when none.
  @JsonKey(
    
    name: r'rejectionNote',
    required: true,
    includeIfNull: true,
  )


  final String? rejectionNote;



      /// When it was sent (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When an admin decided (UTC); null while pending.
  @JsonKey(
    
    name: r'decidedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? decidedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedSellerApplicationResponseDto &&
      other.id == id &&
      other.businessName == businessName &&
      other.crNumber == crNumber &&
      other.city == city &&
      other.types == types &&
      other.documentMediaId == documentMediaId &&
      other.notes == notes &&
      other.status == status &&
      other.rejectionReasonCode == rejectionReasonCode &&
      other.rejectionNote == rejectionNote &&
      other.createdAt == createdAt &&
      other.decidedAt == decidedAt;

    @override
    int get hashCode =>
        id.hashCode +
        businessName.hashCode +
        (crNumber == null ? 0 : crNumber.hashCode) +
        city.hashCode +
        types.hashCode +
        (documentMediaId == null ? 0 : documentMediaId.hashCode) +
        (notes == null ? 0 : notes.hashCode) +
        status.hashCode +
        (rejectionReasonCode == null ? 0 : rejectionReasonCode.hashCode) +
        (rejectionNote == null ? 0 : rejectionNote.hashCode) +
        createdAt.hashCode +
        (decidedAt == null ? 0 : decidedAt.hashCode);

  factory FeedSellerApplicationResponseDto.fromJson(Map<String, dynamic> json) => _$FeedSellerApplicationResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedSellerApplicationResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// «قيد المراجعة» / «بائع معتمد» / «مرفوض».
enum FeedSellerApplicationResponseDtoStatusEnum {
    /// «قيد المراجعة» / «بائع معتمد» / «مرفوض».
@JsonValue(r'pending')
pending(r'pending'),
    /// «قيد المراجعة» / «بائع معتمد» / «مرفوض».
@JsonValue(r'approved')
approved(r'approved'),
    /// «قيد المراجعة» / «بائع معتمد» / «مرفوض».
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// «قيد المراجعة» / «بائع معتمد» / «مرفوض».
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedSellerApplicationResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Why it was rejected (moderation.md §3.5); null unless `rejected`.
enum FeedSellerApplicationResponseDtoRejectionReasonCodeEnum {
    /// Why it was rejected (moderation.md §3.5); null unless `rejected`.
@JsonValue(r'incomplete_info')
incompleteInfo(r'incomplete_info'),
    /// Why it was rejected (moderation.md §3.5); null unless `rejected`.
@JsonValue(r'invalid_registration')
invalidRegistration(r'invalid_registration'),
    /// Why it was rejected (moderation.md §3.5); null unless `rejected`.
@JsonValue(r'not_feed_business')
notFeedBusiness(r'not_feed_business'),
    /// Why it was rejected (moderation.md §3.5); null unless `rejected`.
@JsonValue(r'other')
other(r'other'),
    /// Why it was rejected (moderation.md §3.5); null unless `rejected`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedSellerApplicationResponseDtoRejectionReasonCodeEnum(this.value);

final String value;

@override
String toString() => value;
}


