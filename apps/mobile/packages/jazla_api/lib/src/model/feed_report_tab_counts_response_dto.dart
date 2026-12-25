//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_report_tab_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedReportTabCountsResponseDto {
  /// Returns a new [FeedReportTabCountsResponseDto] instance.
  FeedReportTabCountsResponseDto({

    required  this.open,

    required  this.inReview,

    required  this.closed,
  });

      /// Open reports «جديدة».
  @JsonKey(
    
    name: r'open',
    required: true,
    includeIfNull: false,
  )


  final int open;



      /// Reports in review «قيد المعالجة».
  @JsonKey(
    
    name: r'in_review',
    required: true,
    includeIfNull: false,
  )


  final int inReview;



      /// Closed reports «مغلقة»: `actioned` and `dismissed`.
  @JsonKey(
    
    name: r'closed',
    required: true,
    includeIfNull: false,
  )


  final int closed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedReportTabCountsResponseDto &&
      other.open == open &&
      other.inReview == inReview &&
      other.closed == closed;

    @override
    int get hashCode =>
        open.hashCode +
        inReview.hashCode +
        closed.hashCode;

  factory FeedReportTabCountsResponseDto.fromJson(Map<String, dynamic> json) => _$FeedReportTabCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedReportTabCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

