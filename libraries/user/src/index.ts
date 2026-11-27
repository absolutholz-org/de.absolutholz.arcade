export {
	FAVORITES_UPDATED_EVENT,
	type FavoritesManager,
	getFavoritesManager,
	resetSharedFavoritesManager,
} from './favorites.js';
export {
	CloudAdapter,
	mapFirebaseUserToProfile,
	ServerSyncStorageAdapter,
} from './internal/adapters/cloudAdapter.js';
export { LocalAdapter, LocalStorageAdapter } from './internal/adapters/localAdapter.js';
export { createUserService, getSharedUserService, resetSharedUserService } from './service.js';
export * from './types.js';
export { type UseFavoritesReturn, useFavorites } from './useFavorites.js';
