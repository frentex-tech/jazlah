//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/shipment_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'shipment_history_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ShipmentHistoryResponseDto {
  /// Returns a new [ShipmentHistoryResponseDto] instance.
  ShipmentHistoryResponseDto({

    required  this.fromStatus,

    required  this.toStatus,

    required  this.actorId,

    required  this.createdAt,
  });

      /// Previous status; null on creation.
  @JsonKey(
    
    name: r'fromStatus',
    required: true,
    includeIfNull: true,
  unknownEnumValue: ShipmentStatus.unknownDefaultOpenApi,
  )


  final ShipmentStatus? fromStatus;



      /// Saved status.
  @JsonKey(
    
    name: r'toStatus',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ShipmentStatus.unknownDefaultOpenApi,
  )


  final ShipmentStatus toStatus;



      /// Acting staff ID, null for system.
  @JsonKey(
    
    name: r'actorId',
    required: true,
    includeIfNull: true,
  )


  final String? actorId;



      /// When this move committed (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ShipmentHistoryResponseDto &&
      other.fromStatus == fromStatus &&
      other.toStatus == toStatus &&
      other.actorId == actorId &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        (fromStatus == null ? 0 : fromStatus.hashCode) +
        toStatus.hashCode +
        (actorId == null ? 0 : actorId.hashCode) +
        createdAt.hashCode;

  factory ShipmentHistoryResponseDto.fromJson(Map<String, dynamic> json) => _$ShipmentHistoryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ShipmentHistoryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

