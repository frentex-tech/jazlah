//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_kitchen_user_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateKitchenUserDto {
  /// Returns a new [UpdateKitchenUserDto] instance.
  UpdateKitchenUserDto({

    required  this.isActive,
  });

      /// `false`: signing in is refused and their kitchen sessions end; `true`: they may sign in again.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateKitchenUserDto &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        isActive.hashCode;

  factory UpdateKitchenUserDto.fromJson(Map<String, dynamic> json) => _$UpdateKitchenUserDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateKitchenUserDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

