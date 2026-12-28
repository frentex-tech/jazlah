//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_vendor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_vendor_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitVendorPageResponseDto {
  /// Returns a new [VisitVendorPageResponseDto] instance.
  VisitVendorPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The vendors, platform first, then by Arabic name.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<VisitVendorResponseDto> items;



      /// The cursor of the next page; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitVendorPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory VisitVendorPageResponseDto.fromJson(Map<String, dynamic> json) => _$VisitVendorPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitVendorPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

