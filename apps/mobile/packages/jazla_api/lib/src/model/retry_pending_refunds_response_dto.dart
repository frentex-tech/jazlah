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

    required  this.sent,

    required  this.failed,
  });

      /// Number of pending card refunds sent successfully in this pass.
          // minimum: 0
  @JsonKey(
    
    name: r'sent',
    required: true,
    includeIfNull: false,
  )


  final int sent;



      /// Number of pending card refunds that failed in this pass.
          // minimum: 0
  @JsonKey(
    
    name: r'failed',
    required: true,
    includeIfNull: false,
  )


  final int failed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RetryPendingRefundsResponseDto &&
      other.sent == sent &&
      other.failed == failed;

    @override
    int get hashCode =>
        sent.hashCode +
        failed.hashCode;

  factory RetryPendingRefundsResponseDto.fromJson(Map<String, dynamic> json) => _$RetryPendingRefundsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RetryPendingRefundsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

