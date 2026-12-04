//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/shipment_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'change_shipment_status_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ChangeShipmentStatusDto {
  /// Returns a new [ChangeShipmentStatusDto] instance.
  ChangeShipmentStatusDto({

    required  this.status,
  });

      /// Next adjacent status. Assignment requires the assign endpoint; retries and returns are admin-only.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ShipmentStatus.unknownDefaultOpenApi,
  )


  final ShipmentStatus status;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ChangeShipmentStatusDto &&
      other.status == status;

    @override
    int get hashCode =>
        status.hashCode;

  factory ChangeShipmentStatusDto.fromJson(Map<String, dynamic> json) => _$ChangeShipmentStatusDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ChangeShipmentStatusDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

