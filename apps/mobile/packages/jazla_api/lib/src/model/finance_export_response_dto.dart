//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'finance_export_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FinanceExportResponseDto {
  /// Returns a new [FinanceExportResponseDto] instance.
  FinanceExportResponseDto({

    required  this.fileName,

    required  this.content,
  });

      /// A file name to save it under.
  @JsonKey(
    
    name: r'fileName',
    required: true,
    includeIfNull: false,
  )


  final String fileName;



      /// The CSV text: UTF-8 with a BOM (Excel shows Arabic), a header row, CRLF line ends; amounts in halalas, times in Riyadh; a cell starting with `=`, `+`, `-` or `@` is prefixed with `'`.
  @JsonKey(
    
    name: r'content',
    required: true,
    includeIfNull: false,
  )


  final String content;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FinanceExportResponseDto &&
      other.fileName == fileName &&
      other.content == content;

    @override
    int get hashCode =>
        fileName.hashCode +
        content.hashCode;

  factory FinanceExportResponseDto.fromJson(Map<String, dynamic> json) => _$FinanceExportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FinanceExportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

