export const CITY_URL = 'https://kc03162003.github.io/hspsLG_6a/';
export const COLLECTION_URL = `${CITY_URL}?view=collection`;
export const GAME_ID = 'little-women';
export const GAME_TITLE = '小婦人的耶誕節';
export const SUBJECT = 'chinese';
export const PUBLIC_GAME_URL = 'https://kc03162003.github.io/LittleWomen/';
export type LaunchPayload = { schemaVersion: 1; playerId: string; playerName: string; gameId: typeof GAME_ID; cityReturnUrl: string };
export type CompletionEvent = { schemaVersion: 1; eventId: string; playerId: string; playerName: string; gameId: typeof GAME_ID; gameTitle: typeof GAME_TITLE; subject: typeof SUBJECT; completed: true; completedAt: string; score: number };
export type FigurePayload = { figureId: string; name: string; gameId: typeof GAME_ID; gameTitle: typeof GAME_TITLE; rarity: 'common' | 'rare' | 'epic' | 'legendary'; imageUrl: string; description: string; obtainedAt: string };
export type SyncPayload = CompletionEvent & { figure?: FigurePayload };
const launchKey = 'learning-city:little-women:launch:v1';
const settlementPrefix = 'learning-city:little-women:settlement:v1:';
const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const safeHttps = (v: unknown): v is string => { if (!nonEmpty(v)) return false; try { return new URL(v).protocol === 'https:'; } catch { return false; } };
export function validateLaunch(value: unknown): value is LaunchPayload { if (!value || typeof value !== 'object') return false; const l = value as Record<string, unknown>; return l.schemaVersion === 1 && l.gameId === GAME_ID && nonEmpty(l.playerId) && nonEmpty(l.playerName) && safeHttps(l.cityReturnUrl); }
export function parseLaunchHash(hash: string): LaunchPayload | null { if (!hash.startsWith('#launch=')) return null; try { const v = JSON.parse(decodeURIComponent(hash.slice(8))); return validateLaunch(v) ? v : null; } catch { return null; } }
export function resolveLaunch(hash: string, storage: Storage): LaunchPayload | null { const l = parseLaunchHash(hash); if (l) { storage.setItem(launchKey, JSON.stringify(l)); return l; } if (hash.startsWith('#launch=')) return null; try { const v = JSON.parse(storage.getItem(launchKey) || 'null'); return validateLaunch(v) ? v : null; } catch { return null; } }
const key = (playerId: string) => `${settlementPrefix}${playerId}`;
export function loadSettlement(storage: Storage, playerId: string): SyncPayload | null { try { const v = JSON.parse(storage.getItem(key(playerId)) || 'null'); return v?.playerId === playerId && v?.gameId === GAME_ID ? v : null; } catch { return null; } }
export function createOrReuseCompletion(storage: Storage, launch: LaunchPayload, score: number, now = new Date()): SyncPayload { const old = loadSettlement(storage, launch.playerId); if (old) return old; const event: CompletionEvent = { schemaVersion: 1, eventId: crypto.randomUUID(), playerId: launch.playerId, playerName: launch.playerName, gameId: GAME_ID, gameTitle: GAME_TITLE, subject: SUBJECT, completed: true, completedAt: now.toISOString(), score }; storage.setItem(key(launch.playerId), JSON.stringify(event)); return event; }
export function attachFigure(storage: Storage, completion: SyncPayload, figure: FigurePayload): SyncPayload { const next = { ...completion, figure }; storage.setItem(key(completion.playerId), JSON.stringify(next)); return next; }
export function buildFigure(npc: { id: number; name: string; role: string; personality: string; talent: string }, now = new Date()): FigurePayload { const id = String(npc.id).padStart(2, '0'); return { figureId: `little-women-npc-${id}`, name: npc.name, gameId: GAME_ID, gameTitle: GAME_TITLE, rarity: 'common', imageUrl: `${PUBLIC_GAME_URL}figures/little-women-npc-${id}.png`, description: `${npc.role}。${npc.personality}；${npc.talent}。`, obtainedAt: now.toISOString() }; }
export function buildSyncUrl(cityReturnUrl: string, settlement: SyncPayload): string { return `${cityReturnUrl.split('#')[0]}#sync=${encodeURIComponent(JSON.stringify(settlement))}`; }
