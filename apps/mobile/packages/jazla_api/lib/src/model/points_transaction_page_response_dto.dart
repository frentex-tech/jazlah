//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/points_transaction_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'points_transaction_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PointsTransactionPageResponseDto {
  /// Returns a new [PointsTransactionPageResponseDto] instance.
  PointsTransactionPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The movements on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PointsTransactionResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PointsTransactionPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory PointsTransactionPageResponseDto.fromJson(Map<String, dynamic> json) => _$PointsTransactionPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PointsTransactionPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

