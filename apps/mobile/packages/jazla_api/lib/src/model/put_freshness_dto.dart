//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'put_freshness_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PutFreshnessDto {
  /// Returns a new [PutFreshnessDto] instance.
  PutFreshnessDto({

    required  this.slaughteredAt,

    required  this.mediaIds,

     this.vetName,

     this.vetStampMediaId,
  });

      /// Actual slaughter time with timezone, not in the future. Must match the time saved when preparation started.
  @JsonKey(
    
    name: r'slaughteredAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime slaughteredAt;



      /// 0–10 confirmed private freshness.media files owned by this uploader. Photos or video up to 30 seconds and 30 MiB.
  @JsonKey(
    
    name: r'mediaIds',
    required: true,
    includeIfNull: false,
  )


  final Set<String> mediaIds;



      /// Veterinarian name; omit to clear.
  @JsonKey(
    
    name: r'vetName',
    required: false,
    includeIfNull: false,
  )


  final String? vetName;



      /// Confirmed private freshness.vet-stamp image owned by this uploader; omit to clear.
  @JsonKey(
    
    name: r'vetStampMediaId',
    required: false,
    includeIfNull: false,
  )


  final String? vetStampMediaId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PutFreshnessDto &&
      other.slaughteredAt == slaughteredAt &&
      other.mediaIds == mediaIds &&
      other.vetName == vetName &&
      other.vetStampMediaId == vetStampMediaId;

    @override
    int get hashCode =>
        slaughteredAt.hashCode +
        mediaIds.hashCode +
        vetName.hashCode +
        vetStampMediaId.hashCode;

  factory PutFreshnessDto.fromJson(Map<String, dynamic> json) => _$PutFreshnessDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PutFreshnessDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

