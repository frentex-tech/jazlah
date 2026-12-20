//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/popup_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'popup_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PopupListResponseDto {
  /// Returns a new [PopupListResponseDto] instance.
  PopupListResponseDto({

    required  this.items,
  });

      /// The pop-ups, newest first.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PopupResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PopupListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory PopupListResponseDto.fromJson(Map<String, dynamic> json) => _$PopupListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PopupListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

