export type HttpTransportBody = Record<string, any> | BodyInit;

export type HttpTransportErrorTransformer = (reason: unknown) => any;

/**
 * Extension of the standard `HeadersInit`, allowing `null` or
 * `undefined` in the array and object formats to signal temporary
 * header deletion while performing a single request.
 */
export type HttpTransportHeadersInit =
  | [string, string | undefined | null][]
  | Record<string, string | undefined | null>
  | Headers;

export type HttpTransportResponseTransformer = (r: Response) => any;

export type HttpTransportOptions<
  RTransformer extends HttpTransportResponseTransformer = (
    r: Response,
  ) => Response,
  ETransformer extends HttpTransportErrorTransformer = (
    reason: unknown,
  ) => never,
> = {
  baseURL: string;
  errorTransformer?: ETransformer;
  fetch?: typeof globalThis.fetch;
  headers?: HeadersInit;
  responseTransformer?: RTransformer;
};

export type HttpTransportRequestOptions = {
  headers?: HttpTransportHeadersInit | HeadersInit;
  signal?: AbortSignal;
};

export type HttpTransportSearchParams = Record<string, any> | URLSearchParams;

type Method = "DELETE" | "GET" | "HEAD" | "PATCH" | "POST" | "PUT";

const isObject = (v: any): v is Record<string, any> =>
  Object.prototype.toString.call(v) === "[object Object]";

function mergeHeaders(
  commonHeaders: Headers,
  userHeaders: HttpTransportHeadersInit | HeadersInit,
): Headers {
  const result = new Headers(commonHeaders);
  const entries =
    userHeaders instanceof Headers
      ? userHeaders.entries()
      : Array.isArray(userHeaders)
        ? userHeaders
        : Object.entries(userHeaders);

  for (const [key, value] of entries) {
    if (value === null || value === undefined) {
      result.delete(key);
    } else {
      result.set(key, value);
    }
  }

  return result;
}

/**
 * Transforms a `Response` into a `Promise` that resolves
 * with the `Response` itself if its status is ok, and
 * rejects with an `Error` otherwise.
 */
export const failureToRejection = (response: Response): Promise<Response> =>
  response.ok
    ? Promise.resolve(response)
    : Promise.reject(
        new Error(
          `HTTP Request failed with status ${response.status}: ${response.statusText}`,
          {
            cause: response,
          },
        ),
      );

/**
 * A small `fetch` wrapper bound to a base URL and a set of common headers.
 *
 * Headers passed in the options of a request method are merged with the
 * transport headers for that call. Note that:
 * - existing header values will be replaced (not appended)
 * - setting an header value to `null` or `undefined`
 *   will delete the corresponding header, if present
 */
export class HttpTransport<
  RTransformer extends HttpTransportResponseTransformer = (
    r: Response,
  ) => Response,
  ETransformer extends HttpTransportErrorTransformer = (
    reason: unknown,
  ) => never,
> {
  #baseURL: string;
  #errorTransformer?: HttpTransportErrorTransformer;
  #fetchImplementation?: typeof globalThis.fetch;
  #headers: Headers;
  #responseTransformer: HttpTransportResponseTransformer;

  constructor(options: HttpTransportOptions<RTransformer, ETransformer>) {
    const { baseURL } = options;

    this.#baseURL = baseURL.endsWith("/") ? baseURL : `${baseURL}/`;
    this.#headers = new Headers(options.headers);
    this.#errorTransformer = options.errorTransformer;
    this.#fetchImplementation = options.fetch;
    this.#responseTransformer =
      options.responseTransformer ?? ((response) => response);
  }

  async #fetch(
    method: Method,
    endpoint: string,
    params?: HttpTransportSearchParams,
    body?: HttpTransportBody | null,
    options: HttpTransportRequestOptions = {},
  ): Promise<Awaited<ReturnType<RTransformer> | ReturnType<ETransformer>>> {
    endpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;

    const { headers, signal } = options;
    const url = new URL(endpoint, this.#baseURL);

    if (params) {
      url.search = new URLSearchParams(params).toString();
    }

    const fetchImplementation = this.#fetchImplementation ?? globalThis.fetch;
    const init = {
      body: isObject(body) ? JSON.stringify(body) : body,
      headers: headers ? mergeHeaders(this.#headers, headers) : this.#headers,
      method,
      signal,
    };
    const result = fetchImplementation(
      url,
      Object.fromEntries(
        Object.entries(init).filter(([, value]) => value !== undefined),
      ),
    ).then(this.#responseTransformer);

    return this.#errorTransformer
      ? result.catch(this.#errorTransformer)
      : result;
  }

  /**
   * Appends a value to an existing HTTP Header or creates the
   * header if doesn't exist.
   */
  appendHeader(name: string, value: string): this {
    this.#headers.append(name, value);

    return this;
  }

  /** Performs a DELETE request. */
  delete(
    endpoint: string,
    params?: HttpTransportSearchParams,
    options?: HttpTransportRequestOptions,
  ) {
    return this.#fetch("DELETE", endpoint, params, undefined, options);
  }

  /** Deletes an HTTP header. */
  deleteHeader(name: string): this {
    this.#headers.delete(name);

    return this;
  }

  /** Performs a GET request. */
  get(
    endpoint: string,
    params?: HttpTransportSearchParams,
    options?: HttpTransportRequestOptions,
  ) {
    return this.#fetch("GET", endpoint, params, undefined, options);
  }

  /** Performs a HEAD request. */
  head(
    endpoint: string,
    params?: HttpTransportSearchParams,
    options?: HttpTransportRequestOptions,
  ) {
    return this.#fetch("HEAD", endpoint, params, undefined, options);
  }

  /** Performs a PATCH request. */
  patch(
    endpoint: string,
    params?: HttpTransportSearchParams,
    body?: HttpTransportBody | null,
    options?: HttpTransportRequestOptions,
  ) {
    return this.#fetch("PATCH", endpoint, params, body, options);
  }

  /** Performs a POST request. */
  post(
    endpoint: string,
    params?: HttpTransportSearchParams,
    body?: HttpTransportBody | null,
    options?: HttpTransportRequestOptions,
  ) {
    return this.#fetch("POST", endpoint, params, body, options);
  }

  /** Performs a PUT request. */
  put(
    endpoint: string,
    params?: HttpTransportSearchParams,
    body?: HttpTransportBody | null,
    options?: HttpTransportRequestOptions,
  ) {
    return this.#fetch("PUT", endpoint, params, body, options);
  }

  /** Sets or replace a HTTP header. */
  setHeader(name: string, value: string): this {
    this.#headers.set(name, value);

    return this;
  }
}
