//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/order_board_column_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_board_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderBoardResponseDto {
  /// Returns a new [OrderBoardResponseDto] instance.
  OrderBoardResponseDto({

    required  this.date,

    required  this.columns,
  });

      /// The day, Riyadh, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// One column per status, in the order an order moves through them; empty columns included.
  @JsonKey(
    
    name: r'columns',
    required: true,
    includeIfNull: false,
  )


  final List<OrderBoardColumnResponseDto> columns;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderBoardResponseDto &&
      other.date == date &&
      other.columns == columns;

    @override
    int get hashCode =>
        date.hashCode +
        columns.hashCode;

  factory OrderBoardResponseDto.fromJson(Map<String, dynamic> json) => _$OrderBoardResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderBoardResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

