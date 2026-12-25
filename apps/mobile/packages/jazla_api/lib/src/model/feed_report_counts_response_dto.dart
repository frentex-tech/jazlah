//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_report_tab_counts_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_report_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedReportCountsResponseDto {
  /// Returns a new [FeedReportCountsResponseDto] instance.
  FeedReportCountsResponseDto({

    required  this.conversation,

    required  this.listing,

    required  this.buyRequest,
  });

      /// Conversation reports.
  @JsonKey(
    
    name: r'conversation',
    required: true,
    includeIfNull: false,
  )


  final FeedReportTabCountsResponseDto conversation;



      /// Listing reports.
  @JsonKey(
    
    name: r'listing',
    required: true,
    includeIfNull: false,
  )


  final FeedReportTabCountsResponseDto listing;



      /// Buy request reports.
  @JsonKey(
    
    name: r'buy_request',
    required: true,
    includeIfNull: false,
  )


  final FeedReportTabCountsResponseDto buyRequest;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedReportCountsResponseDto &&
      other.conversation == conversation &&
      other.listing == listing &&
      other.buyRequest == buyRequest;

    @override
    int get hashCode =>
        conversation.hashCode +
        listing.hashCode +
        buyRequest.hashCode;

  factory FeedReportCountsResponseDto.fromJson(Map<String, dynamic> json) => _$FeedReportCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedReportCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

