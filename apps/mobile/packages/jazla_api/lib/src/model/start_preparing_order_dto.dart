//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'start_preparing_order_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StartPreparingOrderDto {
  /// Returns a new [StartPreparingOrderDto] instance.
  StartPreparingOrderDto({

     this.slaughteredAt,
  });

      /// Actual slaughter time with timezone, not in the future. Required for orders containing carcasses.
  @JsonKey(
    
    name: r'slaughteredAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? slaughteredAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StartPreparingOrderDto &&
      other.slaughteredAt == slaughteredAt;

    @override
    int get hashCode =>
        slaughteredAt.hashCode;

  factory StartPreparingOrderDto.fromJson(Map<String, dynamic> json) => _$StartPreparingOrderDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StartPreparingOrderDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

