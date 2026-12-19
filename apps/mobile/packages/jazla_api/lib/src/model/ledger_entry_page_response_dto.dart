//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/ledger_entry_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'ledger_entry_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LedgerEntryPageResponseDto {
  /// Returns a new [LedgerEntryPageResponseDto] instance.
  LedgerEntryPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The ledger entries on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<LedgerEntryResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LedgerEntryPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory LedgerEntryPageResponseDto.fromJson(Map<String, dynamic> json) => _$LedgerEntryPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LedgerEntryPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

