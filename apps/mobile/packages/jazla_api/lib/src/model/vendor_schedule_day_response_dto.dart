//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'vendor_schedule_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorScheduleDayResponseDto {
  /// Returns a new [VendorScheduleDayResponseDto] instance.
  VendorScheduleDayResponseDto({

    required  this.date,

    required  this.isOpen,

    required  this.isException,

    required  this.platformClosed,

    required  this.ordersBooked,

    required  this.ordersLimit,
  });

      /// The day, Riyadh calendar `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// Whether the store works that day, as the store set it.
  @JsonKey(
    
    name: r'isOpen',
    required: true,
    includeIfNull: false,
  )


  final bool isOpen;



      /// Whether the day was set by itself, against the week.
  @JsonKey(
    
    name: r'isException',
    required: true,
    includeIfNull: false,
  )


  final bool isException;



      /// What the platform itself closed that day, whatever the store set; null: nothing.
  @JsonKey(
    
    name: r'platformClosed',
    required: true,
    includeIfNull: true,
  unknownEnumValue: VendorScheduleDayResponseDtoPlatformClosedEnum.unknownDefaultOpenApi,
  )


  final VendorScheduleDayResponseDtoPlatformClosedEnum? platformClosed;



      /// Orders already booked for the day.
  @JsonKey(
    
    name: r'ordersBooked',
    required: true,
    includeIfNull: false,
  )


  final int ordersBooked;



      /// The most orders the day takes: the lower of the store’s own limit and the admin’s.
  @JsonKey(
    
    name: r'ordersLimit',
    required: true,
    includeIfNull: false,
  )


  final int ordersLimit;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorScheduleDayResponseDto &&
      other.date == date &&
      other.isOpen == isOpen &&
      other.isException == isException &&
      other.platformClosed == platformClosed &&
      other.ordersBooked == ordersBooked &&
      other.ordersLimit == ordersLimit;

    @override
    int get hashCode =>
        date.hashCode +
        isOpen.hashCode +
        isException.hashCode +
        (platformClosed == null ? 0 : platformClosed.hashCode) +
        ordersBooked.hashCode +
        ordersLimit.hashCode;

  factory VendorScheduleDayResponseDto.fromJson(Map<String, dynamic> json) => _$VendorScheduleDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorScheduleDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// What the platform itself closed that day, whatever the store set; null: nothing.
enum VendorScheduleDayResponseDtoPlatformClosedEnum {
    /// What the platform itself closed that day, whatever the store set; null: nothing.
@JsonValue(r'delivery')
delivery(r'delivery'),
    /// What the platform itself closed that day, whatever the store set; null: nothing.
@JsonValue(r'pickup')
pickup(r'pickup'),
    /// What the platform itself closed that day, whatever the store set; null: nothing.
@JsonValue(r'both')
both(r'both'),
    /// What the platform itself closed that day, whatever the store set; null: nothing.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VendorScheduleDayResponseDtoPlatformClosedEnum(this.value);

final String value;

@override
String toString() => value;
}


