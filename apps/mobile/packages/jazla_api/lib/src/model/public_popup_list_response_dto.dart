//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/public_popup_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_popup_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicPopupListResponseDto {
  /// Returns a new [PublicPopupListResponseDto] instance.
  PublicPopupListResponseDto({

    required  this.items,
  });

      /// Show the first; empty: none.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PublicPopupResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicPopupListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory PublicPopupListResponseDto.fromJson(Map<String, dynamic> json) => _$PublicPopupListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicPopupListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

