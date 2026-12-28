//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_visit_vendor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_visit_vendor_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminVisitVendorPageResponseDto {
  /// Returns a new [AdminVisitVendorPageResponseDto] instance.
  AdminVisitVendorPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The vendors, platform first, then by Arabic name.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdminVisitVendorResponseDto> items;



      /// The cursor of the next page; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminVisitVendorPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory AdminVisitVendorPageResponseDto.fromJson(Map<String, dynamic> json) => _$AdminVisitVendorPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminVisitVendorPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

