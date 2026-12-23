//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_line_input_dto.dart';
import 'package:jazla_api/src/model/occasion_fulfilment.dart';
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_occasion_request_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateOccasionRequestDto {
  /// Returns a new [CreateOccasionRequestDto] instance.
  CreateOccasionRequestDto({

    required  this.typeId,

    required  this.hostName,

     this.guestCount,

    required  this.eventDate,

    required  this.window,

    required  this.fulfilment,

     this.addressId,

     this.locationNote,

    required  this.lines,

     this.notes,
  });

      /// The occasion type (`GET /v1/public/occasions/types`); VALIDATION_FAILED `exists` for an unknown one.
  @JsonKey(
    
    name: r'typeId',
    required: true,
    includeIfNull: false,
  )


  final String typeId;



      /// The host’s name («اسم صاحب المناسبة»), 2 to 80 characters; trimmed.
  @JsonKey(
    
    name: r'hostName',
    required: true,
    includeIfNull: false,
  )


  final String hostName;



      /// How many guests («عدد الضيوف»), 1 to 5000; optional.
          // minimum: 1
          // maximum: 5000
  @JsonKey(
    
    name: r'guestCount',
    required: false,
    includeIfNull: false,
  )


  final int? guestCount;



      /// The event’s Riyadh day, `yyyy-MM-dd`, one the availability offers (DAY_NOT_AVAILABLE or DAY_FULL otherwise).
  @JsonKey(
    
    name: r'eventDate',
    required: true,
    includeIfNull: false,
  )


  final String eventDate;



      /// The arrival window, one of the availability’s `arrivalWindows` (VALIDATION_FAILED `isArrivalWindow` otherwise).
  @JsonKey(
    
    name: r'window',
    required: true,
    includeIfNull: false,
  )


  final TimeWindowDto window;



      /// `delivery` or `pickup`.
  @JsonKey(
    
    name: r'fulfilment',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionFulfilment.unknownDefaultOpenApi,
  )


  final OccasionFulfilment fulfilment;



      /// One of the customer’s saved addresses; required for delivery (NOT_FOUND for another’s, ADDRESS_NOT_COVERED outside every zone), ignored for pickup.
  @JsonKey(
    
    name: r'addressId',
    required: false,
    includeIfNull: false,
  )


  final String? addressId;



      /// A note on the place («وصف المكان»), up to 300 characters; trimmed; it does not send the request for review.
  @JsonKey(
    
    name: r'locationNote',
    required: false,
    includeIfNull: false,
  )


  final String? locationNote;



      /// The lines, 1 to 10.
  @JsonKey(
    
    name: r'lines',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionLineInputDto> lines;



      /// Notes for us («ملاحظات»), up to 500 characters; trimmed. Any notes send the request for an admin quote (`reviewReason: notes`).
  @JsonKey(
    
    name: r'notes',
    required: false,
    includeIfNull: false,
  )


  final String? notes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateOccasionRequestDto &&
      other.typeId == typeId &&
      other.hostName == hostName &&
      other.guestCount == guestCount &&
      other.eventDate == eventDate &&
      other.window == window &&
      other.fulfilment == fulfilment &&
      other.addressId == addressId &&
      other.locationNote == locationNote &&
      other.lines == lines &&
      other.notes == notes;

    @override
    int get hashCode =>
        typeId.hashCode +
        hostName.hashCode +
        (guestCount == null ? 0 : guestCount.hashCode) +
        eventDate.hashCode +
        window.hashCode +
        fulfilment.hashCode +
        addressId.hashCode +
        (locationNote == null ? 0 : locationNote.hashCode) +
        lines.hashCode +
        (notes == null ? 0 : notes.hashCode);

  factory CreateOccasionRequestDto.fromJson(Map<String, dynamic> json) => _$CreateOccasionRequestDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateOccasionRequestDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

