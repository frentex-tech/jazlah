//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/admin_dashboard_kpis_response_dto.dart';
import 'package:jazla_api/src/model/admin_dashboard_overview_response_dto.dart';
import 'package:jazla_api/src/model/error_response_dto.dart';

class AdminDashboardApi {

  final Dio _dio;

  const AdminDashboardApi(this._dio);

  /// KPIs over a range
  /// Admin dashboard, reports: orders, sales net of refunds, new customers, cash-on-delivery share and top products over a range of Riyadh days. Refunds are those completed in the range; product sales are line totals (refunds are per order). Definitions: docs/frontend/dashboard.md.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; at most 366 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AdminDashboardKpisResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AdminDashboardKpisResponseDto>> adminGetDashboardKpis({ 
    required DateTime from,
    required DateTime to,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/dashboard/kpis';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      r'from': from,
      r'to': to,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AdminDashboardKpisResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<AdminDashboardKpisResponseDto, AdminDashboardKpisResponseDto>(rawData, 'AdminDashboardKpisResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AdminDashboardKpisResponseDto>(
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

  /// Dashboard overview
  /// Admin dashboard, home (لوحة المعلومات): today’s orders, sales, average order value and on-time delivery against yesterday, orders per day over the window, today’s orders by status group, the five best-selling stores of the window and the attention counts, over every store. Riyadh days; amounts in halalas. Definitions: docs/frontend/dashboard.md.
  ///
  /// Parameters:
  /// * [range] - The window of `ordersPerDay` and `topVendors`: the last 7, 14 or 30 Riyadh days, today included. Default `7d`. The today/yesterday figures do not depend on it.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [AdminDashboardOverviewResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<AdminDashboardOverviewResponseDto>> adminGetDashboardOverview({ 
    String? range = '7d',
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/dashboard/overview';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      if (range != null) r'range': range,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    AdminDashboardOverviewResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<AdminDashboardOverviewResponseDto, AdminDashboardOverviewResponseDto>(rawData, 'AdminDashboardOverviewResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<AdminDashboardOverviewResponseDto>(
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
