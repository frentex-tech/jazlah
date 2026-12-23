//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_occasion_summary_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_occasion_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOccasionPageResponseDto {
  /// Returns a new [AdminOccasionPageResponseDto] instance.
  AdminOccasionPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The requests on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdminOccasionSummaryResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminOccasionPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory AdminOccasionPageResponseDto.fromJson(Map<String, dynamic> json) => _$AdminOccasionPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOccasionPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

