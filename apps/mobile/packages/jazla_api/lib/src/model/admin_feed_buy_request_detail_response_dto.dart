//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_feed_buy_request_status.dart';
import 'package:jazla_api/src/model/feed_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/feed_post_action.dart';
import 'package:jazla_api/src/model/post_report_response_dto.dart';
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:jazla_api/src/model/admin_feed_buy_request_owner_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_buy_request_detail_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedBuyRequestDetailResponseDto {
  /// Returns a new [AdminFeedBuyRequestDetailResponseDto] instance.
  AdminFeedBuyRequestDetailResponseDto({

    required  this.id,

    required  this.type,

    required  this.quantity,

    required  this.unit,

    required  this.unitWeightKg,

    required  this.budgetHalalasPerUnit,

    required  this.city,

    required  this.neededBy,

    required  this.notes,

    required  this.status,

    required  this.expiresAt,

    required  this.responsesCount,

    required  this.owner,

    required  this.openReports,

    required  this.removedAt,

    required  this.removedReasonCode,

    required  this.removedNote,

    required  this.createdAt,

    required  this.removedBy,

    required  this.reports,

    required  this.allowedActions,
  });

      /// The buy request (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The feed type wanted.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final FeedTypeRefResponseDto type;



      /// The quantity wanted, in `unit`.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final num quantity;



      /// The unit (feed.md D-2); the client holds its labels.
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminFeedBuyRequestDetailResponseDtoUnitEnum.unknownDefaultOpenApi,
  )


  final AdminFeedBuyRequestDetailResponseDtoUnitEnum unit;



      /// The weight of one unit in kg; null when not given.
  @JsonKey(
    
    name: r'unitWeightKg',
    required: true,
    includeIfNull: true,
  )


  final num? unitWeightKg;



      /// The budget per unit in halalas; null when not given.
  @JsonKey(
    
    name: r'budgetHalalasPerUnit',
    required: true,
    includeIfNull: true,
  )


  final int? budgetHalalasPerUnit;



      /// The city, free text.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// The Riyadh day it is needed by, `yyyy-MM-dd`; null when any.
  @JsonKey(
    
    name: r'neededBy',
    required: true,
    includeIfNull: true,
  )


  final DateTime? neededBy;



      /// The owner’s notes; null when none.
  @JsonKey(
    
    name: r'notes',
    required: true,
    includeIfNull: true,
  )


  final String? notes;



      /// Its status.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminFeedBuyRequestStatus.unknownDefaultOpenApi,
  )


  final AdminFeedBuyRequestStatus status;



      /// When it expires (UTC).
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime expiresAt;



      /// How many sellers answered it.
  @JsonKey(
    
    name: r'responsesCount',
    required: true,
    includeIfNull: false,
  )


  final int responsesCount;



      /// Who asked.
  @JsonKey(
    
    name: r'owner',
    required: true,
    includeIfNull: false,
  )


  final AdminFeedBuyRequestOwnerResponseDto owner;



      /// Its `open` and `in_review` reports.
  @JsonKey(
    
    name: r'openReports',
    required: true,
    includeIfNull: false,
  )


  final int openReports;



      /// When an admin removed it (UTC); null unless removed.
  @JsonKey(
    
    name: r'removedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? removedAt;



      /// Why it was removed (§3.5); null unless removed.
  @JsonKey(
    
    name: r'removedReasonCode',
    required: true,
    includeIfNull: true,
  unknownEnumValue: AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum.unknownDefaultOpenApi,
  )


  final AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum? removedReasonCode;



      /// The note shown with the removal reason; null when none.
  @JsonKey(
    
    name: r'removedNote',
    required: true,
    includeIfNull: true,
  )


  final String? removedNote;



      /// When it was posted (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// The staff member who removed it; null unless removed.
  @JsonKey(
    
    name: r'removedBy',
    required: true,
    includeIfNull: true,
  )


  final ModerationUserResponseDto? removedBy;



      /// Its newest 20 reports, conversation reports about it included.
  @JsonKey(
    
    name: r'reports',
    required: true,
    includeIfNull: false,
  )


  final List<PostReportResponseDto> reports;



      /// What may be done now: `restore` while removed, else `remove`.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<FeedPostAction> allowedActions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedBuyRequestDetailResponseDto &&
      other.id == id &&
      other.type == type &&
      other.quantity == quantity &&
      other.unit == unit &&
      other.unitWeightKg == unitWeightKg &&
      other.budgetHalalasPerUnit == budgetHalalasPerUnit &&
      other.city == city &&
      other.neededBy == neededBy &&
      other.notes == notes &&
      other.status == status &&
      other.expiresAt == expiresAt &&
      other.responsesCount == responsesCount &&
      other.owner == owner &&
      other.openReports == openReports &&
      other.removedAt == removedAt &&
      other.removedReasonCode == removedReasonCode &&
      other.removedNote == removedNote &&
      other.createdAt == createdAt &&
      other.removedBy == removedBy &&
      other.reports == reports &&
      other.allowedActions == allowedActions;

    @override
    int get hashCode =>
        id.hashCode +
        type.hashCode +
        quantity.hashCode +
        unit.hashCode +
        (unitWeightKg == null ? 0 : unitWeightKg.hashCode) +
        (budgetHalalasPerUnit == null ? 0 : budgetHalalasPerUnit.hashCode) +
        city.hashCode +
        (neededBy == null ? 0 : neededBy.hashCode) +
        (notes == null ? 0 : notes.hashCode) +
        status.hashCode +
        expiresAt.hashCode +
        responsesCount.hashCode +
        owner.hashCode +
        openReports.hashCode +
        (removedAt == null ? 0 : removedAt.hashCode) +
        (removedReasonCode == null ? 0 : removedReasonCode.hashCode) +
        (removedNote == null ? 0 : removedNote.hashCode) +
        createdAt.hashCode +
        (removedBy == null ? 0 : removedBy.hashCode) +
        reports.hashCode +
        allowedActions.hashCode;

  factory AdminFeedBuyRequestDetailResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedBuyRequestDetailResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedBuyRequestDetailResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The unit (feed.md D-2); the client holds its labels.
enum AdminFeedBuyRequestDetailResponseDtoUnitEnum {
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'bale')
bale(r'bale'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'ton')
ton(r'ton'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'kg')
kg(r'kg'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'bag')
bag(r'bag'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminFeedBuyRequestDetailResponseDtoUnitEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Why it was removed (§3.5); null unless removed.
enum AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum {
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'prohibited_item')
prohibitedItem(r'prohibited_item'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'misleading')
misleading(r'misleading'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'offensive_content')
offensiveContent(r'offensive_content'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'fraud')
fraud(r'fraud'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'duplicate')
duplicate(r'duplicate'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'other')
other(r'other'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum(this.value);

final String value;

@override
String toString() => value;
}


