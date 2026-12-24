//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adha_export_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaExportResponseDto {
  /// Returns a new [AdhaExportResponseDto] instance.
  AdhaExportResponseDto({

    required  this.fileName,

    required  this.content,
  });

      /// A file name to save it under: `jazlah-adha-<date>[-<first 8 characters of the vendor id>].csv`.
  @JsonKey(
    
    name: r'fileName',
    required: true,
    includeIfNull: false,
  )


  final String fileName;



      /// The CSV text: UTF-8 with a BOM, CRLF line ends, a header row, then one row per order line by slot start and order number (orders not cancelled; an unpaid order past its expiry left out).
  @JsonKey(
    
    name: r'content',
    required: true,
    includeIfNull: false,
  )


  final String content;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaExportResponseDto &&
      other.fileName == fileName &&
      other.content == content;

    @override
    int get hashCode =>
        fileName.hashCode +
        content.hashCode;

  factory AdhaExportResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaExportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaExportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

