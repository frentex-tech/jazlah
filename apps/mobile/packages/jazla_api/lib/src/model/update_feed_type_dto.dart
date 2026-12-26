//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_type_name_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_feed_type_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateFeedTypeDto {
  /// Returns a new [UpdateFeedTypeDto] instance.
  UpdateFeedTypeDto({

     this.name,

     this.sortOrder,

     this.isHidden,
  });

      /// The new name.
  @JsonKey(
    
    name: r'name',
    required: false,
    includeIfNull: false,
  )


  final FeedTypeNameDto? name;



      /// The display order, 0 to 999.
          // minimum: 0
          // maximum: 999
  @JsonKey(
    
    name: r'sortOrder',
    required: false,
    includeIfNull: false,
  )


  final int? sortOrder;



      /// `true` hides the type from new listings, requests and applications; its old ones stay readable.
  @JsonKey(
    
    name: r'isHidden',
    required: false,
    includeIfNull: false,
  )


  final bool? isHidden;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateFeedTypeDto &&
      other.name == name &&
      other.sortOrder == sortOrder &&
      other.isHidden == isHidden;

    @override
    int get hashCode =>
        name.hashCode +
        sortOrder.hashCode +
        isHidden.hashCode;

  factory UpdateFeedTypeDto.fromJson(Map<String, dynamic> json) => _$UpdateFeedTypeDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateFeedTypeDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

