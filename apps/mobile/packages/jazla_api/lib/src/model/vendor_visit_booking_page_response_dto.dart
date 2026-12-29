//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/vendor_visit_booking_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_visit_booking_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorVisitBookingPageResponseDto {
  /// Returns a new [VendorVisitBookingPageResponseDto] instance.
  VendorVisitBookingPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The bookings on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<VendorVisitBookingResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorVisitBookingPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory VendorVisitBookingPageResponseDto.fromJson(Map<String, dynamic> json) => _$VendorVisitBookingPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorVisitBookingPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

