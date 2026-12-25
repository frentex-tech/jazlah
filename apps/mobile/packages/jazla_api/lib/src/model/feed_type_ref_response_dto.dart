//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_type_ref_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedTypeRefResponseDto {
  /// Returns a new [FeedTypeRefResponseDto] instance.
  FeedTypeRefResponseDto({

    required  this.id,

    required  this.code,

    required  this.name,
  });

      /// The type (UUID): a `typeId` filter or field.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A stable code, `[a-z0-9-]`; never changes.
  @JsonKey(
    
    name: r'code',
    required: true,
    includeIfNull: false,
  )


  final String code;



      /// The name, e.g. «برسيم».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedTypeRefResponseDto &&
      other.id == id &&
      other.code == code &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        code.hashCode +
        name.hashCode;

  factory FeedTypeRefResponseDto.fromJson(Map<String, dynamic> json) => _$FeedTypeRefResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedTypeRefResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

