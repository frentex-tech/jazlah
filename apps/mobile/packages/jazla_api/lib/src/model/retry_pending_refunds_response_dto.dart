//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'retry_pending_refunds_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RetryPendingRefundsResponseDto {
  /// Returns a new [RetryPendingRefundsResponseDto] instance.
  RetryPendingRefundsResponseDto({

    required  this.processed,
  });

          // minimum: 0
  @JsonKey(
    
    name: r'processed',
    required: true,
    includeIfNull: false,
  )


  final int processed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RetryPendingRefundsResponseDto &&
      other.processed == processed;

    @override
    int get hashCode =>
        processed.hashCode;

  factory RetryPendingRefundsResponseDto.fromJson(Map<String, dynamic> json) => _$RetryPendingRefundsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RetryPendingRefundsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

