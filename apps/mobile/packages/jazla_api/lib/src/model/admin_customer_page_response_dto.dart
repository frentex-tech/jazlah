//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_customer_summary_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_customer_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminCustomerPageResponseDto {
  /// Returns a new [AdminCustomerPageResponseDto] instance.
  AdminCustomerPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The items on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdminCustomerSummaryResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminCustomerPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory AdminCustomerPageResponseDto.fromJson(Map<String, dynamic> json) => _$AdminCustomerPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminCustomerPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

