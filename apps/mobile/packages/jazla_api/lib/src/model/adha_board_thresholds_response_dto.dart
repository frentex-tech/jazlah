//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adha_board_thresholds_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaBoardThresholdsResponseDto {
  /// Returns a new [AdhaBoardThresholdsResponseDto] instance.
  AdhaBoardThresholdsResponseDto({

    required  this.almostFullPercent,
  });

      /// From this percent booked, `almost_full` (fixed in code).
  @JsonKey(
    
    name: r'almostFullPercent',
    required: true,
    includeIfNull: false,
  )


  final int almostFullPercent;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaBoardThresholdsResponseDto &&
      other.almostFullPercent == almostFullPercent;

    @override
    int get hashCode =>
        almostFullPercent.hashCode;

  factory AdhaBoardThresholdsResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaBoardThresholdsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaBoardThresholdsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

