//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_type_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedTypeResponseDto {
  /// Returns a new [FeedTypeResponseDto] instance.
  FeedTypeResponseDto({

    required  this.id,

    required  this.code,

    required  this.name,

    required  this.sortOrder,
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



      /// The display order, lowest first.
  @JsonKey(
    
    name: r'sortOrder',
    required: true,
    includeIfNull: false,
  )


  final int sortOrder;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedTypeResponseDto &&
      other.id == id &&
      other.code == code &&
      other.name == name &&
      other.sortOrder == sortOrder;

    @override
    int get hashCode =>
        id.hashCode +
        code.hashCode +
        name.hashCode +
        sortOrder.hashCode;

  factory FeedTypeResponseDto.fromJson(Map<String, dynamic> json) => _$FeedTypeResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedTypeResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

