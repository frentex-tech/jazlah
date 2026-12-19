//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/payout_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'payout_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PayoutPageResponseDto {
  /// Returns a new [PayoutPageResponseDto] instance.
  PayoutPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The payouts on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PayoutResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PayoutPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory PayoutPageResponseDto.fromJson(Map<String, dynamic> json) => _$PayoutPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PayoutPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

