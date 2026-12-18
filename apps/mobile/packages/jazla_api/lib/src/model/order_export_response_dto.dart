//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'order_export_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderExportResponseDto {
  /// Returns a new [OrderExportResponseDto] instance.
  OrderExportResponseDto({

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



      /// The CSV text, UTF-8 with a header row; amounts in halalas, times in Riyadh.
  @JsonKey(
    
    name: r'content',
    required: true,
    includeIfNull: false,
  )


  final String content;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderExportResponseDto &&
      other.fileName == fileName &&
      other.content == content;

    @override
    int get hashCode =>
        fileName.hashCode +
        content.hashCode;

  factory OrderExportResponseDto.fromJson(Map<String, dynamic> json) => _$OrderExportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderExportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

