//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_occasion_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOccasionCountsResponseDto {
  /// Returns a new [AdminOccasionCountsResponseDto] instance.
  AdminOccasionCountsResponseDto({

    required  this.needsQuote,

    required  this.quoted,

    required  this.accepted,

    required  this.depositPaid,

    required  this.scheduled,

    required  this.fulfilled,

    required  this.cancelled,

    required  this.expired,

    required  this.balanceOverdue,
  });

      /// Requests awaiting a quote.
  @JsonKey(
    
    name: r'needs_quote',
    required: true,
    includeIfNull: false,
  )


  final int needsQuote;



      /// Requests quoted.
  @JsonKey(
    
    name: r'quoted',
    required: true,
    includeIfNull: false,
  )


  final int quoted;



      /// Requests accepted.
  @JsonKey(
    
    name: r'accepted',
    required: true,
    includeIfNull: false,
  )


  final int accepted;



      /// Requests with the deposit paid.
  @JsonKey(
    
    name: r'deposit_paid',
    required: true,
    includeIfNull: false,
  )


  final int depositPaid;



      /// Requests confirmed.
  @JsonKey(
    
    name: r'scheduled',
    required: true,
    includeIfNull: false,
  )


  final int scheduled;



      /// Requests delivered.
  @JsonKey(
    
    name: r'fulfilled',
    required: true,
    includeIfNull: false,
  )


  final int fulfilled;



      /// Requests cancelled.
  @JsonKey(
    
    name: r'cancelled',
    required: true,
    includeIfNull: false,
  )


  final int cancelled;



      /// Requests whose quote expired.
  @JsonKey(
    
    name: r'expired',
    required: true,
    includeIfNull: false,
  )


  final int expired;



      /// Requests whose balance is past due: `deposit_paid`, marked overdue at `balanceDueAt`.
  @JsonKey(
    
    name: r'balanceOverdue',
    required: true,
    includeIfNull: false,
  )


  final int balanceOverdue;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminOccasionCountsResponseDto &&
      other.needsQuote == needsQuote &&
      other.quoted == quoted &&
      other.accepted == accepted &&
      other.depositPaid == depositPaid &&
      other.scheduled == scheduled &&
      other.fulfilled == fulfilled &&
      other.cancelled == cancelled &&
      other.expired == expired &&
      other.balanceOverdue == balanceOverdue;

    @override
    int get hashCode =>
        needsQuote.hashCode +
        quoted.hashCode +
        accepted.hashCode +
        depositPaid.hashCode +
        scheduled.hashCode +
        fulfilled.hashCode +
        cancelled.hashCode +
        expired.hashCode +
        balanceOverdue.hashCode;

  factory AdminOccasionCountsResponseDto.fromJson(Map<String, dynamic> json) => _$AdminOccasionCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOccasionCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

