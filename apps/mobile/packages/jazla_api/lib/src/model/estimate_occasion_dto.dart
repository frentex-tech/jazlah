//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_line_input_dto.dart';
import 'package:jazla_api/src/model/occasion_fulfilment.dart';
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'estimate_occasion_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class EstimateOccasionDto {
  /// Returns a new [EstimateOccasionDto] instance.
  EstimateOccasionDto({

     this.typeId,

     this.hostName,

     this.guestCount,

     this.eventDate,

     this.window,

     this.fulfilment = OccasionFulfilment.delivery,

     this.addressId,

     this.locationNote,

     this.notes,

    required  this.lines,
  });

      /// The occasion type (`GET /v1/public/occasions/types`); optional; VALIDATION_FAILED `exists` for an unknown one.
  @JsonKey(
    
    name: r'typeId',
    required: false,
    includeIfNull: false,
  )


  final String? typeId;



      /// The host’s name («اسم صاحب المناسبة»), 2 to 80 characters; trimmed; optional.
  @JsonKey(
    
    name: r'hostName',
    required: false,
    includeIfNull: false,
  )


  final String? hostName;



      /// How many guests («عدد الضيوف»), 1 to 5000; optional.
          // minimum: 1
          // maximum: 5000
  @JsonKey(
    
    name: r'guestCount',
    required: false,
    includeIfNull: false,
  )


  final int? guestCount;



      /// The event’s Riyadh day, `yyyy-MM-dd`; optional. When sent, checked as on `POST` (DAY_NOT_AVAILABLE or DAY_FULL); when left out, no day is checked.
  @JsonKey(
    
    name: r'eventDate',
    required: false,
    includeIfNull: false,
  )


  final String? eventDate;



      /// The arrival window; optional. When sent, one of the availability’s `arrivalWindows` (VALIDATION_FAILED `isArrivalWindow` otherwise).
  @JsonKey(
    
    name: r'window',
    required: false,
    includeIfNull: false,
  )


  final TimeWindowDto? window;



      /// `delivery` (the default) or `pickup`. Delivery is priced at the delivery fee with or without `addressId`, pickup at 0.
  @JsonKey(
    defaultValue: OccasionFulfilment.delivery,
    name: r'fulfilment',
    required: false,
    includeIfNull: false,
  unknownEnumValue: OccasionFulfilment.unknownDefaultOpenApi,
  )


  final OccasionFulfilment? fulfilment;



      /// One of the customer’s saved addresses; optional. When sent for delivery: NOT_FOUND for another’s, ADDRESS_NOT_COVERED outside every zone; ignored for pickup.
  @JsonKey(
    
    name: r'addressId',
    required: false,
    includeIfNull: false,
  )


  final String? addressId;



      /// A note on the place («وصف المكان»), up to 300 characters; trimmed; optional; it does not send the request for review.
  @JsonKey(
    
    name: r'locationNote',
    required: false,
    includeIfNull: false,
  )


  final String? locationNote;



      /// Notes for us («ملاحظات»), up to 500 characters; trimmed; optional. Any notes mean `POST` waits for an admin quote (`needsQuote`, `reviewReason: notes`).
  @JsonKey(
    
    name: r'notes',
    required: false,
    includeIfNull: false,
  )


  final String? notes;



      /// The lines, 1 to 10; the only required field.
  @JsonKey(
    
    name: r'lines',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionLineInputDto> lines;





    @override
    bool operator ==(Object other) => identical(this, other) || other is EstimateOccasionDto &&
      other.typeId == typeId &&
      other.hostName == hostName &&
      other.guestCount == guestCount &&
      other.eventDate == eventDate &&
      other.window == window &&
      other.fulfilment == fulfilment &&
      other.addressId == addressId &&
      other.locationNote == locationNote &&
      other.notes == notes &&
      other.lines == lines;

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
        (notes == null ? 0 : notes.hashCode) +
        lines.hashCode;

  factory EstimateOccasionDto.fromJson(Map<String, dynamic> json) => _$EstimateOccasionDtoFromJson(json);

  Map<String, dynamic> toJson() => _$EstimateOccasionDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

