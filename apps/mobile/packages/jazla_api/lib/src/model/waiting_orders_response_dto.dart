//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'waiting_orders_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class WaitingOrdersResponseDto {
  /// Returns a new [WaitingOrdersResponseDto] instance.
  WaitingOrdersResponseDto({

    required  this.count,

    required  this.firstDate,
  });

      /// Number of new and confirmed orders.
  @JsonKey(
    
    name: r'count',
    required: true,
    includeIfNull: false,
  )


  final num count;



      /// Earliest Riyadh fulfilment date, null when the lane is empty.
  @JsonKey(
    
    name: r'firstDate',
    required: true,
    includeIfNull: true,
  )


  final DateTime? firstDate;





    @override
    bool operator ==(Object other) => identical(this, other) || other is WaitingOrdersResponseDto &&
      other.count == count &&
      other.firstDate == firstDate;

    @override
    int get hashCode =>
        count.hashCode +
        (firstDate == null ? 0 : firstDate.hashCode);

  factory WaitingOrdersResponseDto.fromJson(Map<String, dynamic> json) => _$WaitingOrdersResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$WaitingOrdersResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

