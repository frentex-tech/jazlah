//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_type_name_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_feed_type_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateFeedTypeDto {
  /// Returns a new [CreateFeedTypeDto] instance.
  CreateFeedTypeDto({

    required  this.code,

    required  this.name,

    required  this.sortOrder,
  });

      /// A stable code, 2 to 40 characters of `a-z`, `0-9` and `-`; unique (FEED_TYPE_CODE_TAKEN) and never changes.
  @JsonKey(
    
    name: r'code',
    required: true,
    includeIfNull: false,
  )


  final String code;



      /// The name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final FeedTypeNameDto name;



      /// The display order, 0 to 999, lowest first.
          // minimum: 0
          // maximum: 999
  @JsonKey(
    
    name: r'sortOrder',
    required: true,
    includeIfNull: false,
  )


  final int sortOrder;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateFeedTypeDto &&
      other.code == code &&
      other.name == name &&
      other.sortOrder == sortOrder;

    @override
    int get hashCode =>
        code.hashCode +
        name.hashCode +
        sortOrder.hashCode;

  factory CreateFeedTypeDto.fromJson(Map<String, dynamic> json) => _$CreateFeedTypeDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateFeedTypeDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

