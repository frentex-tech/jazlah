//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'payout_actor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PayoutActorResponseDto {
  /// Returns a new [PayoutActorResponseDto] instance.
  PayoutActorResponseDto({

    required  this.id,

    required  this.name,
  });

      /// Their user id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Their name; empty when unknown.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PayoutActorResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory PayoutActorResponseDto.fromJson(Map<String, dynamic> json) => _$PayoutActorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PayoutActorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

