//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_post_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_context_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportContextResponseDto {
  /// Returns a new [ReportContextResponseDto] instance.
  ReportContextResponseDto({

    required  this.type,

    required  this.id,

    required  this.title,
  });

      /// A listing or a buy request.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedPostType.unknownDefaultOpenApi,
  )


  final FeedPostType type;



      /// The post (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its title when the report was made: a listing’s title, or a buy request’s «مطلوب {quantity} {unit} {type}».
  @JsonKey(
    
    name: r'title',
    required: true,
    includeIfNull: false,
  )


  final String title;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReportContextResponseDto &&
      other.type == type &&
      other.id == id &&
      other.title == title;

    @override
    int get hashCode =>
        type.hashCode +
        id.hashCode +
        title.hashCode;

  factory ReportContextResponseDto.fromJson(Map<String, dynamic> json) => _$ReportContextResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReportContextResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

