/**
 * Kiến trúc tách rời cho phép nâng cấp mô hình `.glb` nội bộ trong tương lai
 * mà không cần thay đổi logic gameplay trong `arenaEngine3D.ts`.
 */
export interface GlbAssetHandle {
  url: string;
  loaded: boolean;
  fallbackToProcedural: boolean;
  dispose: () => void;
}

export interface IGlbModelLoader {
  loadGlbAsset: (path?: string) => Promise<GlbAssetHandle>;
}

export const defaultGlbModelLoader: IGlbModelLoader = {
  async loadGlbAsset(path?: string): Promise<GlbAssetHandle> {
    return {
      url: path || '',
      loaded: false,
      fallbackToProcedural: true,
      dispose: () => {},
    };
  },
};

/**
 * Bộ quản lý giải phóng tài nguyên 3D (canvas buffers, animation frames, event listeners)
 * đảm bảo không rò rỉ RAM khi người chơi đánh nhiều trận liên tiếp.
 */
export class ArenaResourceTracker {
  private cleanups: Array<() => void> = [];

  track(fn: () => void) {
    this.cleanups.push(fn);
  }

  dispose() {
    while (this.cleanups.length > 0) {
      const fn = this.cleanups.pop();
      try {
        fn?.();
      } catch {
        // Ignore cleanup errors during unmount
      }
    }
  }
}
