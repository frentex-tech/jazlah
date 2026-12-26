//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/seller_applicant_response_dto.dart';
import 'package:jazla_api/src/model/feed_seller_application_action.dart';
import 'package:jazla_api/src/model/feed_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/feed_seller_application_status.dart';
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:jazla_api/src/model/signed_file_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_seller_application_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminSellerApplicationResponseDto {
  /// Returns a new [AdminSellerApplicationResponseDto] instance.
  AdminSellerApplicationResponseDto({

    required  this.id,

    required  this.status,

    required  this.applicant,

    required  this.businessName,

    required  this.crNumber,

    required  this.city,

    required  this.types,

    required  this.notes,

    required  this.document,

    required  this.createdAt,

    required  this.decidedAt,

    required  this.decidedBy,

    required  this.rejectionReasonCode,

    required  this.rejectionNote,

    required  this.allowedActions,
  });

      /// The application (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Where it stands.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedSellerApplicationStatus.unknownDefaultOpenApi,
  )


  final FeedSellerApplicationStatus status;



      /// Who applied.
  @JsonKey(
    
    name: r'applicant',
    required: true,
    includeIfNull: false,
  )


  final SellerApplicantResponseDto applicant;



      /// The business name.
  @JsonKey(
    
    name: r'businessName',
    required: true,
    includeIfNull: false,
  )


  final String businessName;



      /// The commercial registration number; null when not given.
  @JsonKey(
    
    name: r'crNumber',
    required: true,
    includeIfNull: true,
  )


  final String? crNumber;



      /// The city, free text.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// The feed types they sell.
  @JsonKey(
    
    name: r'types',
    required: true,
    includeIfNull: false,
  )


  final List<FeedTypeRefResponseDto> types;



      /// The applicant’s notes; null when none.
  @JsonKey(
    
    name: r'notes',
    required: true,
    includeIfNull: true,
  )


  final String? notes;



      /// The commercial registration document, signed anew on every read; null when none was uploaded.
  @JsonKey(
    
    name: r'document',
    required: true,
    includeIfNull: true,
  )


  final SignedFileResponseDto? document;



      /// When they applied (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it was approved or rejected (UTC); null while pending.
  @JsonKey(
    
    name: r'decidedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? decidedAt;



      /// The staff member who decided; null while pending.
  @JsonKey(
    
    name: r'decidedBy',
    required: true,
    includeIfNull: true,
  )


  final ModerationUserResponseDto? decidedBy;



      /// Why it was rejected (§3.5); null unless rejected.
  @JsonKey(
    
    name: r'rejectionReasonCode',
    required: true,
    includeIfNull: true,
  unknownEnumValue: AdminSellerApplicationResponseDtoRejectionReasonCodeEnum.unknownDefaultOpenApi,
  )


  final AdminSellerApplicationResponseDtoRejectionReasonCodeEnum? rejectionReasonCode;



      /// The note shown with the rejection reason; null when none.
  @JsonKey(
    
    name: r'rejectionNote',
    required: true,
    includeIfNull: true,
  )


  final String? rejectionNote;



      /// What may be done now: both while pending, none once decided.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<FeedSellerApplicationAction> allowedActions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminSellerApplicationResponseDto &&
      other.id == id &&
      other.status == status &&
      other.applicant == applicant &&
      other.businessName == businessName &&
      other.crNumber == crNumber &&
      other.city == city &&
      other.types == types &&
      other.notes == notes &&
      other.document == document &&
      other.createdAt == createdAt &&
      other.decidedAt == decidedAt &&
      other.decidedBy == decidedBy &&
      other.rejectionReasonCode == rejectionReasonCode &&
      other.rejectionNote == rejectionNote &&
      other.allowedActions == allowedActions;

    @override
    int get hashCode =>
        id.hashCode +
        status.hashCode +
        applicant.hashCode +
        businessName.hashCode +
        (crNumber == null ? 0 : crNumber.hashCode) +
        city.hashCode +
        types.hashCode +
        (notes == null ? 0 : notes.hashCode) +
        (document == null ? 0 : document.hashCode) +
        createdAt.hashCode +
        (decidedAt == null ? 0 : decidedAt.hashCode) +
        (decidedBy == null ? 0 : decidedBy.hashCode) +
        (rejectionReasonCode == null ? 0 : rejectionReasonCode.hashCode) +
        (rejectionNote == null ? 0 : rejectionNote.hashCode) +
        allowedActions.hashCode;

  factory AdminSellerApplicationResponseDto.fromJson(Map<String, dynamic> json) => _$AdminSellerApplicationResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminSellerApplicationResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Why it was rejected (§3.5); null unless rejected.
enum AdminSellerApplicationResponseDtoRejectionReasonCodeEnum {
    /// Why it was rejected (§3.5); null unless rejected.
@JsonValue(r'incomplete_info')
incompleteInfo(r'incomplete_info'),
    /// Why it was rejected (§3.5); null unless rejected.
@JsonValue(r'invalid_registration')
invalidRegistration(r'invalid_registration'),
    /// Why it was rejected (§3.5); null unless rejected.
@JsonValue(r'not_feed_business')
notFeedBusiness(r'not_feed_business'),
    /// Why it was rejected (§3.5); null unless rejected.
@JsonValue(r'other')
other(r'other'),
    /// Why it was rejected (§3.5); null unless rejected.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminSellerApplicationResponseDtoRejectionReasonCodeEnum(this.value);

final String value;

@override
String toString() => value;
}


