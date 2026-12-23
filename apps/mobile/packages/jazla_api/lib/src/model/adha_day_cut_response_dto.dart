//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_day_cut_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaDayCutResponseDto {
  /// Returns a new [AdhaDayCutResponseDto] instance.
  AdhaDayCutResponseDto({

    required  this.cutId,

    required  this.name,

    required  this.available,

    required  this.unavailableReason,
  });

      /// The catalog cutting style (UUID).
  @JsonKey(
    
    name: r'cutId',
    required: true,
    includeIfNull: false,
  )


  final String cutId;



      /// Its name in both languages.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// Whether the day allows it (its `allowedCutIds` hold it).
  @JsonKey(
    
    name: r'available',
    required: true,
    includeIfNull: false,
  )


  final bool available;



      /// Why not, to show under the cut: «هذا التقطيع غير متاح في هذا اليوم» / \"This cut is not available on this day\"; null when available.
  @JsonKey(
    
    name: r'unavailableReason',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? unavailableReason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaDayCutResponseDto &&
      other.cutId == cutId &&
      other.name == name &&
      other.available == available &&
      other.unavailableReason == unavailableReason;

    @override
    int get hashCode =>
        cutId.hashCode +
        name.hashCode +
        available.hashCode +
        (unavailableReason == null ? 0 : unavailableReason.hashCode);

  factory AdhaDayCutResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaDayCutResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaDayCutResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

