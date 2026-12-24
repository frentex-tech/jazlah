//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_kitchen_user_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateKitchenUserDto {
  /// Returns a new [CreateKitchenUserDto] instance.
  CreateKitchenUserDto({

    required  this.name,

    required  this.phone,
  });

      /// Their name, 2 to 80 characters; trimmed.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// Their Saudi mobile, any common form; stored E.164. A user is created when none has it.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateKitchenUserDto &&
      other.name == name &&
      other.phone == phone;

    @override
    int get hashCode =>
        name.hashCode +
        phone.hashCode;

  factory CreateKitchenUserDto.fromJson(Map<String, dynamic> json) => _$CreateKitchenUserDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateKitchenUserDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

