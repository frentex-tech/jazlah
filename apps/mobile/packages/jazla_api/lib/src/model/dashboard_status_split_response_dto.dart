//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_status_split_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardStatusSplitResponseDto {
  /// Returns a new [DashboardStatusSplitResponseDto] instance.
  DashboardStatusSplitResponseDto({

    required  this.delivered,

    required  this.preparing,

    required  this.onTheWay,

    required  this.cancelled,
  });

      /// Delivered or collected.
  @JsonKey(
    
    name: r'delivered',
    required: true,
    includeIfNull: false,
  )


  final int delivered;



      /// New, confirmed, preparing or ready.
  @JsonKey(
    
    name: r'preparing',
    required: true,
    includeIfNull: false,
  )


  final int preparing;



      /// Picked up, out for delivery, or a failed delivery attempt.
  @JsonKey(
    
    name: r'onTheWay',
    required: true,
    includeIfNull: false,
  )


  final int onTheWay;



      /// Cancelled or returned.
  @JsonKey(
    
    name: r'cancelled',
    required: true,
    includeIfNull: false,
  )


  final int cancelled;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardStatusSplitResponseDto &&
      other.delivered == delivered &&
      other.preparing == preparing &&
      other.onTheWay == onTheWay &&
      other.cancelled == cancelled;

    @override
    int get hashCode =>
        delivered.hashCode +
        preparing.hashCode +
        onTheWay.hashCode +
        cancelled.hashCode;

  factory DashboardStatusSplitResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardStatusSplitResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardStatusSplitResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

