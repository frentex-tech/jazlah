//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'next_payout_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class NextPayoutResponseDto {
  /// Returns a new [NextPayoutResponseDto] instance.
  NextPayoutResponseDto({

    required  this.date,

    required  this.amountHalalas,
  });

      /// The Riyadh day it is due: a scheduled payout’s day, else the next payout day.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// Its amount in halalas: a scheduled payout’s, else the positive balance now.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is NextPayoutResponseDto &&
      other.date == date &&
      other.amountHalalas == amountHalalas;

    @override
    int get hashCode =>
        date.hashCode +
        amountHalalas.hashCode;

  factory NextPayoutResponseDto.fromJson(Map<String, dynamic> json) => _$NextPayoutResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$NextPayoutResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

