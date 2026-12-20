//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'campaign_skipped_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CampaignSkippedResponseDto {
  /// Returns a new [CampaignSkippedResponseDto] instance.
  CampaignSkippedResponseDto({

    required  this.dailyCap,

    required  this.noConsent,

    required  this.unreachable,
  });

      /// Customers who already had a campaign that Riyadh day (one campaign a day each).
  @JsonKey(
    
    name: r'dailyCap',
    required: true,
    includeIfNull: false,
  )


  final int dailyCap;



      /// Customers who withdrew marketing consent after sending started.
  @JsonKey(
    
    name: r'noConsent',
    required: true,
    includeIfNull: false,
  )


  final int noConsent;



      /// Customers no longer reachable when their batch went out: blocked, deleted, made staff, or an App Review account.
  @JsonKey(
    
    name: r'unreachable',
    required: true,
    includeIfNull: false,
  )


  final int unreachable;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignSkippedResponseDto &&
      other.dailyCap == dailyCap &&
      other.noConsent == noConsent &&
      other.unreachable == unreachable;

    @override
    int get hashCode =>
        dailyCap.hashCode +
        noConsent.hashCode +
        unreachable.hashCode;

  factory CampaignSkippedResponseDto.fromJson(Map<String, dynamic> json) => _$CampaignSkippedResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignSkippedResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

