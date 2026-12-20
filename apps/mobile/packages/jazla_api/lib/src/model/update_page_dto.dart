//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_page_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdatePageDto {
  /// Returns a new [UpdatePageDto] instance.
  UpdatePageDto({

    required  this.contentAr,

    required  this.contentEn,
  });

      /// Arabic markdown, 1 to 50000 characters after trimming.
  @JsonKey(
    
    name: r'contentAr',
    required: true,
    includeIfNull: false,
  )


  final String contentAr;



      /// English markdown, 1 to 50000 characters after trimming.
  @JsonKey(
    
    name: r'contentEn',
    required: true,
    includeIfNull: false,
  )


  final String contentEn;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdatePageDto &&
      other.contentAr == contentAr &&
      other.contentEn == contentEn;

    @override
    int get hashCode =>
        contentAr.hashCode +
        contentEn.hashCode;

  factory UpdatePageDto.fromJson(Map<String, dynamic> json) => _$UpdatePageDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdatePageDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

