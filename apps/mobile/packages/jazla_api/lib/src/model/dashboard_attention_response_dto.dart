//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_attention_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardAttentionResponseDto {
  /// Returns a new [DashboardAttentionResponseDto] instance.
  DashboardAttentionResponseDto({

    required  this.openComplaints,

    required  this.lateShipments,

    required  this.payoutsAwaitingApproval,
  });

      /// Open customer complaints: every store’s complaints still pending (neither resolved nor rejected). Never null now; nullable kept for older clients.
  @JsonKey(
    
    name: r'openComplaints',
    required: true,
    includeIfNull: true,
  )


  final int? openComplaints;



      /// Late orders: still open (not delivered, collected, cancelled or returned, and not unpaid) with a fulfilment day before today.
  @JsonKey(
    
    name: r'lateShipments',
    required: true,
    includeIfNull: false,
  )


  final int lateShipments;



      /// Vendor payouts awaiting approval: every store’s payouts in status `scheduled` (held and paid ones excluded). Never null now; nullable kept for older clients.
  @JsonKey(
    
    name: r'payoutsAwaitingApproval',
    required: true,
    includeIfNull: true,
  )


  final int? payoutsAwaitingApproval;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardAttentionResponseDto &&
      other.openComplaints == openComplaints &&
      other.lateShipments == lateShipments &&
      other.payoutsAwaitingApproval == payoutsAwaitingApproval;

    @override
    int get hashCode =>
        (openComplaints == null ? 0 : openComplaints.hashCode) +
        lateShipments.hashCode +
        (payoutsAwaitingApproval == null ? 0 : payoutsAwaitingApproval.hashCode);

  factory DashboardAttentionResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardAttentionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardAttentionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

