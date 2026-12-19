//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'send_campaign_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SendCampaignDto {
  /// Returns a new [SendCampaignDto] instance.
  SendCampaignDto({

     this.scheduledAt,
  });

      /// When to send it (UTC), in the future; left out: now. A time in the quiet hours (23:00–09:00 Riyadh) moves to 09:00.
  @JsonKey(
    
    name: r'scheduledAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? scheduledAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SendCampaignDto &&
      other.scheduledAt == scheduledAt;

    @override
    int get hashCode =>
        scheduledAt.hashCode;

  factory SendCampaignDto.fromJson(Map<String, dynamic> json) => _$SendCampaignDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SendCampaignDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

