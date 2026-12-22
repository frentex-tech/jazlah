//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_vendor_adjustment_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateVendorAdjustmentDto {
  /// Returns a new [CreateVendorAdjustmentDto] instance.
  CreateVendorAdjustmentDto({

    required  this.type,

    required  this.amountHalalas,

    required  this.reason,
  });

      /// Direction of the manual ledger adjustment.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CreateVendorAdjustmentDtoTypeEnum.unknownDefaultOpenApi,
  )


  final CreateVendorAdjustmentDtoTypeEnum type;



      /// Adjustment amount in halalas (always positive).
          // minimum: 1
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// Mandatory reason recorded in the ledger and audit log.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateVendorAdjustmentDto &&
      other.type == type &&
      other.amountHalalas == amountHalalas &&
      other.reason == reason;

    @override
    int get hashCode =>
        type.hashCode +
        amountHalalas.hashCode +
        reason.hashCode;

  factory CreateVendorAdjustmentDto.fromJson(Map<String, dynamic> json) => _$CreateVendorAdjustmentDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateVendorAdjustmentDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Direction of the manual ledger adjustment.
enum CreateVendorAdjustmentDtoTypeEnum {
    /// Direction of the manual ledger adjustment.
@JsonValue(r'credit')
credit(r'credit'),
    /// Direction of the manual ledger adjustment.
@JsonValue(r'debit')
debit(r'debit'),
    /// Direction of the manual ledger adjustment.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CreateVendorAdjustmentDtoTypeEnum(this.value);

final String value;

@override
String toString() => value;
}


