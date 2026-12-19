//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/vendor_balance_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_balance_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorBalancePageResponseDto {
  /// Returns a new [VendorBalancePageResponseDto] instance.
  VendorBalancePageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The vendor balances on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<VendorBalanceResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorBalancePageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory VendorBalancePageResponseDto.fromJson(Map<String, dynamic> json) => _$VendorBalancePageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorBalancePageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

