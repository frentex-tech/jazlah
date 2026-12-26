//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_seller_application_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_seller_application_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminSellerApplicationPageResponseDto {
  /// Returns a new [AdminSellerApplicationPageResponseDto] instance.
  AdminSellerApplicationPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The applications on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdminSellerApplicationResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminSellerApplicationPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory AdminSellerApplicationPageResponseDto.fromJson(Map<String, dynamic> json) => _$AdminSellerApplicationPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminSellerApplicationPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

