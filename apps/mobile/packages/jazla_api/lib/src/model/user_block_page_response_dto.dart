//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/user_block_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'user_block_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UserBlockPageResponseDto {
  /// Returns a new [UserBlockPageResponseDto] instance.
  UserBlockPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The blocks on this page (`blocked: true`).
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<UserBlockResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UserBlockPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory UserBlockPageResponseDto.fromJson(Map<String, dynamic> json) => _$UserBlockPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UserBlockPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

