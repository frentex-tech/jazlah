//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/campaign_skipped_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'campaign_stats_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CampaignStatsResponseDto {
  /// Returns a new [CampaignStatsResponseDto] instance.
  CampaignStatsResponseDto({

    required  this.targeted,

    required  this.sent,

    required  this.failed,

    required  this.readCount,

    required  this.skipped,
  });

      /// Customers in the audience when sending started; 0 before.
  @JsonKey(
    
    name: r'targeted',
    required: true,
    includeIfNull: false,
  )


  final int targeted;



      /// Customers whose push reached at least one device.
  @JsonKey(
    
    name: r'sent',
    required: true,
    includeIfNull: false,
  )


  final int sent;



      /// Customers whose push failed on every device.
  @JsonKey(
    
    name: r'failed',
    required: true,
    includeIfNull: false,
  )


  final int failed;



      /// Customers who opened it in the inbox.
  @JsonKey(
    
    name: r'readCount',
    required: true,
    includeIfNull: false,
  )


  final int readCount;



      /// Customers in the audience who were not sent to, by reason. targeted = sent + failed + skipped + those still pending.
  @JsonKey(
    
    name: r'skipped',
    required: true,
    includeIfNull: false,
  )


  final CampaignSkippedResponseDto skipped;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignStatsResponseDto &&
      other.targeted == targeted &&
      other.sent == sent &&
      other.failed == failed &&
      other.readCount == readCount &&
      other.skipped == skipped;

    @override
    int get hashCode =>
        targeted.hashCode +
        sent.hashCode +
        failed.hashCode +
        readCount.hashCode +
        skipped.hashCode;

  factory CampaignStatsResponseDto.fromJson(Map<String, dynamic> json) => _$CampaignStatsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignStatsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

