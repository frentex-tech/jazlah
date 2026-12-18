//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_contribution_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'charity_contribution_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharityContributionPageResponseDto {
  /// Returns a new [CharityContributionPageResponseDto] instance.
  CharityContributionPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The contributions on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<CharityContributionResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharityContributionPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory CharityContributionPageResponseDto.fromJson(Map<String, dynamic> json) => _$CharityContributionPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharityContributionPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

