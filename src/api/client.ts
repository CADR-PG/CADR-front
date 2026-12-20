import axios, { AxiosError } from 'axios';
import loginData from '../types/LoginData';
import registerData from '../types/RegisterData';
import verifyData from '../types/VerifyData';
import LoginWithGithubData from '../types/LoginWithGithubData';
import LoginWithGoogleData from '../types/LoginWithGoogleData';
import UserData from '../types/UserData';
import ChangeInfoData from '../types/ChangeInfoData';
import ChangeEmailData from '../types/ChangeEmailData';
import ChangePasswordData from '../types/ChangePasswordData';
import AddProjectData from '../types/AddProjectData';
import SaveSceneData from '../types/SaveSceneData';
import type {
  AssetsDirectory,
  AssetsFileUploadReadModel,
} from '../types/Assets';
import type {
  AddGameToStoreData,
  BuyGameResult,
  OrderItem,
  PaymentMethod,
  SetGamePricesData,
  TopUpResult,
  CreateSnapshotData,
  GameReadModel,
  GameShopCard,
  GameVersionReadModel,
  LibraryGame,
  Paginated,
  PlayGameReadModel,
} from '../types/Shop';
import RequestFileUploadResponse from '@/types/RequestFileUploadResponse';
import { useGameAssetsStore } from '@/stores/gameAssetsStore';
import { isGameRoute } from '@/utils/isGameRoute';

const localApiUrl = '/api';
const productionApiUrl = 'https://api.cadr.games';
export const apiUrl = import.meta.env.DEV ? localApiUrl : productionApiUrl;

export const apiClient = axios.create({
  baseURL: apiUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      const refreshResponse = await refreshToken();
      if (refreshResponse.status === 200) {
        return await apiClient(error.config!);
      }
    }
    return Promise.reject(error);
  },
);

export const userRegister = async (userData: registerData) => {
  return await apiClient.post('/users/register', userData);
};

export const userLogin = async (userData: loginData) => {
  return await apiClient.post('/users/login', userData);
};

export const userLoginWithGithub = async (userData: LoginWithGithubData) => {
  return await apiClient.post('/users/github-login', userData);
};

export const userLoginWithGoogle = async (userData: LoginWithGoogleData) => {
  return await apiClient.post('/users/google-login', userData);
};

export const resendEmail = async (email: string) => {
  return await apiClient.post(
    `/users/resend-email-confirmation?email=${email}`,
  );
};

export const verifyEmail = async (data: verifyData) => {
  return await apiClient.get(
    `/users/confirm-email?email=${data.email}&code=${data.code}`,
  );
};
export const fetchUser = async () => {
  return await apiClient.get<UserData>('/users/me');
};

export const logout = async () => {
  return await apiClient.post('/users/logout');
};

export const refreshToken = async () => {
  return await apiClient.post('/users/refresh');
};

export const changeUserInfo = async (data: ChangeInfoData) =>
  await apiClient.put('/users/change-info', data);

export const getAllProjects = async () => {
  return await apiClient.get('/projects/projects');
};

export const changeUserEmail = async (data: ChangeEmailData) =>
  await apiClient.post('/users/change-email', data);

export const modifyProject = async (uuid: string, data: AddProjectData) => {
  return await apiClient.put(`/projects/modify-project/${uuid}`, data);
};

export const changeUserPassword = async (data: ChangePasswordData) =>
  await apiClient.post('/users/change-password', data);

export const addProject = async (data: AddProjectData) => {
  return await apiClient.post('/projects/add-project', data);
};

export const deleteProject = async (uuid: string) => {
  return await apiClient.post(`/projects/delete-project/${uuid}`);
};

export const saveScene = async (data: SaveSceneData) => {
  return await apiClient.post(`/projects/save-scene/${data.id}`, data, {
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

export const loadScene = async (uuid: string) => {
  return await apiClient.get<SaveSceneData>(`/projects/load-scene/${uuid}`);
};

export const getProjectAssets = async (projectId: string) => {
  return await apiClient.get<{ assets: AssetsDirectory }>(
    `/projects/${projectId}/assets`,
  );
};

export const createDirectory = async (
  projectId: string,
  name: string,
  parentDirectoryId: string,
) => {
  return await apiClient.post<AssetsDirectory>(
    `/projects/${projectId}/assets/directories`,
    { name, directoryId: parentDirectoryId },
  );
};

export const deleteDirectory = async (
  projectId: string,
  directoryId: string,
) => {
  return await apiClient.delete(
    `/projects/${projectId}/assets/directories/${directoryId}`,
  );
};

export const registerFile = async (
  projectId: string,
  name: string,
  directoryId: string,
  sizeInBytes: number,
) => {
  return await apiClient.post<AssetsFileUploadReadModel>(
    `/projects/${projectId}/assets/files`,
    { name, directoryId, sizeInBytes },
  );
};

export const uploadFileStorage = async (uploadUrl: string, file: File) => {
  const url = import.meta.env.DEV
    ? uploadUrl.replace('http://cadr.azurite:10000', '/azurite')
    : uploadUrl;

  return await fetch(url, {
    method: 'PUT',
    body: file,
    headers: {
      'x-ms-blob-type': 'BlockBlob',
    },
  });
};

export const requestFileDownload = async (
  projectId: string,
  fileId: string,
  opts?: { signal: AbortSignal },
) => {
  if (isGameRoute()) {
    const downloadUrl = useGameAssetsStore.getState().assets[fileId];
    if (!downloadUrl) throw new Error(`Asset ${fileId} not found in game`);
    return { data: { downloadUrl } };
  }

  return await apiClient.post<{ downloadUrl: string }>(
    `/projects/${projectId}/assets/files/${fileId}/request-download`,
    { signal: opts?.signal },
  );
};

export const deleteFile = async (projectId: string, fileId: string) => {
  return await apiClient.delete(
    `/projects/${projectId}/assets/files/${fileId}`,
  );
};

export const requestFileUpload = async (projectId: string, fileId: string) => {
  return await apiClient.post<RequestFileUploadResponse>(
    `/projects/${projectId}/assets/files/${fileId}/move`,
  );
};

export const getMostPopularGames = async () => {
  return await apiClient.get<Paginated<GameShopCard>>(
    '/shop/get-most-popular-games',
  );
};

export const getGamesList = async () => {
  return await apiClient.get<Paginated<GameReadModel>>('/shop/games-list');
};

export const getMyLibrary = async () => {
  return await apiClient.get<Paginated<LibraryGame>>('/shop/my-library');
};

export const getWalletBalance = async () => {
  return await apiClient.post<string>('/shop/wallet-balance');
};

export const buyGame = async (
  gameId: string,
  paymentMethod: PaymentMethod = 'Stripe',
) => {
  return await apiClient.post<BuyGameResult>('/shop/buy-game', {
    gameId,
    paymentMethod,
  });
};

export const topUpWallet = async (amount: number) => {
  return await apiClient.post<TopUpResult>('/shop/wallet/top-up', { amount });
};

export const getMyOrders = async () => {
  return await apiClient.get<OrderItem[]>('/shop/orders');
};

export const refundOrder = async (orderId: string) => {
  return await apiClient.post(`/shop/orders/${orderId}/refund`);
};

export const setGamePrices = async (
  gameId: string,
  data: SetGamePricesData,
) => {
  return await apiClient.post(`/shop/${gameId}/prices`, data);
};

export const playGame = async (gameId: string) => {
  return await apiClient.post<PlayGameReadModel>(`/shop/${gameId}/play-game`);
};

export const addGameToStore = async (
  projectId: string,
  data: AddGameToStoreData,
) => {
  return await apiClient.post<GameReadModel>(
    `/shop/${projectId}/add-game-to-store`,
    data,
  );
};

export const createSnapshot = async (
  projectId: string,
  data: CreateSnapshotData,
) => {
  return await apiClient.post<GameVersionReadModel>(
    `/shop/${projectId}/create-snapshot`,
    data,
  );
};

export const publishVersion = async (gameId: string, gameVersionId: string) => {
  return await apiClient.post(`/shop/${gameId}/publish-version`, {
    gameVersionId,
  });
};

export const renameDirectory = async (
  projectId: string,
  directoryId: string,
  name: string,
) => {
  return await apiClient.post(
    `/projects/${projectId}/assets/directories/${directoryId}/rename`,
    { name },
  );
};

export const renameFile = async (
  projectId: string,
  fileId: string,
  name: string,
) => {
  return await apiClient.post(
    `/projects/${projectId}/assets/files/${fileId}/rename`,
    { name },
  );
};
