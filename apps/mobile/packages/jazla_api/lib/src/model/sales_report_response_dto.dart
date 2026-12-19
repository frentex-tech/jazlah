//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/sales_report_row_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'sales_report_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SalesReportResponseDto {
  /// Returns a new [SalesReportResponseDto] instance.
  SalesReportResponseDto({

    required  this.rows,

    required  this.total,
  });

      /// The rows: every day of the range in order, or every store with sales, most first.
  @JsonKey(
    
    name: r'rows',
    required: true,
    includeIfNull: false,
  )


  final List<SalesReportRowResponseDto> rows;



      /// The whole range (`key` `total`, no store).
  @JsonKey(
    
    name: r'total',
    required: true,
    includeIfNull: false,
  )


  final SalesReportRowResponseDto total;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SalesReportResponseDto &&
      other.rows == rows &&
      other.total == total;

    @override
    int get hashCode =>
        rows.hashCode +
        total.hashCode;

  factory SalesReportResponseDto.fromJson(Map<String, dynamic> json) => _$SalesReportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SalesReportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

