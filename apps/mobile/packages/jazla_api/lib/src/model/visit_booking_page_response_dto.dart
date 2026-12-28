//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_booking_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_booking_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitBookingPageResponseDto {
  /// Returns a new [VisitBookingPageResponseDto] instance.
  VisitBookingPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The bookings on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<VisitBookingResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitBookingPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory VisitBookingPageResponseDto.fromJson(Map<String, dynamic> json) => _$VisitBookingPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitBookingPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

