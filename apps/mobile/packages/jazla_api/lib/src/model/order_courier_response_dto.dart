//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'order_courier_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderCourierResponseDto {
  /// Returns a new [OrderCourierResponseDto] instance.
  OrderCourierResponseDto({

    required  this.name,

    required  this.phone,
  });

      /// The courier’s name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// The courier’s mobile, E.164.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderCourierResponseDto &&
      other.name == name &&
      other.phone == phone;

    @override
    int get hashCode =>
        name.hashCode +
        phone.hashCode;

  factory OrderCourierResponseDto.fromJson(Map<String, dynamic> json) => _$OrderCourierResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderCourierResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

