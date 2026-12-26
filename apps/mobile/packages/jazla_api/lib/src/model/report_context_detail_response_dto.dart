//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_post_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'report_context_detail_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReportContextDetailResponseDto {
  /// Returns a new [ReportContextDetailResponseDto] instance.
  ReportContextDetailResponseDto({

    required  this.type,

    required  this.id,

    required  this.title,

    required  this.status,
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



      /// The post’s status now (feed.md), e.g. `removed` for «الإعلان محذوف»; null when the post is gone.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: true,
  )


  final String? status;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReportContextDetailResponseDto &&
      other.type == type &&
      other.id == id &&
      other.title == title &&
      other.status == status;

    @override
    int get hashCode =>
        type.hashCode +
        id.hashCode +
        title.hashCode +
        (status == null ? 0 : status.hashCode);

  factory ReportContextDetailResponseDto.fromJson(Map<String, dynamic> json) => _$ReportContextDetailResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReportContextDetailResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

