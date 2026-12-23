//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_user_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_user_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenUserListResponseDto {
  /// Returns a new [KitchenUserListResponseDto] instance.
  KitchenUserListResponseDto({

    required  this.items,
  });

      /// The users, active or not, earliest invited first.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<KitchenUserResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenUserListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory KitchenUserListResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenUserListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenUserListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

