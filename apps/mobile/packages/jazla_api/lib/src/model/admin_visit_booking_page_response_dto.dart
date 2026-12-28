//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_visit_booking_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_visit_booking_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminVisitBookingPageResponseDto {
  /// Returns a new [AdminVisitBookingPageResponseDto] instance.
  AdminVisitBookingPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The bookings on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdminVisitBookingResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminVisitBookingPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory AdminVisitBookingPageResponseDto.fromJson(Map<String, dynamic> json) => _$AdminVisitBookingPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminVisitBookingPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

