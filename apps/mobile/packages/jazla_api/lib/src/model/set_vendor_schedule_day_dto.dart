//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'set_vendor_schedule_day_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SetVendorScheduleDayDto {
  /// Returns a new [SetVendorScheduleDayDto] instance.
  SetVendorScheduleDayDto({

    required  this.isOpen,
  });

      /// Whether the store takes orders for that day.
  @JsonKey(
    
    name: r'isOpen',
    required: true,
    includeIfNull: false,
  )


  final bool isOpen;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SetVendorScheduleDayDto &&
      other.isOpen == isOpen;

    @override
    int get hashCode =>
        isOpen.hashCode;

  factory SetVendorScheduleDayDto.fromJson(Map<String, dynamic> json) => _$SetVendorScheduleDayDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SetVendorScheduleDayDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

