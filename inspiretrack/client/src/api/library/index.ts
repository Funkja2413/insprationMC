import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  LibraryCasesResponse,
  LibraryCollection,
  LibraryFoldersResponse,
  LibrarySession,
  AddInterestCardTrackingResponse,
  LibraryTrackingResponse,
  SaveLibraryFoldersRequest,
  SetLibraryStarRequest,
  SetLibraryStarResponse,
} from '@shared/api.interface';
import { getApiErrorMessage } from '@client/src/lib/api-error';

export class LibraryRequestError extends Error {
  constructor(public readonly status: number, message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'LibraryRequestError';
  }
}

function statusMessage(status: number): string {
  if (status === 401) return '登录已过期，请重新使用飞书登录';
  if (status === 403) return '当前账号没有标星权限，请联系管理员';
  return '请求失败，请稍后重试';
}

async function request<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response: AxiosResponse<T> = await axiosForBackend<T>({
      ...config,
      meta: { autoJumpToLogin: false },
    });
    // The platform requester resolves some 403 responses in its interceptor.
    if (response.status < 200 || response.status >= 300) {
      throw new LibraryRequestError(response.status, statusMessage(response.status));
    }
    return response.data;
  } catch (error: unknown) {
    if (error instanceof LibraryRequestError) throw error;
    if (axios.isAxiosError(error)) {
      const status: number = error.response?.status ?? 0;
      const message: string = status === 401 || status === 403
        ? statusMessage(status)
        : getApiErrorMessage(error, '暂时无法连接灵感库，请重试');
      throw new LibraryRequestError(status, message, error);
    }
    throw error;
  }
}

export function getLibraryErrorMessage(error: unknown, fallback: string): string {
  return error instanceof LibraryRequestError
    ? error.message
    : getApiErrorMessage(error, fallback);
}

export function getCases(collection: LibraryCollection): Promise<LibraryCasesResponse> {
  return request<LibraryCasesResponse>({ url: '/api/library/cases', method: 'GET', params: { collection } });
}

export function getTracking(): Promise<LibraryTrackingResponse> {
  return request<LibraryTrackingResponse>({ url: '/api/library/tracking', method: 'GET' });
}

export function addTracking(cardId: string): Promise<AddInterestCardTrackingResponse> {
  return request<AddInterestCardTrackingResponse>({
    url: '/api/library/tracking',
    method: 'POST',
    data: { cardId },
  });
}

export function getSession(): Promise<LibrarySession> {
  return request<LibrarySession>({ url: '/api/library/session', method: 'GET' });
}

export function setStar(body: SetLibraryStarRequest): Promise<SetLibraryStarResponse> {
  return request<SetLibraryStarResponse>({
    url: '/api/library/stars',
    method: 'POST',
    data: body,
  });
}

export function getFolders(collection: LibraryCollection): Promise<LibraryFoldersResponse> {
  return request<LibraryFoldersResponse>({ url: '/api/library/folders', method: 'GET', params: { collection } });
}

export function saveFolders(body: SaveLibraryFoldersRequest): Promise<LibraryFoldersResponse> {
  return request<LibraryFoldersResponse>({ url: '/api/library/folders', method: 'POST', data: body });
}
