//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/occasion_customer_action.dart';
import 'package:jazla_api/src/model/occasion_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/occasion_request_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_list_item_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionListItemResponseDto {
  /// Returns a new [OccasionListItemResponseDto] instance.
  OccasionListItemResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.type,

    required  this.summary,

    required  this.city,

    required  this.eventDate,

    required  this.totalHalalas,

    required  this.quoteExpiresAt,

    required  this.nextAction,

    required  this.createdAt,

     this.hasCooking,
  });

      /// The request (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its number.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// Its status (texts as in the detail).
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionRequestStatus.unknownDefaultOpenApi,
  )


  final OccasionRequestStatus status;



      /// The occasion type.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final OccasionTypeRefResponseDto type;



      /// The lines on one line, e.g. «2 × خروف نعيمي».
  @JsonKey(
    
    name: r'summary',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto summary;



      /// The city, the same value as the detail’s: the delivery city as the customer wrote it (the same text in both languages), or the pickup point’s city; null without one.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? city;



      /// The event’s Riyadh day.
  @JsonKey(
    
    name: r'eventDate',
    required: true,
    includeIfNull: false,
  )


  final String eventDate;



      /// The quote, or the estimate while `needs_quote`, halalas.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// Until when the quote runs (UTC); null while `needs_quote`.
  @JsonKey(
    
    name: r'quoteExpiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? quoteExpiresAt;



      /// The first of the detail’s `allowedActions` (the row’s button); null when none.
  @JsonKey(
    
    name: r'nextAction',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionCustomerAction.unknownDefaultOpenApi,
  )


  final OccasionCustomerAction? nextAction;



      /// When it was sent (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// Whether any line is cooked (has a cook dish). A cooked request takes no animal: leave it out of the «link animal» sheet (link-occasion answers ANIMAL_NOT_LINKABLE `occasion_cooked`). Always sent by the API; optional in the schema only so clients built before it still parse.
  @JsonKey(
    
    name: r'hasCooking',
    required: false,
    includeIfNull: false,
  )


  final bool? hasCooking;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionListItemResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.type == type &&
      other.summary == summary &&
      other.city == city &&
      other.eventDate == eventDate &&
      other.totalHalalas == totalHalalas &&
      other.quoteExpiresAt == quoteExpiresAt &&
      other.nextAction == nextAction &&
      other.createdAt == createdAt &&
      other.hasCooking == hasCooking;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        type.hashCode +
        summary.hashCode +
        (city == null ? 0 : city.hashCode) +
        eventDate.hashCode +
        totalHalalas.hashCode +
        (quoteExpiresAt == null ? 0 : quoteExpiresAt.hashCode) +
        (nextAction == null ? 0 : nextAction.hashCode) +
        createdAt.hashCode +
        hasCooking.hashCode;

  factory OccasionListItemResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionListItemResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionListItemResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

