//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/error_response_dto.dart';
import 'package:jazla_api/src/model/public_adha_season_response_dto.dart';
import 'package:jazla_api/src/model/public_adha_vendor_days_response_dto.dart';

class PublicAdhaApi {

  final Dio _dio;

  const PublicAdhaApi(this._dio);

  /// The Eid al-Adha season
  /// Customer app: the active season, its booking &#x60;phase&#x60; and days with their slots (no capacity: it is per vendor). Read from the database on each request (cache it at most 60 s). No sign-in needed. NOT_FOUND with no active season and FEATURE_DISABLED while &#x60;features.adha&#x60; is off: hide the seasonal UI.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [PublicAdhaSeasonResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<PublicAdhaSeasonResponseDto>> publicGetAdhaSeason({ 
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/adha-season';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    PublicAdhaSeasonResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<PublicAdhaSeasonResponseDto, PublicAdhaSeasonResponseDto>(rawData, 'PublicAdhaSeasonResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<PublicAdhaSeasonResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// A vendor’s Eid al-Adha days
  /// Customer app and website, the Adha product page’s day picker, before anything is in the cart: each season day for &#x60;vendorId&#x60; with its slots’ capacity and &#x60;remaining&#x60; carcasses (live, not cached; the reservation when placing has the final word), whether it can be booked (not when full, &#x60;phase&#x60; &#x60;closed&#x60; or past &#x60;cutoffs.adha&#x60;), and the cuts the vendor’s visible Adha products offer (only &#x60;productId&#x60;’s when sent) with whether the day allows each. No sign-in needed. NOT_FOUND with no active season, a vendor not active, or a &#x60;productId&#x60; not among its visible Adha products (none is while &#x60;phase&#x60; is &#x60;closed&#x60;: without &#x60;productId&#x60; the days then answer, all unavailable, with no cuts); FEATURE_DISABLED while &#x60;features.adha&#x60; is off.
  ///
  /// Parameters:
  /// * [vendorId] - The vendor (UUID); required. Missing or not a UUID: VALIDATION_FAILED. Not an active vendor: NOT_FOUND.
  /// * [productId] - One of the vendor’s visible Adha products (UUID): `cuts` are then its own. Not a UUID: VALIDATION_FAILED; not such a product (none is while the phase is closed): NOT_FOUND.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [PublicAdhaVendorDaysResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<PublicAdhaVendorDaysResponseDto>> publicListAdhaVendorDays({ 
    required String vendorId,
    String? productId,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/adha-season/days';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      r'vendorId': vendorId,
      if (productId != null) r'productId': productId,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    PublicAdhaVendorDaysResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<PublicAdhaVendorDaysResponseDto, PublicAdhaVendorDaysResponseDto>(rawData, 'PublicAdhaVendorDaysResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<PublicAdhaVendorDaysResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

}
