//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/error_response_dto.dart';
import 'package:jazla_api/src/model/feed_buy_request_board_response_dto.dart';
import 'package:jazla_api/src/model/feed_buy_request_response_dto.dart';
import 'package:jazla_api/src/model/feed_buy_request_sort.dart';
import 'package:jazla_api/src/model/feed_cities_response_dto.dart';
import 'package:jazla_api/src/model/feed_listing_page_response_dto.dart';
import 'package:jazla_api/src/model/feed_listing_response_dto.dart';
import 'package:jazla_api/src/model/feed_types_response_dto.dart';

class PublicFeedApi {

  final Dio _dio;

  const PublicFeedApi(this._dio);

  /// A buy request
  /// Customer app, «تفاصيل الطلب» for a guest: an open request that is not expired. Otherwise FEED_BUY_REQUEST_NOT_FOUND with &#x60;details.reason&#x60;: &#x60;closed&#x60;, &#x60;expired&#x60;, &#x60;removed&#x60;, or null for an unknown id.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FeedBuyRequestResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FeedBuyRequestResponseDto>> publicGetFeedBuyRequest({ 
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/feed/buy-requests/{id}'.replaceAll('{' r'id' '}', id.toString());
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

    FeedBuyRequestResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FeedBuyRequestResponseDto, FeedBuyRequestResponseDto>(rawData, 'FeedBuyRequestResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FeedBuyRequestResponseDto>(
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

  /// A feed listing
  /// Customer app, «تفاصيل الإعلان» for a guest: a live listing only, without the seller&#39;s phone. Otherwise FEED_LISTING_NOT_FOUND with &#x60;details.reason&#x60;: &#x60;removed&#x60; or &#x60;deleted&#x60; (show «تفاصيل الإعلان · محذوف»), &#x60;expired&#x60; or &#x60;paused&#x60; («الإعلان غير متاح»), or null for an unknown id. Each answer counts a view.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [near] - The caller's point as `lat,lng` in degrees, inside Saudi Arabia (lat 16–33, lng 34–56): adds `distanceKm`. VALIDATION_FAILED (`isFeedNear`) otherwise.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FeedListingResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FeedListingResponseDto>> publicGetFeedListing({ 
    required String id,
    String? near,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/feed/listings/{id}'.replaceAll('{' r'id' '}', id.toString());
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
      if (near != null) r'near': near,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    FeedListingResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FeedListingResponseDto, FeedListingResponseDto>(rawData, 'FeedListingResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FeedListingResponseDto>(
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

  /// The buy-request board
  /// Customer app, «طلبات الشراء» (the home screen’s with &#x60;limit&#x3D;2&#x60;): open requests that are not expired, filtered, newest first or &#x60;nearest&#x60; to &#x60;near&#x60; (requests without a location last), with &#x60;totalCount&#x60;. The location is rounded (D-5) and the requester shows by first name (D-4). VALIDATION_FAILED for a bad filter, &#x60;nearest&#x60; without &#x60;near&#x60; (&#x60;near&#x60;), or a cursor of another query (&#x60;cursor&#x60;).
  ///
  /// Parameters:
  /// * [near] - The caller's point as `lat,lng` in degrees, inside Saudi Arabia (lat 16–33, lng 34–56): adds `distanceKm`. VALIDATION_FAILED (`isFeedNear`) otherwise.
  /// * [typeId] - Only this feed type.
  /// * [city] - Only this city, exactly as written.
  /// * [sort] - `newest` (default) by `createdAt`, or `nearest` to `near` (VALIDATION_FAILED on `near` without it); requests without a location sort last. Ties by id.
  /// * [cursor] - The `nextCursor` of the previous page, with the same filters and sort (another query’s cursor is VALIDATION_FAILED on `cursor`). Opaque.
  /// * [limit] - How many items to return, 1 to 50.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FeedBuyRequestBoardResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FeedBuyRequestBoardResponseDto>> publicListFeedBuyRequests({ 
    String? near,
    String? typeId,
    String? city,
    FeedBuyRequestSort? sort,
    String? cursor,
    num? limit = 20,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/feed/buy-requests';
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
      if (near != null) r'near': near,
      if (typeId != null) r'typeId': typeId,
      if (city != null) r'city': city,
      if (sort != null) r'sort': sort,
      if (cursor != null) r'cursor': cursor,
      if (limit != null) r'limit': limit,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    FeedBuyRequestBoardResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FeedBuyRequestBoardResponseDto, FeedBuyRequestBoardResponseDto>(rawData, 'FeedBuyRequestBoardResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FeedBuyRequestBoardResponseDto>(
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

  /// Feed cities
  /// Customer app, the city filter and the post form’s city picker: the coverage cities first, then the other cities live listings and open buy requests use. Cached for 60 seconds. FEATURE_DISABLED while the &#x60;feed&#x60; flag is off.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FeedCitiesResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FeedCitiesResponseDto>> publicListFeedCities({ 
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/feed/cities';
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

    FeedCitiesResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FeedCitiesResponseDto, FeedCitiesResponseDto>(rawData, 'FeedCitiesResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FeedCitiesResponseDto>(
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

  /// Browse feed listings
  /// Customer app, «سوق الأعلاف» and «إعلانات قريبة منك» (&#x60;sort&#x3D;nearest&amp;limit&#x3D;3&#x60;): live listings only (&#x60;active&#x60;, not past &#x60;expiresAt&#x60;), filtered and sorted, with &#x60;totalCount&#x60; for «عرض 24 إعلانًا». The location is rounded (D-5). VALIDATION_FAILED for a bad filter, &#x60;priceMin &gt; priceMax&#x60; (&#x60;priceMax&#x60;), &#x60;nearest&#x60; without &#x60;near&#x60; (&#x60;near&#x60;), or a cursor of another query (&#x60;cursor&#x60;).
  ///
  /// Parameters:
  /// * [near] - The caller's point as `lat,lng` in degrees, inside Saudi Arabia (lat 16–33, lng 34–56): adds `distanceKm`. VALIDATION_FAILED (`isFeedNear`) otherwise.
  /// * [typeId] - Only this type.
  /// * [city] - Only this city, exactly.
  /// * [priceMin] - The lowest unit price in halalas, inclusive.
  /// * [priceMax] - The highest unit price in halalas, inclusive; not below `priceMin`.
  /// * [deliveryAvailable] - `true`: only listings with delivery.
  /// * [q] - Words in the title, description, seller name or type name (AR or EN), any case.
  /// * [sort] - `newest` (default), `nearest` (needs `near`), `price_asc` or `price_desc`; ties by id.
  /// * [cursor] - The `nextCursor` of the previous page, with the same filters and sort; VALIDATION_FAILED on `cursor` otherwise.
  /// * [limit] - How many items to return, 1 to 50.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FeedListingPageResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FeedListingPageResponseDto>> publicListFeedListings({ 
    String? near,
    String? typeId,
    String? city,
    int? priceMin,
    int? priceMax,
    String? deliveryAvailable,
    String? q,
    String? sort,
    String? cursor,
    num? limit = 20,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/feed/listings';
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
      if (near != null) r'near': near,
      if (typeId != null) r'typeId': typeId,
      if (city != null) r'city': city,
      if (priceMin != null) r'priceMin': priceMin,
      if (priceMax != null) r'priceMax': priceMax,
      if (deliveryAvailable != null) r'deliveryAvailable': deliveryAvailable,
      if (q != null) r'q': q,
      if (sort != null) r'sort': sort,
      if (cursor != null) r'cursor': cursor,
      if (limit != null) r'limit': limit,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    FeedListingPageResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FeedListingPageResponseDto, FeedListingPageResponseDto>(rawData, 'FeedListingPageResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FeedListingPageResponseDto>(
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

  /// Feed types
  /// Customer app, «سوق الأعلاف»: the type chips and filters, guests included. Hidden types are left out. FEATURE_DISABLED while the &#x60;feed&#x60; flag is off.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FeedTypesResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FeedTypesResponseDto>> publicListFeedTypes({ 
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/public/feed/types';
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

    FeedTypesResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FeedTypesResponseDto, FeedTypesResponseDto>(rawData, 'FeedTypesResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FeedTypesResponseDto>(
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
