//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'assign_shipment_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AssignShipmentDto {
  /// Returns a new [AssignShipmentDto] instance.
  AssignShipmentDto({

    required  this.courierName,

    required  this.courierPhone,
  });

      /// Courier display name.
  @JsonKey(
    
    name: r'courierName',
    required: true,
    includeIfNull: false,
  )


  final String courierName;



      /// Courier phone in Saudi international format.
  @JsonKey(
    
    name: r'courierPhone',
    required: true,
    includeIfNull: false,
  )


  final String courierPhone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AssignShipmentDto &&
      other.courierName == courierName &&
      other.courierPhone == courierPhone;

    @override
    int get hashCode =>
        courierName.hashCode +
        courierPhone.hashCode;

  factory AssignShipmentDto.fromJson(Map<String, dynamic> json) => _$AssignShipmentDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AssignShipmentDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

