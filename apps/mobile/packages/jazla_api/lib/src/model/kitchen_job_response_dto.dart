//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cooking_job_timestamps_response_dto.dart';
import 'package:jazla_api/src/model/cooking_courier_response_dto.dart';
import 'package:jazla_api/src/model/kitchen_board_column.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/cooking_job_item_response_dto.dart';
import 'package:jazla_api/src/model/cooking_job_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_job_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenJobResponseDto {
  /// Returns a new [KitchenJobResponseDto] instance.
  KitchenJobResponseDto({

    required  this.id,

    required  this.orderNumber,

    required  this.status,

    required  this.boardColumn,

    required  this.items,

    required  this.quantity,

    required  this.servings,

    required  this.dueAt,

    required  this.customerNotes,

    required  this.vendorName,

    required  this.occasionTypeName,

    required  this.meatCourier,

    required  this.courier,

    required  this.timestamps,

    required  this.lateMinutes,
  });

      /// The cooking job (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The order number (`JZ-yymmdd-nnnn`).
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: false,
  )


  final String orderNumber;



      /// Where the job is (§3).
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CookingJobStatus.unknownDefaultOpenApi,
  )


  final CookingJobStatus status;



      /// The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».
  @JsonKey(
    
    name: r'boardColumn',
    required: true,
    includeIfNull: true,
  unknownEnumValue: KitchenBoardColumn.unknownDefaultOpenApi,
  )


  final KitchenBoardColumn? boardColumn;



      /// The dishes to cook.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<CookingJobItemResponseDto> items;



      /// The sum of the item quantities.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// The sum of the item servings.
  @JsonKey(
    
    name: r'servings',
    required: true,
    includeIfNull: false,
  )


  final int servings;



      /// When it is due (UTC).
  @JsonKey(
    
    name: r'dueAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime dueAt;



      /// The customer’s note on the order; null for none.
  @JsonKey(
    
    name: r'customerNotes',
    required: true,
    includeIfNull: true,
  )


  final String? customerNotes;



      /// The store that sold the order (Jazlah).
  @JsonKey(
    
    name: r'vendorName',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto vendorName;



      /// The occasion type of an occasion order (عقيقة…); null for other orders.
  @JsonKey(
    
    name: r'occasionTypeName',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? occasionTypeName;



      /// Jazlah’s driver bringing the meat; null before it is sent.
  @JsonKey(
    
    name: r'meatCourier',
    required: true,
    includeIfNull: true,
  )


  final CookingCourierResponseDto? meatCourier;



      /// The customer shipment’s driver, once assigned; null before.
  @JsonKey(
    
    name: r'courier',
    required: true,
    includeIfNull: true,
  )


  final CookingCourierResponseDto? courier;



      /// When each step happened.
  @JsonKey(
    
    name: r'timestamps',
    required: true,
    includeIfNull: false,
  )


  final CookingJobTimestampsResponseDto timestamps;



      /// Whole minutes from `dueAt` to `readyAt`, at least 0 (0: «في الموعد»); null until ready, and on cancelled jobs.
  @JsonKey(
    
    name: r'lateMinutes',
    required: true,
    includeIfNull: true,
  )


  final int? lateMinutes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenJobResponseDto &&
      other.id == id &&
      other.orderNumber == orderNumber &&
      other.status == status &&
      other.boardColumn == boardColumn &&
      other.items == items &&
      other.quantity == quantity &&
      other.servings == servings &&
      other.dueAt == dueAt &&
      other.customerNotes == customerNotes &&
      other.vendorName == vendorName &&
      other.occasionTypeName == occasionTypeName &&
      other.meatCourier == meatCourier &&
      other.courier == courier &&
      other.timestamps == timestamps &&
      other.lateMinutes == lateMinutes;

    @override
    int get hashCode =>
        id.hashCode +
        orderNumber.hashCode +
        status.hashCode +
        (boardColumn == null ? 0 : boardColumn.hashCode) +
        items.hashCode +
        quantity.hashCode +
        servings.hashCode +
        dueAt.hashCode +
        (customerNotes == null ? 0 : customerNotes.hashCode) +
        vendorName.hashCode +
        (occasionTypeName == null ? 0 : occasionTypeName.hashCode) +
        (meatCourier == null ? 0 : meatCourier.hashCode) +
        (courier == null ? 0 : courier.hashCode) +
        timestamps.hashCode +
        (lateMinutes == null ? 0 : lateMinutes.hashCode);

  factory KitchenJobResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenJobResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenJobResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

