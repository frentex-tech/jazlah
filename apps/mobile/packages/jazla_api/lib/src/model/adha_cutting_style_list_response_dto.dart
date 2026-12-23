//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/adha_cut_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_cutting_style_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaCuttingStyleListResponseDto {
  /// Returns a new [AdhaCuttingStyleListResponseDto] instance.
  AdhaCuttingStyleListResponseDto({

    required  this.items,
  });

      /// The active cutting styles, oldest first.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaCutResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaCuttingStyleListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory AdhaCuttingStyleListResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaCuttingStyleListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaCuttingStyleListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

